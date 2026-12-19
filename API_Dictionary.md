# API Dictionary
**Base:** `http://<GATEWAY_HOST>:8000/api/v1` (Kong). Content-Type application/json for request bodies. Responses are JSON. All listed routes are verified from supplied server.js unless noted. Kong strips no path.

| Method | Endpoint relative to base | Inputs | Successful response | Description |
|---|---|---|---|---|
| GET | /menu | None | 200 menu object | Active ERPNext items/prices grouped by category, 60-second cache |
| POST | /orders | items: array of {item_code,qty}; source optional (pos/kiosk) | 201 order | Validate/cart pricing/create unique public ticket |
| GET | /orders | all=1 optional; payment_status, fulfillment_status filters optional | 200 {count,orders} | Sorted ascending creation time; defaults active only |
| GET | /orders/:order_no | order_no path | 200 order | Fetch exact ticket (case-insensitive) |
| POST, PATCH | /orders/:order_no/payment | amount, method; optional actor user / X-User | 200 updated order | Record payment; amount must cover total; invokes background sync |
| POST, PATCH | /orders/:order_no/preparing | optional actor | 200 updated order | PAID and RECEIVED → PREPARING |
| POST, PATCH | /orders/:order_no/ready | optional actor | 200 updated order | PAID and PREPARING → READY |
| POST, PATCH | /orders/:order_no/complete | optional actor | 200 updated order | PAID and READY → COMPLETED |
| POST | /orders/:order_no/cancel | order_no path | 200 updated order | Set fulfillment CANCELLED; refuses already completed |
| POST | /orders/:order_no/sync | order_no path | 200 order | Retry background ERP sync; paid only |
| GET | /kitchen/orders | None | 200 {count,orders} | Paid RECEIVED/PREPARING/READY only; no prices/payment details |
| GET | /display/orders | None | 200 {payment,preparing,ready} | Public ticket numbers only |
| GET | /health (backend root, port 3000) | None | 200 {status:"ok"} | Backend probe; not routed by supplied Kong prefixes |

## Payload samples (illustrative, not live test records)

GET menu:
```json
{"currency":"PHP","price_list":"Standard Selling","categories":["Drinks","Pizzas"],"items":[{"item_code":"SP-S","item_name":"Sprite-S","base_name":"Sprite","size":"S","item_group":"Drinks","price":40}]}
```

POST orders:
```json
{"source":"kiosk","items":[{"item_code":"SP-S","qty":2},{"item_code":"PZ06-ALLMT-M","qty":1}]}
```

Example created order (subset):
```json
{"order_no":"A1001","source":"kiosk","items":[{"item_code":"SP-S","item_name":"Sprite-S","qty":2,"unit_price":40,"line_total":80},{"item_code":"PZ06-ALLMT-M","item_name":"All-Meat Pizza-M","qty":1,"unit_price":195,"line_total":195}],"total":275,"payment_status":"PENDING","fulfillment_status":"RECEIVED","created_at":"<ISO timestamp>","paid_at":null,"payment_method":null,"amount_paid":null,"change":null}
```

POST payment (illustration): `{"method":"CASH","amount":300,"user":"TRAINING_STAFF"}`. Expected change = 25 for example total 275. The real cashier also sends discount/receipt/reference data; the supplied backend does not persist those fields. Do not enter an example staff identifier as a credential. The actor is read from X-User, body.user, or unknown; cashier X-Cashier header alone is not mapped by this source.

Kitchen response (subset):
```json
{"count":1,"orders":[{"order_no":"A1001","fulfillment_status":"PREPARING","created_at":"<ISO timestamp>","items":[{"item_name":"Sprite-S","qty":2}]}]}
```

Public display response: `{"payment":["A1002"],"preparing":["A1001"],"ready":[]}`.

## Error responses
```json
{"error":{"code":"INVALID_QTY","message":"qty for SP-S must be a whole number from 1 to 50"}}
```

| HTTP | Code(s) | Treatment |
|---|---|---|
| 400 | EMPTY_CART, INVALID_ITEM, INVALID_QTY, INSUFFICIENT_PAYMENT, BAD_JSON | Validate inputs and show clear message |
| 404 | ORDER_NOT_FOUND, NOT_FOUND | Verify ticket/path |
| 409 | ORDER_CANCELLED, ALREADY_PAID, NOT_PAID, INVALID_TRANSITION | Reload authoritative ticket, do not double-charge |
| 500 | SERVER_ERROR | Check backend logs |
| 502 | ERP_UNAVAILABLE or upstream failure | Verify ERP, backend, Kong connection |
| 429 | Gateway rate limit | Slow polling/retry after rate limit |

## Contract boundaries
- Kong's allowed CORS request headers include Content-Type, Authorization, apikey, X-User, Idempotency-Key, X-Cashier-Auth, X-Cashier-User, X-Cashier. CORS does not authenticate anyone.
- Kiosk sends order_type, payment_preference and Idempotency-Key; the current server only persists source/items and does not enforce idempotency, order type or preference.
- POS requests POST /orders/:order_no/items to remove unavailable item; this is NOT present in server.js. POS cancel verification expects both statuses CANCELLED; server changes fulfillment only. Live discount/void logic requires confirmation against the actual deployed backend.
- API errors are from source, not proof of live status codes. POST /sync cannot complete ERP accounting using the new fallback; restore the original module.

