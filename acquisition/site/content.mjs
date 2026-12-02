export const capabilities = [
  {
    slug: 'rent-billing', title: 'Rent billing', scenario: 'reviewer', image: 'issued-rent',
    description: 'Prepare monthly rent bills from current property and tenancy records, with clear charges and due dates.',
    sections: [
      ['Start with current property details', 'Prepare unit and tenancy references, rent and fixed utilities. Review the proposed bills before issuing them.'],
      ['Have the bills checked', 'In agency mode, a separate authorised reviewer checks the exact prepared version and issues the bills.'],
      ['Find the issued bills again', 'Open the bills and the records used to prepare them for the same month.'],
    ],
  },
  {
    slug: 'statement-reconciliation', title: 'Check bank and PayBill statements', scenario: 'agency-close', image: 'reconciliation',
    description: 'Compare bank and M-PESA PayBill statements with rent payments, then check the account totals.',
    sections: [
      ['Use statements for the same month', 'Bring statement exports with opening and closing balances and records that help identify collections and settlements.'],
      ['Check where the money went', 'Review rent payments, transfers, deposits and extra tenant payments. Resolve differences before preparing the month-end statement.'],
      ['Record payments made outside HOUZEY', 'Use statement records and saved confirmations to track payment activity. Send real payments through your usual bank or PayBill channel.'],
    ],
  },
  {
    slug: 'owner-accounting', title: 'Owner statements', scenario: 'owner-portal', image: 'agency-close',
    description: 'Show how rent, fees, approved costs and money set aside add up to the amount due to each owner.',
    sections: [
      ['Check the month-end statement', 'The agency prepares a statement and a separate authorised reviewer approves that version.'],
      ['Share the right owner statement', 'An authorised owner or delegate sees the approved statement for the property and period they can access.'],
      ['Record a later payment', 'The July bank record can confirm a payment made after the June statement. The June statement stays as the approved record for June.'],
    ],
  },
  {
    slug: 'reports', title: 'Portfolio reports', scenario: 'portfolio',
    description: 'Choose a property and month, then trace rent collected, occupancy or unpaid rent back to its source.',
    sections: [
      ['Choose the scope', 'Select the property and reporting period relevant to your responsibilities.'],
      ['Follow a figure', 'Open the source behind a visible report mark or table row and compare the related book or record.'],
      ['Use the export', 'Download eligible report lines for the same selected property and period.'],
    ],
  },
  {
    slug: 'repairs', title: 'Repairs and field work', scenario: 'repair',
    description: 'Carry a repair from the first tenant request through assignment, field work and a resident-visible update.',
    sections: [
      ['Create the request', 'A tenant with an active tenancy can send the operator a repair request.'],
      ['Assign the work', 'The property team selects the job and assigns an eligible caretaker. The caretaker records work on the assigned unit.'],
      ['Close the loop', 'Staff check the result, close the repair and publish a tenant-visible update.'],
    ],
  },
  {
    slug: 'team-communication', title: 'Team communication', scenario: 'team',
    description: 'Open assigned work, reply in property threads and send notices to the tenant portal.',
    sections: [
      ['Open the relevant work', 'A role-specific alert can take the recipient to a related job or conversation.'],
      ['Keep the team conversation together', 'Use the property thread to share the update with the staff member who needs it.'],
      ['Publish a tenant notice', 'Choose the correct recipient and verify the in-app delivery and read state through the portal.'],
    ],
  },
  {
    slug: 'portals', title: 'Tenant, owner and caretaker portals', scenario: 'tenant', image: 'tenant-balance',
    description: 'Give residents, owners and caretakers a view of the records and work relevant to them.',
    sections: [
      ['Tenant', 'Check the current balance, read bills and receipts and ask for help. Existing portal controls include English and Kiswahili.'],
      ['Owner and delegate', 'Read eligible published statements and activity for the assigned property.'],
      ['Caretaker', 'Open assigned units and jobs, save field work and see relevant team messages.'],
    ],
  },
];

export const resources = [
  {
    slug: 'prepare-your-rent-roll', title: 'Organise your rent records',
    description: 'Use a blank template to organise units, current tenancy details and payment references before setup.',
    sections: [
      ['Start with one property', 'Give each unit and tenancy its own reference. Note the current start and end dates, rent, utilities, due day and currency.'],
      ['Check amounts and dates', 'The HOUZEY source template uses integer KES minor units. KSh 20,000 is entered as 2000000. Use dates in YYYY-MM-DD form and confirm the opening reporting month.'],
      ['Agree how records will be shared', 'Use the public form to arrange an introduction. The HOUZEY team will agree how to receive and check your property records during setup.'],
    ],
    download: true,
  },
  {
    slug: 'acacia-month-end', title: 'Worked Acacia month-end',
    description: 'Follow fictional June rent payments, money set aside and a later July payment record.',
    sections: [
      ['June bill and payments', 'The B04 bill is KSh 21,400. The first KSh 18,000 payment leaves KSh 3,400 due. The next KSh 6,000 payment clears it and leaves KSh 2,600 held for the tenant.'],
      ['Money set aside and due to the owner', 'The agency has KSh 40,400 in the bank at June month end. KSh 24,000 is set aside. The approved June statement shows KSh 16,400 due to the owner.'],
      ['The statement and payment have separate dates', 'The June statement shows the amount due at month end. A bank record dated 3 July confirms the later payment.'],
    ],
    scenario: 'agency-close',
  },
  {
    slug: 'first-property-checklist', title: 'First-property checklist',
    description: 'Prepare the records and people needed to rehearse a first close.',
    sections: [
      ['Choose how the property is managed', 'Confirm who manages the property and who checks the month-end figures. For an agency, bring the management agreement and fee terms and name a separate reviewer.'],
      ['Bring records for the same month', 'Gather current unit and tenancy details, matching bank and PayBill statement exports, and records that support any starting balances.'],
      ['Agree a first result', 'Choose the first property and reporting period. Agree the import, opening review and handoff before scheduling the first live close.'],
    ],
  },
];

export const help = [
  {
    slug: 'portal-access', title: 'Get help accessing an existing portal',
    description: 'Ask your property team to check the contact, assigned property or tenancy behind your account.',
    sections: [
      ['Contact your property team', 'Ask the agency or property operator who provided your portal access to check your active permission.'],
      ['Use the sign-in link you were given', 'The private workspace shows records associated with your authorised role. Your property team can check the right entry point when a contact changes.'],
      ['Protect payment details', 'Verify collection instructions directly with your property operator before sending funds. The Acacia demonstration uses fictional records.'],
    ],
  },
  {
    slug: 'understanding-your-statement', title: 'Understand balances and statements',
    description: 'See how a bill, a recorded payment, an unused tenant payment and a later owner payment are shown.',
    sections: [
      ['A verified receipt', 'A receipt records a posted payment. A missing-payment case gives the operator an item to check against the source.'],
      ['An extra tenant payment', 'A verified payment can be more than the current bill. The unused amount is recorded as money held for the tenant.'],
      ['A statement for the owner', 'The month-end date defines the approved figures for that month. A bank record can confirm a payment made later.'],
    ],
    scenario: 'tenant',
  },
  {
    slug: 'using-the-demo', title: 'Use the Acacia demonstration',
    description: 'Choose a scenario, switch to the specified role, and reset an example when you want to repeat it.',
    sections: [
      ['Choose a workflow', 'A guided scenario starts with the sample records and roles needed for that job. Explore mode lets you browse all nine roles.'],
      ['Use the supplied records', 'Enter fictional notes and use the sample evidence choices in the demonstration. Keep real tenant and portfolio records in your authorised workspace.'],
      ['Repeat a step', 'Reset to the scenario’s starting record set. If a session expires, start a fresh example from the picker.'],
    ],
    scenario: 'agency-close',
  },
];
