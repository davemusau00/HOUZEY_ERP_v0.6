import { csvCell, covers, overlaps } from '../../shared/operations.mjs';
import { periodDates, requireInput } from '../books/inputs.mjs';
import { one, bookPropertyId } from '../db/queries.mjs';

export async function filedRegister(db, id) {
  const row = await one(db, "select b.id, json_extract(b.state_json,'$.rentFile') as file, json_extract(b.state_json,'$.config.period') as period from pilot_book b where " + bookPropertyId + "=? and json_type(b.state_json,'$.issued')='object' order by period desc limit 1", id);
  return row ? { bookId: row.id, period: row.period, ...JSON.parse(row.file) } : null;
}

export function mergeRegister(data, rows) {
  for (const row of rows) {
    const existing = data.units.find(unit => unit.id === row.id);
    requireInput(existing || !data.units.some(unit => unit.block.toUpperCase() === row.block.toUpperCase() && unit.code.toUpperCase() === row.code.toUpperCase()),
      'A unit code already exists under a different ID. Review the register before importing.');
    if (!existing) data.units.push({ id: row.id, block: row.block, code: row.code, type: '', rent: row.rent });
    if (row.status !== 'occupied' || data.tenancies.some(lease => lease.id === row.tenancy)) continue;
    requireInput(!data.tenancies.some(lease => lease.terms.some(term =>
      (lease.unit === row.id || term.reference === row.reference) && overlaps(term, row.leaseStart, row.leaseEnd))),
      'An existing tenancy or collection reference overlaps the imported record for ' + row.code + '.');
    data.tenancies.push({
      id: row.tenancy, unit: row.id, name: row.name, contact: row.contact, locale: row.locale, movedOut: null,
      terms: [{ start: row.leaseStart, end: row.leaseEnd, rent: row.rent, water: row.water, deposit: row.deposit,
        reference: row.reference, dueDay: Number(row.due.slice(-2)) }],
    });
  }
}

export function generateRoll(ctx, period) {
  const { start, next } = periodDates(period);
  requireInput(['operator', 'finance'].includes(ctx.member.role), 'The property operator stages a rent roll.', 403);
  requireInput(ctx.data.units.length > 0, 'Add units or import the filed register before staging bills.');
  const quote = row => row.map(csvCell).join(',');
  const header = 'source_unit_id,source_lease_id,property_code,block_code,unit_code,unit_status,lease_start,lease_end_exclusive,tenant_contact_alias,verified_contact_record_ref,preferred_locale,currency,rent_minor,utility_minor,deposit_required_minor,due_day,old_collection_reference,owner_mandate_ref';
  const { propertyCode, mandate } = ctx.config;
  const rows = ctx.data.units.map(unit => {
    const terms = ctx.data.tenancies.filter(lease => lease.unit === unit.id)
      .flatMap(lease => lease.terms.filter(term => overlaps(term, start, next)).map(term => ({ lease, term })));
    if (!terms.length) return quote([unit.id, '', propertyCode, unit.block, unit.code, 'vacant', '', '', '', '', '', 'KES', unit.rent, 0, 0, '', '', '']);
    const [{ lease, term }] = terms;
    requireInput(terms.length === 1 && covers(term, start) && (!term.end || term.end >= next),
      'Unit ' + unit.code + ' changes tenancy or rent mid-month. Review the split period before staging a full-month bill.');
    return quote([unit.id, lease.id, propertyCode, unit.block, unit.code, 'occupied', term.start, term.end, lease.name,
      lease.contact, lease.locale, 'KES', term.rent, term.water, term.deposit, term.dueDay, term.reference, mandate]);
  });
  return { name: 'register-' + period + '.csv', source: 'Property register revision ' + ctx.version, csv: [header, ...rows].join('\n') + '\n' };
}
