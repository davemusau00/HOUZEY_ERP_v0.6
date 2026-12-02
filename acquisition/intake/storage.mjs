import { createHash, randomBytes } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { IntakeError, validateEnquiry } from './contract.mjs';

const day = 86_400_000;
const maxPerHour = 8;
export const browserReceiptDays = 7;

export const hash = value => createHash('sha256').update(value, 'utf8').digest('hex');

function transaction(db, operation) {
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = operation();
    db.exec('COMMIT');
    return result;
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

function migrate(db) {
  transaction(db, () => {
    const version = db.prepare('PRAGMA user_version').get().user_version;
    if (version > 1) throw new Error('This acquisition service cannot open the newer leads schema.');
    if (version === 0) {
      db.exec(readFileSync(new URL('./migrations/0001_leads.sql', import.meta.url), 'utf8'));
      db.exec('PRAGMA user_version = 1');
    }
  });
}

function receipt(row) {
  return row ? { reference: row.reference, receivedAt: row.received_at, requestType: row.request_type } : null;
}

function transition(row, { action, assignee, note }, actor) {
  if (row.stage === 'closed' || row.stage === 'handed-off') throw new IntakeError(409, 'This enquiry has already been completed.');
  if (action === 'claim' || action === 'assign') {
    if (action === 'claim' && row.assignee) throw new IntakeError(409, 'This enquiry already has an assignee.');
    return {
      stage: row.stage === 'new' ? 'assigned' : row.stage,
      assignee: action === 'claim' ? actor : assignee,
      nextAction: note || row.next_action,
    };
  }
  const allowed = { assigned: ['contacted', 'closed'], contacted: ['contacted', 'qualified', 'closed'], qualified: ['contacted', 'qualified', 'handed-off', 'closed'] };
  if (!allowed[row.stage]?.includes(action)) throw new IntakeError(409, 'Choose a follow-up action available at this stage.');
  if (row.assignee !== actor) throw new IntakeError(403, 'Assign the enquiry to yourself before recording its follow-up.');
  return { stage: action, assignee: row.assignee, nextAction: note };
}

export function openLeads(filename, { noticeVersion, retentionDays, clock = Date.now }) {
  const db = new DatabaseSync(filename);
  try {
    db.exec('PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;');
    if (filename !== ':memory:') db.exec('PRAGMA journal_mode = WAL;');
    migrate(db);
  } catch (error) {
    db.close();
    throw error;
  }

  const byReference = db.prepare('SELECT * FROM enquiry WHERE reference = ?');
  const byRequest = db.prepare('SELECT reference, received_at, request_type, fingerprint, received_ms FROM enquiry WHERE browser_hash = ? AND request_key = ?');
  const recordEvent = db.prepare(`INSERT INTO enquiry_event (enquiry_id, version, actor, action, stage, assignee, note, occurred_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)`);
  const purge = db.prepare('DELETE FROM enquiry WHERE received_ms <= ?');

  return {
    ready: () => Boolean(db.prepare('SELECT 1 FROM sqlite_schema WHERE name = ?').get('enquiry_event')),
    close: () => db.close(),
    purgeExpired: () => purge.run(clock() - retentionDays * day).changes,
    receive(browserHash, key, body) {
      return transaction(db, () => {
        const at = clock();
        const previous = byRequest.get(browserHash, key);
        const fingerprint = hash(body);
        if (previous) {
          if (previous.fingerprint !== fingerprint) throw new IntakeError(409, 'This submission key is already linked to a different request.');
          if (previous.received_ms <= at - browserReceiptDays * day) throw new IntakeError(410, 'This acknowledgement has expired. Open a new enquiry to continue.');
          return { receipt: receipt(previous), replay: true };
        }
        let input;
        try { input = JSON.parse(body); }
        catch { throw new IntakeError(400, 'Send a valid JSON request.'); }
        const lead = validateEnquiry(input, noticeVersion);
        const recent = db.prepare('SELECT count(*) AS total FROM enquiry WHERE browser_hash = ? AND received_ms > ?').get(browserHash, at - 3_600_000);
        if (recent.total >= maxPerHour) throw new IntakeError(429, 'Too many recent enquiries. Please try again later.');

        const reference = 'HZ-' + randomBytes(12).toString('hex').toUpperCase();
        const receivedAt = new Date(at).toISOString();
        const result = db.prepare(`INSERT INTO enquiry (reference, browser_hash, request_key, fingerprint, name, contact,
          role, unit_band, request_type, notice_version, source, process, goals, received_at, received_ms)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
          .run(reference, browserHash, key, fingerprint, lead.name, lead.contact, lead.role, lead.unitBand,
            lead.requestType, lead.noticeVersion, lead.source, lead.process, lead.goals, receivedAt, at);
        recordEvent.run(result.lastInsertRowid, 1, 'visitor', 'received', 'new', null, '', receivedAt);
        return { receipt: { reference, receivedAt, requestType: lead.requestType }, replay: false };
      });
    },
    findReceipt(browserHash, key) {
      const cutoff = clock() - browserReceiptDays * day;
      const row = key ? byRequest.get(browserHash, key) : db.prepare(`SELECT reference, received_at, request_type, received_ms
        FROM enquiry WHERE browser_hash = ? AND received_ms > ? ORDER BY received_ms DESC, id DESC LIMIT 1`).get(browserHash, cutoff);
      return row?.received_ms > cutoff ? receipt(row) : null;
    },
    queue(stage, page, pageSize) {
      const fields = 'reference, name, role, request_type, unit_band, received_at, stage, assignee';
      const from = `SELECT ${fields} FROM enquiry`;
      const paging = ' ORDER BY id DESC LIMIT ? OFFSET ?';
      const limit = pageSize + 1;
      const offset = (page - 1) * pageSize;
      const rows = stage === 'all' ? db.prepare(from + paging).all(limit, offset) : stage === 'open'
        ? db.prepare(`${from} WHERE stage NOT IN ('closed', 'handed-off')${paging}`).all(limit, offset)
        : db.prepare(`${from} WHERE stage = ?${paging}`).all(stage, limit, offset);
      const summary = db.prepare(`SELECT count(*) AS unassigned, min(received_at) AS oldest
        FROM enquiry WHERE stage = 'new' AND assignee IS NULL`).get();
      return { rows: rows.slice(0, pageSize), hasMore: rows.length > pageSize, summary };
    },
    detail(reference) {
      const row = byReference.get(reference);
      if (!row) return null;
      const history = db.prepare('SELECT * FROM enquiry_event WHERE enquiry_id = ? ORDER BY version DESC').all(row.id);
      return { row, history };
    },
    update(reference, actor, change) {
      return transaction(db, () => {
        const row = byReference.get(reference);
        if (!row) throw new IntakeError(404, 'This enquiry is unavailable.');
        if (change.version !== row.version) throw new IntakeError(409, 'This enquiry changed. Review the saved update before trying again.');
        const next = transition(row, change, actor);
        const version = row.version + 1;
        db.prepare('UPDATE enquiry SET stage = ?, assignee = ?, next_action = ?, version = ? WHERE id = ?')
          .run(next.stage, next.assignee, next.nextAction, version, row.id);
        recordEvent.run(row.id, version, actor, change.action, next.stage, next.assignee, change.note, new Date(clock()).toISOString());
        return version;
      });
    },
  };
}
