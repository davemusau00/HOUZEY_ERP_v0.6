export const scenarios = [
  ['agency-close', 'Close an agency month', 'Prepare a close from Bank and PayBill evidence, then approve it as the independent reviewer.', 'Agency operator and reviewer'],
  ['owner-close', 'Close an owner-operated month', 'Reconcile property cash and carry the approved opening balances into July.', 'Owner-operator'],
  ['reviewer', 'Review an assigned item', 'Follow the work queue to the exact source, review the candidate and check the next action.', 'Finance reviewer'],
  ['tenant', 'Follow a tenant balance', 'Read the issued bill and receipts, check held credit and send a fictional missing-payment enquiry.', 'Tenant'],
  ['owner-portal', 'Read an owner statement', 'See the approved June amount and the separate evidence of its July remittance.', 'Owner'],
  ['portfolio', 'Trace a portfolio figure', 'Filter the sample properties and periods, then open the source behind a report.', 'Agency operator'],
  ['repair', 'Hand off a repair', 'Follow one repair from tenant request to caretaker work and a published tenant update.', 'Tenant, manager and caretaker'],
  ['team', 'Reply and notify', 'Follow an assigned conversation and see a separate tenant portal notice reach the intended recipient.', 'Manager, caretaker and tenant'],
];

export const acquisitionSources = new Set([
  'home', 'pricing', 'agency', 'owner-operator', 'contact', 'walkthrough', 'pilot', 'demo', 'explore',
  ...scenarios.map(([id]) => id),
]);
