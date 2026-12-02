export class PilotError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

export function requireInput(condition, message, status = 422) {
  if (!condition) throw new PilotError(status, message);
}

export const MAX_FILE = 64_000;
const MAX_MINOR = 100_000_000_000;
export const modes = ['owner_managed', 'agency_managed'];

export function text(value, label, limit = 128) {
  requireInput(typeof value === 'string' && value.trim() && value.trim().length <= limit && !/[\u0000-\u001f\u007f]/.test(value), 'Enter ' + label + ' (up to ' + limit + ' characters).');
  return value.trim();
}

function identifier(value, label, limit = 80) {
  const id = text(value, label, limit);
  requireInput(/^[a-z0-9][a-z0-9._/-]*$/i.test(id), 'Use only letters, numbers, hyphens, dots, slashes and underscores for ' + label + '.');
  return id;
}

export function isDay(value) {
  if (typeof value !== 'string' || !/^20\d\d-\d\d-\d\d$/.test(value)) return false;
  const instant = new Date(value + 'T00:00:00Z');
  return Number.isFinite(instant.getTime()) && instant.toISOString().slice(0, 10) === value;
}

export function periodDates(value) {
  requireInput(typeof value === 'string' && /^20\d\d-(0[1-9]|1[0-2])$/.test(value), 'Choose a reporting month from 2000 to 2099.');
  const [year, month] = value.split('-').map(Number);
  return {
    start: value + '-01',
    cutoff: new Date(Date.UTC(year, month, 0)).toISOString().slice(0, 10),
    next: new Date(Date.UTC(year, month, 1)).toISOString().slice(0, 10),
  };
}

function integer(value, label, negative = false) {
  const valid = typeof value === 'number' || typeof value === 'string' && /^-?\d+$/.test(value);
  const n = Number(value);
  requireInput(valid && Number.isSafeInteger(n) && Math.abs(n) <= MAX_MINOR && (negative || n >= 0), 'Enter ' + label + ' as integer KES minor units.');
  return n;
}

export function propertySettings(input) {
  requireInput(input && modes.includes(input.mode), 'Choose who operates the property.');
  const bank = identifier(input.bankAlias, 'the bank account alias');
  const paybill = identifier(input.paybillAlias, 'the PayBill account alias');
  requireInput(bank !== paybill, 'Choose different aliases for the bank and PayBill accounts.');
  const feeBps = integer(input.feeBps ?? 0, 'the management fee in basis points');
  requireInput(feeBps <= 10_000 && (input.mode === 'agency_managed' || feeBps === 0), 'Use a fee between 0% and 100% for an agency or 0% for an owner-operated book.');
  return {
    mode: input.mode, property: text(input.property, 'a property name'), propertyCode: identifier(input.propertyCode, 'a property code', 32).toUpperCase(),
    operator: text(input.operator, 'the operating entity'), owner: text(input.owner, 'the owner or beneficiary name'),
    mandate: text(input.mandate, 'the operating authority or mandate reference'), bankAlias: bank, paybillAlias: paybill, feeBps,
  };
}

export function settings(input) {
  const { bankAlias, paybillAlias, feeBps, ...property } = propertySettings(input);
  return { ...property, period: input.period, bankAlias, paybillAlias, feeBps, ...periodDates(input.period) };
}
// Read RFC 4180-style CSV with strict column counts and retain original line numbers.
export function csv(source, required, maxRows) {
  requireInput(typeof source === 'string' && new TextEncoder().encode(source).length <= MAX_FILE, 'Upload a UTF-8 CSV file up to 64 KB.');
  const raw = source.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  const records = [];
  let row = [], field = '', state = 'plain', line = 1, start = 1;
  for (const c of raw + '\n') {
    if (state === 'quoted') {
      if (c === '"') state = 'closed';
      else field += c;
    } else if (state === 'closed' && c === '"') {
      state = 'quoted';
      field += c;
    } else if (c === ',' || c === '\n') {
      row.push(field.trim());
      field = '';
      state = 'plain';
      if (c === '\n') {
        if (row.some(Boolean)) records.push({ line: start, row });
        row = [];
        start = line + 1;
      }
    } else if (c === '"' && !field) {
      state = 'quoted';
    } else {
      requireInput(c !== '"' && state !== 'closed', 'Check the quoting on CSV line ' + line + '.');
      field += c;
    }
    if (c === '\n') line++;
  }
  requireInput(state !== 'quoted', 'A quoted CSV field is missing its final quote.');
  const [header, ...lines] = records;
  requireInput(header && lines.length <= maxRows, 'Use a header and at most ' + maxRows + ' data rows.');
  const columns = header.row;
  requireInput(new Set(columns).size === columns.length && required.every(key => columns.includes(key)), 'The CSV needs these distinct columns: ' + required.join(', ') + '.');
  return lines.map(item => {
    requireInput(item.row.length === columns.length, 'Line ' + item.line + ' has a different number of columns from the header.');
    return { ...Object.fromEntries(columns.map((key, i) => [key, item.row[i]])), line: item.line };
  });
}

function lineCheck(rows, parse) {
  return rows.map(row => {
    try { return parse(row); }
    catch (failure) {
      if (!(failure instanceof PilotError)) throw failure;
      throw new PilotError(failure.status, 'Line ' + row.line + ': ' + failure.message);
    }
  });
}

const rentHeaders = ['source_unit_id', 'source_lease_id', 'property_code', 'block_code', 'unit_code', 'unit_status',
  'lease_start', 'lease_end_exclusive', 'tenant_contact_alias', 'verified_contact_record_ref', 'preferred_locale', 'currency',
  'rent_minor', 'utility_minor', 'deposit_required_minor', 'due_day', 'old_collection_reference', 'owner_mandate_ref'];
export const statementHeaders = ['account_alias', 'value_date', 'transaction_key', 'reference', 'event_type', 'currency', 'amount_minor', 'transfer_id'];

export function rentRoll(source, config) {
  const rows = csv(source, rentHeaders, 100);
  requireInput(rows.length > 0, 'Add at least one unit to the rent roll.');
  const units = new Set();
  const codes = new Set();
  const references = new Set();
  const leases = new Set();
  return lineCheck(rows, row => {
    requireInput(row.currency === 'KES' && row.property_code.toUpperCase() === config.propertyCode, 'Use KES and the property code for this book.');
    requireInput(['occupied', 'vacant'].includes(row.unit_status), 'Use occupied or vacant as the unit status.');
    const id = identifier(row.source_unit_id, 'a source unit ID');
    const code = identifier(row.unit_code, 'a unit code', 32);
    const block = row.block_code ? identifier(row.block_code, 'a block code', 32) : '';
    const key = block.toUpperCase() + '/' + code.toUpperCase();
    requireInput(!units.has(id) && !codes.has(key), 'Each source unit and block/unit combination must be unique.');
    units.add(id);
    codes.add(key);
    const rent = integer(row.rent_minor, 'rent');
    if (row.unit_status === 'vacant') {
      requireInput(!row.source_lease_id && !row.old_collection_reference && !row.lease_start && !row.lease_end_exclusive &&
        !row.tenant_contact_alias && !row.verified_contact_record_ref, 'Vacant units must have no tenant or lease details.');
      return { id, code, block, status: 'vacant', rent, line: row.line };
    }
    const tenancy = identifier(row.source_lease_id, 'a source lease ID');
    const reference = identifier(row.old_collection_reference, 'a collection reference').toUpperCase();
    requireInput(!leases.has(tenancy) && !references.has(reference), 'Each lease and collection reference must be unique.');
    leases.add(tenancy);
    references.add(reference);
    requireInput(isDay(row.lease_start) && row.lease_start <= config.start &&
      (!row.lease_end_exclusive || isDay(row.lease_end_exclusive) && row.lease_end_exclusive >= config.next),
    'The lease must cover the whole reporting month. Split-period billing requires review outside this book.');
    requireInput(row.owner_mandate_ref === config.mandate, 'Use the operating authority or mandate configured for this book.');
    const dueDay = integer(row.due_day, 'a due day');
    requireInput(rent > 0 && dueDay >= 1 && dueDay <= 28 && ['en', 'sw'].includes(row.preferred_locale), 'Use positive rent, a due day from 1 to 28 and locale en or sw.');
    return {
      id, code, block, status: 'occupied', tenancy, reference, rent, water: integer(row.utility_minor, 'fixed utility'),
      deposit: integer(row.deposit_required_minor, 'required deposit'), name: text(row.tenant_contact_alias, 'a tenant alias', 90),
      contact: text(row.verified_contact_record_ref, 'a contact record reference'), locale: row.preferred_locale,
      leaseStart: row.lease_start, leaseEnd: row.lease_end_exclusive || null, due: config.period + '-' + String(dueDay).padStart(2, '0'), line: row.line,
    };
  });
}

const directions = {
  credit: 1, deposit_credit: 1, settlement_credit: 1, settlement_debit: -1,
  repair_debit: -1, agency_fee_debit: -1, owner_payout_debit: -1, deposit_refund_debit: -1, reversal_debit: -1,
};
const accepted = {
  bank: ['credit', 'deposit_credit', 'settlement_credit', 'repair_debit', 'agency_fee_debit', 'owner_payout_debit', 'deposit_refund_debit', 'reversal_debit'],
  paybill: ['credit', 'settlement_debit', 'reversal_debit'],
};

export function statement(source, config, rail, { payoutOnly = false, inPeriodPayouts = false } = {}) {
  const rawRows = csv(source, statementHeaders, 240);
  const seen = new Map();
  const duplicates = [];
  const alias = rail === 'bank' ? config.bankAlias : config.paybillAlias;
  const rows = lineCheck(rawRows, row => {
    const { event_type: type, value_date: date } = row;
    requireInput(row.currency === 'KES' && row.account_alias === alias, 'The currency or account alias does not match this book.');
    requireInput(accepted[rail].includes(type), 'This movement type is unavailable for the selected account.');
    requireInput(config.mode === 'agency_managed' || !['agency_fee_debit', 'owner_payout_debit'].includes(type), 'Agency fee and owner payout movements require an agency book.');
    const payout = type === 'owner_payout_debit';
    const during = date >= config.start && date <= config.cutoff;
    requireInput(isDay(date) && (payout ? date > config.cutoff || inPeriodPayouts && during : during),
      'Use the reporting month for bank and PayBill movements. Confirm a post-cutoff payout against the approved statement.');
    requireInput(!payoutOnly || payout && date > config.cutoff, 'Use only post-cutoff owner payout rows in a confirmation file.');
    const amount = integer(row.amount_minor, 'the movement amount', true);
    requireInput(amount * directions[type] > 0, 'The movement amount has the wrong sign or is zero.');
    const key = identifier(row.transaction_key, 'a transaction key');
    const transfer = row.transfer_id ? identifier(row.transfer_id, 'a transfer ID') : '';
    requireInput((type.startsWith('settlement_') || type === 'reversal_debit') === Boolean(transfer), 'Provide a transfer ID for settlements or the original transaction key for a reversal.');
    const reference = row.reference ? text(row.reference, 'a movement reference') : '';
    requireInput(type === 'credit' || reference, 'Add the source reference for this movement.');
    const time = row.occurred_at_eat || '';
    requireInput(!time || new RegExp('^' + date + 'T(?:[01]\\d|2[0-3]):[0-5]\\d:[0-5]\\d\\+03:00$').test(time),
      'Use an EAT timestamp on the value date (for example 10:30:00+03:00).');
    const item = { key, rail, type, date, amount, reference, transfer, time };
    const prior = seen.get(key);
    if (prior) {
      requireInput(JSON.stringify(prior) === JSON.stringify(item), 'The same transaction key has conflicting evidence.');
      duplicates.push({ key, line: row.line });
      return null;
    }
    seen.set(key, item);
    return { ...item, line: row.line };
  }).filter(Boolean);
  return { rows, duplicates };
}

export function filePayload(input) {
  const filename = text(input?.name, 'a CSV filename', 120);
  requireInput(!/[/\\]/.test(filename) && /\.csv$/i.test(filename), 'Use a .csv filename.');
  const contents = input.csv;
  requireInput(typeof contents === 'string' && new TextEncoder().encode(contents).length <= MAX_FILE, 'Upload a UTF-8 CSV file up to 64 KB.');
  return { name: filename, contents, source: text(input?.source, 'the external evidence reference') };
}

export function statementBalances(input, approvedOpening = 0) {
  const opening = integer(input.opening, 'the external opening balance');
  requireInput(opening === approvedOpening, 'The external opening balance must equal the approved opening for this account.');
  return { opening, closing: integer(input.closing, 'the external closing balance') };
}
