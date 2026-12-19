# System architecture

Open [Architecture.svg](Architecture.svg) for the architecture diagram.

## Component inventory
| Component | Observed or supplied technology | Function |
|---|---|---|
| Customer kiosk | React, Vite, Tailwind CSS | Browse ERP menu; create pending tickets |
| Cashier | HTML/CSS/JavaScript | Verify and record payments, assisted counter orders, receipts and release |
| Kitchen | HTML/CSS/JavaScript | Poll paid orders; move status from RECEIVED to PREPARING to READY |
| Public display | HTML/CSS/JavaScript UI shown in screenshots | Poll public ticket numbers from Payment, Preparing and Ready |
| Kong | Kong CE 3.7, DB-less, port 8000 | Proxy all four route prefixes unchanged to backend port 3000; CORS/rate limit |
| Restaurant backend | Node.js / Express, port 3000 | Menu data, authoritative pricing, order workflow and JSON persistence |
| ERPNext | ERPNext 16.53.0 image (observed), port 8080 | Item, Item Price, Sales Order; supplied backend references asynchronous accounting sync |
| Data infrastructure | MariaDB 11.8, Redis 6.2-alpine, Frappe workers/scheduler/websocket | ERP site data and supporting queues/cache |
| HRMS | Assigned to Member 1 | HR functionality was not demonstrated in current evidence |

## Data lifecycle
1. Kiosk GET /menu through Kong. Backend requests Item and Item Price from ERPNext and caches for 60 seconds.
2. Kiosk POST /orders. Backend validates item codes and quantities against menu, calculates prices, issues A1001-style ticket and persists PENDING / RECEIVED in orders.json.
3. Display shows ticket under Payment. Cashier retrieves ticket, checks payment at counter and POSTs payment. Backend validates amount and updates PAID. The original background ERP connector is absent from the supplied files.
4. Kitchen GET returns only PAID active tickets. Kitchen changes status to PREPARING, then READY.
5. Display maps paid received/preparing to Preparing and paid ready to Ready. Cashier releases ready order (COMPLETED) so public display and active kitchen queue omit it. Cancelled orders also disappear.
6. ERPNext and JSON are distinct persistence layers; the design does not demonstrate distributed transactions or guaranteed sync. Check financial records independently.

## Network
The recorded Docker host publishes 3000 (backend), 8000 (Kong proxy) and 8080 (ERP frontend). Kong is configured to forward to host.docker.internal:3000. User browsers on separate machines request the host origin over approved local LAN or Tailscale. No ERP API credentials should be in browsers. The provided backend lacks server-side role enforcement and idempotency despite accepting CORS headers, so this is a controlled classroom prototype, not production-grade.


