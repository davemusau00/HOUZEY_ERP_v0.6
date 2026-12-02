import { evidenceFor, issueBills, paymentTargets, posting, project } from './accounting.mjs';
import { filePayload, PilotError, rentRoll, requireInput, statement, statementBalances, statementHeaders, text } from './inputs.mjs';
import { remittable } from '../../shared/finance.mjs';
import { csvCell } from '../../shared/operations.mjs';
import { nextPeriod } from './rollover.mjs';

export async function digest(value) {
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return [...new Uint8Array(hash)].map(byte => byte.toString(16).padStart(2, '0')).join('');
}

export function newBook(config) {
  return { config, rentFile: null, issued: null, statements: {}, assignments: {}, candidate: null, close: null, payout: null };
}

export const stageOf = state => state.close ? 'closed' : state.candidate ? 'review' : state.issued ? 'issued' : state.rentFile ? 'rent_review' : 'setup';

const fileMetadata = (payload, id, hash, maker, at) => ({ id, name: payload.name, source: payload.source, hash, maker, at });

function makerOnly(member) {
  requireInput(['owner', 'maker'].includes(member.role), 'The property book operator or assigned preparer prepares this action.', 403);
}

function checkReviewer(member, state, maker) {
  if (state.config.mode === 'owner_managed') {
    requireInput(member.role === 'owner', 'The property operator approves for an owner-operated book.', 403);
  } else {
    requireInput(member.role === 'reviewer' && member.subject !== maker, 'This agency action requires an independent finance reviewer.', 403);
  }
}

function holdStage(state, permitted, message) {
  requireInput(permitted.includes(stageOf(state)), message, 409);
}

function hasApproval(input) {
  requireInput(input.confirm === true, 'Confirm that you reviewed the source evidence and totals.');
}

function retainAssignments(state, rail, rows) {
  const byKey = new Map(rows.map(({ line, sourceEvidence, ...row }) => [row.key, JSON.stringify(row)]));
  for (const [key, value] of Object.entries(state.assignments)) {
    if (key.startsWith(rail + ':') && byKey.get(key.slice(rail.length + 1)) !== value.movement) delete state.assignments[key];
  }
}

export async function changeBook(previous, member, command, input, context) {
  input ??= {};
  requireInput(input && typeof input === 'object' && !Array.isArray(input), 'Send a structured command.', 400);
  const state = structuredClone(previous);
  const { id, at } = context;
  const { subject } = member;
  const result = (summary, file = null) => ({ state, summary, file });

  switch (command) {
    case 'rent-roll': {
      makerOnly(member);
      holdStage(state, ['setup', 'rent_review'], 'The bills have already been issued for this book.');
      const file = filePayload(input);
      const rows = rentRoll(file.contents, state.config);
      requireInput(state.opening || rows.some(row => row.status === 'occupied'), 'Include at least one occupied unit to bill.');
      const hash = await digest(file.contents);
      state.rentFile = { ...fileMetadata(file, id, hash, subject, at), rows };
      return result('Rent roll staged for review', file);
    }
    case 'archive-rent-roll':
      makerOnly(member);
      holdStage(state, ['rent_review'], 'Only an unissued rent roll can be archived.');
      hasApproval(input);
      state.rentFile = null;
      return result('Archived the unissued rent-roll draft');
    case 'issue-bills':
      holdStage(state, ['rent_review'], 'Stage an eligible rent roll before issuing bills.');
      checkReviewer(member, state, state.rentFile.maker);
      hasApproval(input);
      state.issued = issueBills(state.config, state.rentFile, subject, at);
      return result('Issued ' + state.issued.bills.length + ' monthly bills');
    case 'bank':
    case 'paybill': {
      makerOnly(member);
      holdStage(state, ['issued'], 'Issue the bills first or return an unapproved close to editing.');
      const file = filePayload(input);
      const balances = statementBalances(input, state.opening?.cash[command]);
      const { rows, duplicates } = statement(file.contents, state.config, command, { inPeriodPayouts: !!state.opening });
      const hash = await digest(file.contents);
      retainAssignments(state, command, rows);
      state.statements[command] = { ...fileMetadata(file, id, hash, subject, at), ...balances, rows, duplicates };
      return result((command === 'bank' ? 'Bank' : 'PayBill') + ' statement staged', file);
    }
    case 'record-statement-row': {
      makerOnly(member);
      holdStage(state, ['issued'], 'Record evidence in an issued book before submitting its close.');
      hasApproval(input);
      const { rail, type, key } = input;
      requireInput(['bank', 'paybill'].includes(rail) && ['credit', 'deposit_credit', 'deposit_refund_debit', 'reversal_debit'].includes(type),
        'Choose an account and a supported transcribed transaction.');
      const current = state.statements[rail];
      requireInput(!current?.rows.some(row => row.key === key), 'That transaction key is already recorded on this account.', 409);
      const balances = statementBalances(input, state.opening?.cash[rail]);
      const alias = state.config[rail === 'bank' ? 'bankAlias' : 'paybillAlias'];
      const rows = [...(current?.rows ?? []), { key, type, date: input.date, reference: input.reference, amount: input.amount, transfer: input.original, time: input.time }];
      const lines = rows.map(row => [alias, row.date, row.key, row.reference, row.type, 'KES', row.amount, row.transfer, row.time].map(csvCell).join(','));
      const file = filePayload({ name: rail + '-transcription-' + state.config.period + '.csv',
        csv: [[...statementHeaders, 'occurred_at_eat'].join(','), ...lines].join('\n') + '\n', source: input.source });
      const checked = statement(file.contents, state.config, rail, { inPeriodPayouts: !!state.opening });
      const oldRows = new Map((current?.rows ?? []).map(row => [row.key, row]));
      for (const row of checked.rows) {
        const original = oldRows.get(row.key);
        if (original) row.sourceEvidence = original.sourceEvidence ?? evidenceFor(current, original);
      }
      retainAssignments(state, rail, checked.rows);
      state.statements[rail] = { ...fileMetadata(file, id, await digest(file.contents), subject, at), ...balances, ...checked };
      return result('Statement transcription staged for reconciliation', file);
    }
    case 'assign-payment': {
      makerOnly(member);
      holdStage(state, ['issued'], 'Return the unapproved close before changing allocations.');
      const { rail } = input;
      requireInput(rail === 'paybill' || rail === 'bank', 'Choose an account.');
      const row = state.statements[rail]?.rows.find(item => item.key === input.key);
      const reference = text(input.reference, 'a tenancy reference').toUpperCase();
      const targets = paymentTargets(state).filter(target => target.references.includes(reference) &&
        (input.tenancy == null || input.tenancy === target.tenancy));
      requireInput(row && ['credit', 'deposit_credit', 'deposit_refund_debit'].includes(row.type) && targets.length === 1, 'Choose a payment or deposit movement and one verified tenancy.');
      const reason = text(input.reason, 'the reason and evidence for this assignment', 220);
      const { line, sourceEvidence, ...movement } = row;
      state.assignments[rail + ':' + row.key] = { reference, tenancy: targets[0].tenancy, reason,
        movement: JSON.stringify(movement), actor: subject, at };
      return result('Payment allocation resolved against verified tenancy');
    }
    case 'apply-held-credit': {
      makerOnly(member);
      holdStage(state, ['issued'], 'Apply credit to an issued, open book.');
      const { tenancy, amount } = input;
      requireInput(typeof tenancy === 'string' && Number.isSafeInteger(amount) && amount > 0, 'Choose a tenancy and a positive credit amount.');
      const reason = text(input.reason, 'the reason for applying held credit', 220);
      state.creditApplications ??= [];
      state.creditApplications.push({ id, tenancy, amount, reason, at, actor: subject });
      let invalid = false;
      project(state, code => { if (code === 'credit-application') invalid = true; });
      requireInput(!invalid, 'There is insufficient verified held credit or outstanding rent and utility balance for this application.');
      return result('Tenant credit allocated to open bills');
    }
    case 'remove-credit-application':
      makerOnly(member);
      holdStage(state, ['issued'], 'Only an open book’s credit application can be removed.');
      requireInput(state.creditApplications?.some(row => row.id === input.id), 'This credit application is unavailable.', 404);
      state.creditApplications = state.creditApplications.filter(row => row.id !== input.id);
      return result('Held credit application removed from review');
    case 'prepare-close': {
      makerOnly(member);
      holdStage(state, ['issued'], 'Issue bills and reconcile both accounts before preparing the close.');
      hasApproval(input);
      const proof = project(state);
      if (proof.blockers.length) throw new PilotError(422, 'Resolve the reconciliation items before requesting approval.', proof.blockers);
      const sources = [state.rentFile, ...Object.values(state.statements)].map(({ id, hash, name, source, opening, closing }) =>
        ({ id, hash, name, source, opening, closing }));
      const snapshot = { config: state.config, proof, sources, ...(state.opening && { opening: state.opening }) };
      state.candidate = { maker: subject, at, snapshot, digest: await digest(JSON.stringify(snapshot)) };
      return result('Reconciled close submitted for approval');
    }
    case 'return-close':
      holdStage(state, ['review'], 'Only a close awaiting approval can be returned.');
      state.candidate = null;
      return result('Close returned to statement review');
    case 'approve-close': {
      holdStage(state, ['review'], 'Prepare the reconciled close before approving.');
      checkReviewer(member, state, state.candidate.maker);
      hasApproval(input);
      requireInput(input.digest === state.candidate.digest, 'The reviewed close changed. Reopen the approval summary.', 409);
      const label = state.config.mode === 'agency_managed' ? 'OS-' : 'CLOSE-';
      state.close = { ...state.candidate, approver: subject, approvedAt: at, statementId: label + state.config.propertyCode + '-' + state.config.period.replace('-', '') };
      state.candidate = null;
      return result('Approved close and published operational statement');
    }
    case 'confirm-payout': {
      holdStage(state, ['closed'], 'Approve and publish the owner statement before confirming a remittance.');
      requireInput(state.config.mode === 'agency_managed' && !state.payout, 'This statement has no unconfirmed agency remittance.', 409);
      checkReviewer(member, state, state.close.maker);
      requireInput(!state.successor, 'Record this bank debit in the successor book for its value date.', 409);
      hasApproval(input);
      const file = input.upload ? filePayload(input.upload) : null;
      const bank = state.statements.bank;
      const rows = file ? statement(file.contents, state.config, 'bank', { payoutOnly: true }).rows : bank.rows;
      const key = text(input.key, 'the external transaction key');
      const row = rows.find(item => item.key === key && item.type === 'owner_payout_debit' && item.date > state.config.cutoff);
      requireInput(row, 'The evidence does not include that external owner payout.');
      requireInput(!file || !bank.rows.some(item => item.key === key && (
        item.type !== row.type || item.date !== row.date || item.amount !== row.amount || item.reference !== row.reference
      )), 'That bank transaction key conflicts with the original statement evidence.');
      const { proof } = state.close.snapshot;
      const payable = remittable(proof);
      requireInput(!state.opening?.payouts.some(payout => payout.key === key), 'This bank payout is already linked to an earlier approval.', 409);
      requireInput(payable > 0 && -row.amount === payable, 'The external debit must match the full approved payable available for new remittance.');
      const evidence = evidenceFor(file ? { id } : bank, row);
      state.payout = { key, user: subject, confirmedAt: at, date: row.date, amount: -row.amount, evidence,
        sourceHash: file ? await digest(file.contents) : bank.hash, cashAfter: proof.totals.bank + row.amount,
        journal: posting(row.date, 'External owner remittance', [evidence], 'owner_payable', 'bank_cash', -row.amount) };
      return result('External owner remittance verified against the bank statement', file);
    }
    case 'start-next-month': {
      makerOnly(member);
      hasApproval(input);
      requireInput(!state.successor, 'This month already has a successor book.', 409);
      const { config, opening } = nextPeriod(state, context.bookId);
      state.successor = { id: crypto.randomUUID(), period: config.period };
      return { ...result('Opened ' + config.period + ' from ' + state.close.statementId), successor: { ...newBook(config), opening } };
    }
    default:
      throw new PilotError(404, 'This book action is unavailable.');
  }
}

export function bookView(record, state, audit) {
  const blockerCodes = [];
  const proof = state.close?.snapshot.proof ?? state.candidate?.snapshot.proof ?? project(state, code => blockerCodes.push(code));
  return {
    id: record.id, version: record.version, role: record.role, stage: stageOf(state),
    ...state, audit, proof, blockerCodes,
    ...(state.issued && !state.close && { paymentTargets: paymentTargets(state) }),
  };
}
