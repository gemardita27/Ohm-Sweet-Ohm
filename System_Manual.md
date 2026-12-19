# System Manual
Ohm Sweet Ohm — Pizzeria & Soda

## 1. Customer kiosk
1. Open the kiosk. Choose English or Filipino. Select Pizzas/Drinks.
2. Tap a size and its plus button to add a product. Choose Dine in or Takeout, and preferred payment: Cash, Card, E-wallet.
3. Verify quantities and total. Increase/decrease or remove items. Present a Senior/PWD ID or promo to cashier if eligible; cashier verifies any discount.
4. Select Place order. Note the public ticket number. Pay at the cashier before preparation; watch the status display.
5. Confirmation counts down 15 seconds (or tap Start a new order). This returns to a fresh menu.
6. If the cart/order fails, don't repeatedly submit an uncertain request. Ask cashier to check existing ticket. For live mode disable sample data in Settings and point to Kong.

## 2. Cashier station
1. Open cashier HTML; enter assigned staff identifier; use Settings to point to Kong proxy (port 8000); switch off mock mode.
2. Under Order details, search/choose a pending ticket. Review item quantities, total and actual payment. Select payment method, enter amount tendered and confirm. Receipt can be viewed/printed after successful payment.
3. For a walk-in, use + Counter Order; choose Pizzas/Drinks, add variants and quantities, enter customer/table label, submit and then record payment.
4. Item availability controls local product blocking; it is not proof of ERP inventory update. The current server's item removal route is missing; avoid using that action until team backend is restored. Do not silently alter a paid order.
5. Transactions displays shift paid order count, cash drawer sales, online payments, voided/cancelled totals and audit trail. Export CSV if available. Review source vs live backend before relying on accounting reports.
6. Once PAID and READY, select Release Order to Customer. Sign out when finished. The staff ID field alone does not enforce server authentication in supplied backend.

## 3. Kitchen Display System
1. Open KDS; set Gateway URL and kitchen API path to /api/v1/kitchen/orders. Select Connect Kong.
2. Inspect connection and orders counts. Received orders are waiting; preparing are cooking; ready are awaiting release.
3. Start an eligible paid ticket with Mark Preparing, then Mark Ready when all items are prepared.
4. Queue polls every 5 seconds; manual Refresh Orders is available. Do not mark unpaid tickets or skip a state. If connection fails, keep last known state and contact the operator.

## 4. Public order status
1. Open public status display on separate client, set the actual gateway origin, and use full-screen (F11).
2. Payment — proceed to cashier. Preparing — order paid and in queue/in preparation. Ready — collect order.
3. Only ticket IDs should be public; do not display payment details or personal information. Closed tickets disappear. The reconstructed display source is a reference, not the member's original.

## 5. ERPNext and Kong administrator
Use the configured ERP company, Walk-in Customer and Standard Selling price list; verify item codes, sizes and prices in ERPNext. The current ERP screenshot shows underlying company name Papa's Pizzeria while customer branding is Ohm Sweet Ohm. Do not rename without administrator approval. Kong proxies API traffic; test via gateway rather than direct ERP to verify integration. See deployment guide.

