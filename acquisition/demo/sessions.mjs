import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, readFileSync, renameSync, rmSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { DemoError } from './allowed.mjs';
import { actors, scenarios } from './scenarios.mjs';

const hour = 60 * 60_000;
const byToken = token => createHash('sha256').update(token).digest('hex');
const newToken = () => randomBytes(32).toString('base64url');
const localEntry = value => typeof value === 'string' && /^\/(?:\?.*)?$/.test(value);
const uuid = /^[a-f0-9-]{36}$/;

function templateManifest(directory) {
  const manifest = JSON.parse(readFileSync(join(directory, 'manifest.json'), 'utf8'));
  if (typeof manifest.version !== 'string' || !manifest.version || manifest.version.length > 120) throw new Error('Invalid demo template version.');
  for (const slug of Object.keys(scenarios)) {
    const item = manifest.scenarios?.[slug];
    const links = Object.entries(item?.links ?? {});
    if (!item || !/^[a-z0-9_-]+\.(sqlite|db)$/.test(item.file) || !Object.hasOwn(actors, item.initialRole) || !localEntry(item.entry)
      || links.some(([role, entry]) => !Object.hasOwn(actors, role) || !localEntry(entry))) {
      throw new Error('Invalid demo template metadata for ' + slug + '.');
    }
    const file = join(directory, item.file);
    if (!statSync(file).isFile() || statSync(file).size > 4_194_304 || existsSync(file + '-wal') || existsSync(file + '-shm')) {
      throw new Error('Checkpoint the bounded demo template for ' + slug + '.');
    }
  }
  return manifest;
}

export function sessionStore({ stateDir, templatesDir, maxSessions = 500, ttl = 24 * hour, idle = 2 * hour, now = Date.now }) {
  const manifest = templateManifest(templatesDir);
  const files = join(stateDir, 'scenarios');
  mkdirSync(files, { recursive: true, mode: 0o700 });
  const db = new DatabaseSync(join(stateDir, 'sessions.sqlite'));
  db.exec(`
    PRAGMA foreign_keys=ON;
    PRAGMA journal_mode=WAL;
    CREATE TABLE IF NOT EXISTS visitor (
      token TEXT PRIMARY KEY, scenario TEXT, context TEXT, role TEXT, activated INTEGER NOT NULL, touched INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS scenario (
      visitor TEXT NOT NULL REFERENCES visitor(token) ON DELETE CASCADE, slug TEXT NOT NULL,
      generation TEXT NOT NULL UNIQUE, template_version TEXT NOT NULL, writes INTEGER NOT NULL DEFAULT 0,
      PRIMARY KEY(visitor,slug)
    );
  `);
  const reader = db.prepare('SELECT * FROM visitor WHERE token=?');
  const sandbox = db.prepare('SELECT * FROM scenario WHERE visitor=? AND slug=?');
  const touch = db.prepare('UPDATE visitor SET touched=? WHERE token=?');
  const writes = db.prepare('UPDATE scenario SET writes=writes+1 WHERE generation=?');
  const active = new Map();

  const filename = id => {
    if (!uuid.test(id)) throw new Error('Invalid demo storage reference.');
    return join(files, id + '.sqlite');
  };
  function discard(id) {
    const file = filename(id);
    for (const suffix of ['', '-wal', '-shm', '.tmp']) rmSync(file + suffix, { force: true });
  }
  const expired = row => now() - row.activated >= ttl || now() - row.touched >= idle;
  function prune() {
    const candidates = db.prepare('SELECT * FROM visitor WHERE activated <= ? OR touched <= ?').all(now() - ttl, now() - idle);
    for (const row of candidates) {
      if (active.has(row.token)) continue;
      const sandboxes = db.prepare('SELECT generation FROM scenario WHERE visitor=?').all(row.token);
      for (const existing of sandboxes) discard(existing.generation);
      db.prepare('DELETE FROM visitor WHERE token=?').run(row.token);
    }
  }

  function visitor(token, required = true) {
    const row = token && reader.get(byToken(token));
    if (!row || expired(row)) {
      if (required) throw new DemoError('This demo session expired. Start a fresh Acacia session.', 410);
      return null;
    }
    if (now() - row.touched >= 30_000) touch.run(now(), row.token);
    return row;
  }

  function current(row) {
    const current = sandbox.get(row.token, row.scenario);
    if (!current || current.template_version !== manifest.version || !existsSync(filename(current.generation))) {
      throw new DemoError('This sample was updated. Start a fresh version of this scenario.', 410);
    }
    return { ...current, file: filename(current.generation), meta: manifest.scenarios[row.scenario] };
  }

  function describe(row, current) {
    return {
      scenario: row.scenario, role: row.role, context: row.context, generation: current.generation,
      entry: current.meta.links?.[row.role] ?? (row.role === current.meta.initialRole ? current.meta.entry : '/'),
    };
  }

  function enter(token, slug, reset = false) {
    if (typeof slug !== 'string' || !Object.hasOwn(scenarios, slug)) throw new DemoError('Choose a published Acacia scenario.', 404);
    const meta = manifest.scenarios[slug];
    let row = visitor(token, false);
    // Reclaim expired visitors before applying the active-session limit.
    const expiredToken = row ? null : token && byToken(token);
    if (expiredToken && active.has(expiredToken)) {
      const stale = reader.get(expiredToken);
      if (stale && expired(stale)) {
        for (const old of db.prepare('SELECT generation FROM scenario WHERE visitor=?').all(expiredToken)) discard(old.generation);
        db.prepare('DELETE FROM visitor WHERE token=?').run(expiredToken);
      }
    }
    if (!row) {
      prune();
      if (db.prepare('SELECT count(*) AS n FROM visitor').get().n >= maxSessions) {
        throw new DemoError('The demo is at capacity. Try again shortly.', 503);
      }
      token = newToken();
      const key = byToken(token);
      db.prepare('INSERT INTO visitor(token,activated,touched) VALUES(?,?,?)').run(key, now(), now());
      row = reader.get(key);
    }
    const old = sandbox.get(row.token, slug);
    const needsCopy = !old || reset || old.template_version !== manifest.version || !existsSync(filename(old.generation));
    const generation = needsCopy ? randomUUID() : old.generation;
    if (needsCopy && !old && db.prepare('SELECT count(*) AS n FROM scenario').get().n >= maxSessions * 3) {
      throw new DemoError('The demo is at capacity. Try again shortly.', 503);
    }
    const role = row.scenario === slug && row.role && !needsCopy ? row.role : meta.initialRole;
    const context = row.scenario === slug && !needsCopy && row.context ? row.context : randomUUID();
    if (needsCopy) {
      const file = filename(generation);
      try {
        copyFileSync(join(templatesDir, meta.file), file + '.tmp');
        renameSync(file + '.tmp', file);
      } catch (error) {
        discard(generation);
        throw error;
      }
    }
    db.exec('BEGIN IMMEDIATE');
    try {
      if (needsCopy) db.prepare('INSERT INTO scenario(visitor,slug,generation,template_version) VALUES(?,?,?,?) '
        + 'ON CONFLICT(visitor,slug) DO UPDATE SET generation=excluded.generation,template_version=excluded.template_version,writes=0')
        .run(row.token, slug, generation, manifest.version);
      db.prepare('UPDATE visitor SET scenario=?,context=?,role=? WHERE token=?').run(slug, context, role, row.token);
      db.exec('COMMIT');
    } catch (error) {
      db.exec('ROLLBACK');
      if (needsCopy) discard(generation);
      throw error;
    }
    if (needsCopy && old) discard(old.generation);
    const next = reader.get(row.token);
    return { token, session: describe(next, current(next)) };
  }

  function checked(token, context) {
    const row = visitor(token);
    if (!row.scenario) throw new DemoError('Start a scenario to continue.', 410);
    if (context !== row.context) throw new DemoError('The demo role or scenario changed. Reload this tab to continue.', 409);
    return { row, selected: current(row) };
  }

  async function serial(token, handler) {
    const key = token ? byToken(token) : null;
    if (!key) return handler();
    const pending = active.get(key);
    if (pending && pending.count >= 16) throw new DemoError('Some demo requests are still running. Try again shortly.', 429);
    const next = (pending?.result ?? Promise.resolve()).then(handler);
    const state = { count: (pending?.count ?? 0) + 1, result: next.catch(() => {}) };
    active.set(key, state);
    return next.finally(() => {
      const latest = active.get(key);
      if (latest === state) active.delete(key);
      else if (latest) latest.count -= 1;
    });
  }

  return {
    serial, enter, checked, prune,
    hasVisitor: token => !!visitor(token, false),
    describe(token) {
      const row = visitor(token, false);
      return row?.scenario ? describe(row, current(row)) : null;
    },
    changeRole(token, context, role) {
      if (typeof role !== 'string' || !Object.hasOwn(actors, role)) throw new DemoError('Choose a fictional role.', 422);
      const { row, selected } = checked(token, context);
      if (row.role !== role) db.prepare('UPDATE visitor SET context=?,role=? WHERE token=?').run(randomUUID(), role, row.token);
      return describe(reader.get(row.token), selected);
    },
    markWrite(selected) {
      if (selected.writes >= 200) throw new DemoError('This scenario reached its practice limit. Reset the scenario to keep trying.', 429);
      writes.run(selected.generation);
    },
    close: () => db.close(),
  };
}
