import { bookAccessJoin, bookPropertyId, hasBookAccess, all } from '../db/queries.mjs';
import { stageOf } from '../books/commands.mjs';

export function readFileStats(file) {
  return { total: file?.rows.length ?? 0, occupied: file?.rows.filter(row => row.status === 'occupied').length ?? 0 };
}

export async function scopedReportBooks(db, subject) {
  const rows = await all(db, 'select b.id,b.state_json,' + bookPropertyId +
    ' as propertyId from pilot_book b ' + bookAccessJoin + ' where ' + hasBookAccess +
    " order by json_extract(b.state_json,'$.config.period') desc", subject, subject);
  return rows.map(row => {
    const state = JSON.parse(row.state_json);
    return { id: row.id, propertyId: row.propertyId, state, stage: stageOf(state) };
  });
}
