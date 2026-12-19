require('dotenv').config();
const { syncInBackground } = require('./erp-sync');
const express = require('express');
const fs = require('fs');
const path = require('path');

const PORT = Number(process.env.PORT) || 3000;
const ERP_URL = (process.env.ERP_URL || 'http://localhost:8080').replace(/\/+$/, '');
const ERP_KEY = process.env.ERP_API_KEY || '';
const ERP_SECRET = process.env.ERP_API_SECRET || '';
const PRICE_LIST = process.env.PRICE_LIST || 'Standard Selling';
const MENU_TTL_MS = 60 * 1000;
const DATA_FILE = path.join(__dirname, 'orders.json');

// ---------------------------------------------------------------
// Storage: orders live in memory and are saved to orders.json
// ---------------------------------------------------------------
let db = { counter: 0, orders: {} };
try {
  db = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
} catch (e) {
  /* first run, start empty */
}
function save() {
  fs.writeFileSync(DATA_FILE, JSON.stringify(db, null, 2));
}

class ApiError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

// ---------------------------------------------------------------
// Menu: read from ERPNext (Item + Item Price), cached for 60 s
// ---------------------------------------------------------------
async function erp(pathAndQuery) {
  const res = await fetch(ERP_URL + pathAndQuery, {
    headers: { Authorization: `token ${ERP_KEY}:${ERP_SECRET}` },
  });
  if (!res.ok) throw new Error(`ERPNext returned HTTP ${res.status}`);
  const json = await res.json();
  return json.data;
}

const SIZE_ORDER = { S: 1, M: 2, L: 3, XL: 4 };
let menuCache = { at: 0, data: null };

async function loadMenu() {
  if (menuCache.data && Date.now() - menuCache.at < MENU_TTL_MS) return menuCache.data;
  try {
    const priceQuery = new URLSearchParams({
      filters: JSON.stringify([['price_list', '=', PRICE_LIST]]),
      fields: JSON.stringify(['item_code', 'price_list_rate']),
      limit_page_length: '1000',
    });
    const itemQuery = new URLSearchParams({
      fields: JSON.stringify(['item_code', 'item_name', 'item_group', 'disabled']),
      limit_page_length: '1000',
    });
    const [prices, items] = await Promise.all([
      erp('/api/resource/Item%20Price?' + priceQuery),
      erp('/api/resource/Item?' + itemQuery),
    ]);
    const byCode = Object.fromEntries(items.map((i) => [i.item_code, i]));

    const menuItems = prices
      .filter((p) => byCode[p.item_code] && !byCode[p.item_code].disabled)
      .map((p) => {
        const it = byCode[p.item_code];
        const m = it.item_name.match(/^(.*)-(S|M|L|XL)$/);
        return {
          item_code: it.item_code,
          item_name: it.item_name,
          base_name: m ? m[1].trim() : it.item_name,
          size: m ? m[2] : null,
          item_group: it.item_group,
          price: Number(p.price_list_rate),
        };
      })
      .sort(
        (a, b) =>
          a.item_group.localeCompare(b.item_group) ||
          a.base_name.localeCompare(b.base_name) ||
          (SIZE_ORDER[a.size] || 0) - (SIZE_ORDER[b.size] || 0)
      );

    menuCache = {
      at: Date.now(),
      data: {
        currency: 'PHP',
        price_list: PRICE_LIST,
        categories: [...new Set(menuItems.map((i) => i.item_group))],
        items: menuItems,
      },
    };
    return menuCache.data;
  } catch (e) {
    if (menuCache.data) return { ...menuCache.data, stale: true };
    throw new ApiError(502, 'ERP_UNAVAILABLE', 'Cannot read menu from ERPNext: ' + e.message);
  }
}

// ---------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------
function getOrder(orderNo) {
  const o = db.orders[String(orderNo).toUpperCase()];
  if (!o) throw new ApiError(404, 'ORDER_NOT_FOUND', `Order ${orderNo} not found`);
  return o;
}
const isClosed = (o) => ['COMPLETED', 'CANCELLED'].includes(o.fulfillment_status);

function displayColumn(o) {
  if (isClosed(o)) return null;
  if (o.payment_status === 'PENDING') return 'PAYMENT';
  if (o.fulfillment_status === 'READY') return 'READY';
  return 'PREPARING';
}

function actor(req) {
  return req.get('x-user') || (req.body && req.body.user) || 'unknown';
}

// ---------------------------------------------------------------
// App + routes
// ---------------------------------------------------------------
const app = express();
app.use(express.json());
// NOTE: no CORS here on purpose. Kong's CORS plugin handles it.
// Two CORS layers would send duplicate headers and the browser would reject them.

const r = express.Router();

r.get('/menu', wrap(async (req, res) => res.json(await loadMenu())));

// Create order (kiosk or cashier-assisted)
r.post('/orders', wrap(async (req, res) => {
  const lines = req.body && req.body.items;
  if (!Array.isArray(lines) || lines.length === 0) {
    throw new ApiError(400, 'EMPTY_CART', 'items must be a non-empty array');
  }
  const menu = await loadMenu();
  const index = Object.fromEntries(menu.items.map((i) => [i.item_code, i]));

  const merged = {};
  for (const l of lines) {
    const qty = Number(l.qty);
    if (!index[l.item_code]) {
      throw new ApiError(400, 'INVALID_ITEM', `Unknown or unavailable item: ${l.item_code}`);
    }
    if (!Number.isInteger(qty) || qty < 1 || qty > 50) {
      throw new ApiError(400, 'INVALID_QTY', `qty for ${l.item_code} must be a whole number from 1 to 50`);
    }
    merged[l.item_code] = (merged[l.item_code] || 0) + qty;
  }

  const orderItems = Object.entries(merged).map(([code, qty]) => ({
    item_code: code,
    item_name: index[code].item_name,
    qty,
    unit_price: index[code].price, // authoritative price from ERPNext, never from the client
    line_total: index[code].price * qty,
  }));

  db.counter += 1;
  const orderNo = 'A' + (1000 + db.counter);
  const order = {
    order_no: orderNo,
    source: req.body.source === 'pos' ? 'pos' : 'kiosk',
    items: orderItems,
    total: orderItems.reduce((s, i) => s + i.line_total, 0),
    payment_status: 'PENDING',
    fulfillment_status: 'RECEIVED',
    created_at: new Date().toISOString(),
    paid_at: null,
    paid_by: null,
    payment_method: null,
    amount_paid: null,
    change: null,
    updated_at: new Date().toISOString(),
  };
  db.orders[orderNo] = order;
  save();
  res.status(201).json(order);
}));

// List orders (active only unless ?all=1)
r.get('/orders', (req, res) => {
  let list = Object.values(db.orders);
  if (req.query.all !== '1') list = list.filter((o) => !isClosed(o));
  if (req.query.payment_status) list = list.filter((o) => o.payment_status === req.query.payment_status);
  if (req.query.fulfillment_status) list = list.filter((o) => o.fulfillment_status === req.query.fulfillment_status);
  list.sort((a, b) => a.created_at.localeCompare(b.created_at));
  res.json({ count: list.length, orders: list });
});

r.get('/orders/:order_no', (req, res) => res.json(getOrder(req.params.order_no)));

// Payment (POST or PATCH)
function payment(req, res) {
  const o = getOrder(req.params.order_no);
  if (o.fulfillment_status === 'CANCELLED') throw new ApiError(409, 'ORDER_CANCELLED', 'Order is cancelled');
  if (o.payment_status === 'PAID') throw new ApiError(409, 'ALREADY_PAID', 'Order is already paid');
  const amount = req.body && req.body.amount !== undefined ? Number(req.body.amount) : o.total;
  if (!Number.isFinite(amount) || amount < o.total) {
    throw new ApiError(400, 'INSUFFICIENT_PAYMENT', `Amount must be at least ${o.total}`);
  }
  o.payment_status = 'PAID';
  o.payment_method = (req.body && req.body.method) || 'CASH';
  o.amount_paid = amount;
  o.change = amount - o.total;
  o.paid_at = new Date().toISOString();
  o.paid_by = actor(req);
  o.updated_at = o.paid_at;
  syncInBackground(o, save); // create Sales Order + Payment Entry in ERPNext (background)
  save();
  res.json(o);
}

function step(from, to, requirePaid) {
  return (req, res) => {
    const o = getOrder(req.params.order_no);
    if (requirePaid && o.payment_status !== 'PAID') {
      throw new ApiError(409, 'NOT_PAID', 'Order is not paid yet');
    }
    if (o.fulfillment_status !== from) {
      throw new ApiError(409, 'INVALID_TRANSITION', `Order is ${o.fulfillment_status}, expected ${from}`);
    }
    o.fulfillment_status = to;
    o.updated_at = new Date().toISOString();
    o[to.toLowerCase() + '_by'] = actor(req);
    save();
    res.json(o);
  };
}

r.route('/orders/:order_no/payment').post(payment).patch(payment);
r.route('/orders/:order_no/preparing').post(step('RECEIVED', 'PREPARING', true)).patch(step('RECEIVED', 'PREPARING', true));
r.route('/orders/:order_no/ready').post(step('PREPARING', 'READY', true)).patch(step('PREPARING', 'READY', true));
r.route('/orders/:order_no/complete').post(step('READY', 'COMPLETED', true)).patch(step('READY', 'COMPLETED', true));

// Cancel (extra endpoint, needed for the CANCELLED status in the BUR)
r.post('/orders/:order_no/cancel', (req, res) => {
  const o = getOrder(req.params.order_no);
  if (o.fulfillment_status === 'COMPLETED') throw new ApiError(409, 'INVALID_TRANSITION', 'Order is already completed');
  o.fulfillment_status = 'CANCELLED';
  o.updated_at = new Date().toISOString();
  save();
  res.json(o);
});
// Retry the ERPNext sync for a paid order
r.post('/orders/:order_no/sync', (req, res) => {
  const o = getOrder(req.params.order_no);
  if (o.payment_status !== 'PAID') throw new ApiError(409, 'NOT_PAID', 'Only paid orders can be synced to ERPNext');
  syncInBackground(o, save);
  res.json(o);
});
// Kitchen queue: PAID orders only, oldest first, no prices or payment info
r.get('/kitchen/orders', (req, res) => {
  const list = Object.values(db.orders)
    .filter((o) => o.payment_status === 'PAID' && ['RECEIVED', 'PREPARING', 'READY'].includes(o.fulfillment_status))
    .sort((a, b) => a.paid_at.localeCompare(b.paid_at))
    .map((o) => ({
      order_no: o.order_no,
      fulfillment_status: o.fulfillment_status,
      created_at: o.created_at,
      items: o.items.map((i) => ({ item_name: i.item_name, qty: i.qty })),
    }));
  res.json({ count: list.length, orders: list });
});

// Public display: order numbers only
r.get('/display/orders', (req, res) => {
  const cols = { payment: [], preparing: [], ready: [] };
  Object.values(db.orders)
    .sort((a, b) => a.created_at.localeCompare(b.created_at))
    .forEach((o) => {
      const c = displayColumn(o);
      if (c) cols[c.toLowerCase()].push(o.order_no);
    });
  res.json(cols);
});

app.get('/health', (req, res) => res.json({ status: 'ok' }));
app.use('/api/v1', r);

app.use((req, res) => res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Route not found' } }));
app.use((err, req, res, next) => {
  if (err instanceof ApiError) {
    return res.status(err.status).json({ error: { code: err.code, message: err.message } });
  }
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: { code: 'BAD_JSON', message: 'Request body is not valid JSON' } });
  }
  console.error(err);
  res.status(500).json({ error: { code: 'SERVER_ERROR', message: 'Unexpected error' } });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Geek backend listening on port ${PORT}`);
  console.log(`ERPNext: ${ERP_URL}  | price list: ${PRICE_LIST}`);
  if (!ERP_KEY || !ERP_SECRET) console.warn('WARNING: ERP_API_KEY / ERP_API_SECRET not set in .env');
});
