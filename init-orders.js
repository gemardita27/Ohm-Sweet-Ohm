// Initialize only an empty local backend store, never overwrite existing records.
const fs = require('node:fs');
const path = require('node:path');
const target = path.join(__dirname, '../source-code/backend/orders.json');
try { fs.writeFileSync(target, JSON.stringify({counter:0,orders:{}},null,2)+'\n', {flag:'wx'}); console.log('Created empty store'); }
catch(e) { if(e.code==='EEXIST') console.log('Existing store retained'); else throw e; }

