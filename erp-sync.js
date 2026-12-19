// Submission-only fallback. The deployed erp-sync.js was not supplied.
// Never report an ERP write as successful. Replace with the team-owned module.
function syncInBackground(order, save) {
  order.erp_sync_status = 'NOT_CONFIGURED';
  order.erp_sync_note = 'Original ERPNext sync module not included in submission.';
  save();
  console.warn('ERPNext sync not performed for ' + order.order_no);
}
module.exports = { syncInBackground };

