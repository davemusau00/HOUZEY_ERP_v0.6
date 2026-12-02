export const businessDate = '2026-07-03';

export const actors = {
  operator: { id: 'local-operator', name: 'Property operator' },
  manager: { id: 'acacia-manager', name: 'Property manager' },
  preparer: { id: 'acacia-preparer', name: 'Finance preparer' },
  reviewer: { id: 'acacia-reviewer', name: 'Finance reviewer' },
  desk: { id: 'acacia-desk', name: 'Front desk' },
  tenant: { id: 'acacia-tenant', name: 'Tenant' },
  owner: { id: 'acacia-owner', name: 'Property owner' },
  delegate: { id: 'acacia-delegate', name: 'Delegated owner' },
  caretaker: { id: 'acacia-caretaker', name: 'Caretaker' },
};

export const scenarios = {
  'agency-close': {
    title: 'Close an agency property book',
    steps: [
      'Inspect the Bank and PayBill reconciliation. Check both differences and the protected funds.',
      'As operator, open Close and prepare the reconciled month for approval.',
      'Switch to Finance reviewer. Open Close and approve the reviewed version. Find the KSh 16,400 payable.',
      'Use External remittance to confirm the sample 3 July bank debit as the reviewer.',
    ],
  },
  'owner-close': {
    title: 'Close an owner-operated property book',
    steps: [
      'Stage the sample Bank and PayBill statements in Reconciliation.',
      'Prepare and approve the close as the operator. Check KSh 18,000 in cleared rental cash.',
      'Start the next month and inspect its approved opening basis.',
    ],
  },
  reviewer: {
    title: 'Work the finance review queue',
    steps: [
      'Open the staged rent run from Work queue and inspect the rent roll.',
      'Issue the reviewed bills as Finance reviewer.',
      'Open the assigned procedure. Publish it or return it with a sample review note.',
    ],
  },
  tenant: {
    title: 'Check a tenant balance',
    steps: [
      'Check the KSh 21,400 bill and KSh 2,600 held credit in Balance.',
      'Open History to find the KSh 18,000 and KSh 6,000 PayBill receipts.',
      'Open Help and submit a missing-payment enquiry. Use the sample details and check the saved request.',
    ],
  },
  'owner-portal': {
    title: 'Read an owner statement',
    steps: [
      'Check the KSh 16,400 payable in Statements and compare it with the protected funds.',
      'In Activity, find the separate remittance confirmation dated 3 July.',
      'Switch to Delegated owner to see the statement available to the delegate.',
    ],
  },
  portfolio: {
    title: 'Trace a portfolio report to its source',
    steps: [
      'In Reports, filter by one of the sample properties and choose a reporting month.',
      'Pick a report row and open the authorised book or registered source.',
      'Return to Reports and choose an empty month to see how a period with no records is shown.',
    ],
  },
  repair: {
    title: 'Follow a repair from request to closure',
    steps: [
      'As Tenant, open Help and log a sample kitchen tap repair.',
      'Switch to Property manager and assign the new job to the Caretaker.',
      'Switch to Caretaker, open Repairs and record the completed work.',
      'Return as Property manager, add a tenant-visible update and close the repair.',
      'Switch back to Tenant and verify the closed repair and its published update.',
    ],
  },
  team: {
    title: 'Reply to a thread and send a portal notice',
    steps: [
      'As Caretaker, open the alert for the unit inspection and send a sample reply.',
      'Switch to Property manager and open the reply in Messages.',
      'As manager, deliver the draft notice in Tenant notices.',
      'Switch to Tenant and open History to read the delivered notice.',
    ],
  },
  explore: { title: 'Explore Acacia Court', steps: [] },
};
