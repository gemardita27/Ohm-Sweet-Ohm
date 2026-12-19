# Deployment Guide
**Target:** separate machines on a trusted classroom LAN or approved Tailscale network. The Docker host and frontends may be different computers. These steps combine observed configuration with reproducibility instructions; no live deployment was performed during packaging.

## A. Prepare the host
- Host owner starts existing ERPNext/Frappe Docker stack and checks containers. Observed ports/images: geek-backend 3000; geek-kong Kong 3.7 proxy 8000; frappe_docker-frontend-1 geek-erpnext:16.53.0 port 8080; MariaDB 11.8, Redis 6.2-alpine, queue/scheduler/websocket services.
- The team's ERPNext Docker Compose/site database setup was not provided; restore the actual team stack from its administrator-maintained project. Do not create a production database from the verification SQL. Configure the existing company, Walk-in Customer, required warehouse and price list. Confirm ERPNext at http://localhost:8080.
- Keep secrets in a local .env, never add to repository or submission. Configure an approved private network; don't expose these classroom routes to the internet. Avoid disabling the firewall.

## B. Backend (port 3000)
In source-code/backend:
```powershell
Copy-Item .env.example .env
npm install
npm start
```
Before npm start, enter actual ERP origin/restricted API credentials locally, without sharing them. Use actual deployed erp-sync.js from Member 1, not the fallback, for financial writes. The fallback marks NOT_CONFIGURED; menu reads and local workflow can be tested if actual ERP is reachable. Optional new Dockerfile may be built with team approval; ensure orders.json storage persists and ERP origin resolves (host.docker.internal:8080 on Docker Desktop). Exact original backend Compose is missing. Keep the host running.
```powershell
Invoke-RestMethod http://localhost:3000/health
```

## C. Kong (port 8000)
In source-code/kong on the same host:
```powershell
docker compose config
docker compose up -d
docker compose ps
docker logs --tail 40 geek-kong
Invoke-RestMethod http://localhost:8000/api/v1/menu
```
Use the active kong.yml and Docker Compose pair. The proxy forwards unchanged paths to host.docker.internal:3000. The Kong admin listener is internal loopback and not exposed. Verify JSON menu, not merely open a browser page.

## D. Launch frontends on separate computers
- Kiosk: in source-code/kiosk, `npm ci`, then `npm run dev -- --host 0.0.0.0 --port 5173`. Or npm run build plus preview. In Settings use the actual gateway origin and disable sample mode. For new browsers, local VITE_KONG_URL may configure a default.
- Cashier: open source-code/cashier/index.html; in Settings set gateway host:8000 and disable mock. Staff access depends on server; do not publicly share keys.
- Kitchen: open source-code/kitchen/index.html; set gateway host:8000 and /api/v1/kitchen/orders. Reconnect.
- Display: use the group's original latest display if available; otherwise the new reference in source-code/display/index.html. Set the gateway base and connect.

## E. Cross-machine test proof
On host:
```powershell
hostname
ipconfig
docker ps --format "{{.Names}} {{.Image}} {{.Ports}}"
docker inspect geek-kong --format '{{json .Mounts}}'
```
On a separate client, replace GATEWAY_HOST with the authorized host's LAN/Tailscale IP (not the client's IP):
```powershell
hostname
ipconfig
Test-NetConnection GATEWAY_HOST -Port 8000
Invoke-RestMethod http://GATEWAY_HOST:8000/api/v1/menu
Invoke-RestMethod http://GATEWAY_HOST:8000/api/v1/display/orders
```
Docker is not required on browser-only client machines. Capture successful response and client hostname, then a fresh single ticket throughout Payment → PAID → Preparing → Ready → release. Check related ERP Sales Order and Payment Entry in actual site. Redact any confidential data, authentication keys, session tokens and unrelated browser content before submitting proof.

## F. Troubleshooting
| Symptom | Check |
|---|---|
| Client times out | Host reachable, correct IP, port 8000 published, approved network/firewall route; not localhost on client |
| 502 via Kong | Backend listening on 3000, host.docker.internal resolution, container logs |
| ERP menu fails/empty | ERP URL, price list, items enabled, private server credentials, Item Price |
| Browser fails but PowerShell succeeds | Mixed content, CORS preflight/allowed headers, origin |
| Payment/mark ready fails | Reload authoritative status; verify backend contract; no duplicate payment |
| Display stale | Verify GET /api/v1/display/orders; refresh and compare active ticket |
| ERP sync NOT_CONFIGURED | Restore actual deployed erp-sync module and verify ERP records; do not claim sync complete |

## G. Deployment security
Configured CORS is wildcard and rate limit is local. Supplied code does not enforce role/auth privileges, idempotency or transactions across JSON and ERP. Restrict client network, implement real staff auth, validate all mutations server-side, implement atomic persistence/idempotency, and use TLS before any operational/public rollout.

