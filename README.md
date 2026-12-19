# Backend
The supplied server.js (19 Dec 2026) is the current Express source. The team's actual erp-sync.js, dependency manifest/lock and backend Compose were not provided. package.json and Dockerfile are new reproducibility aids; erp-sync.js is a clearly marked local fallback that records NOT_CONFIGURED and **does not write financial records**. It is not the deployed ERPNext synchronization implementation. Restore the real module before any live integration or accounting demonstration.

Run `npm install`, copy .env.example to .env, configure the real ERP origin and restricted credentials privately, and run `npm start`. For Docker, the origin may be http://host.docker.internal:8080. The server creates orders.json on first write; preserve/backup it. Do not submit .env or live orders.json. See ../../docs/Deployment_Guide.md.

