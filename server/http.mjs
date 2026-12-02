import { apiRoute } from '../shared/api.mjs';
import { PilotError, requireInput } from './books/inputs.mjs';
import { clientKey, createBook, getBook, getFile, listBooks, updateBook } from './books/repository.mjs';
import { listLearning, saveLearning } from './learning.mjs';
import { createProcedure, listProcedures, updateProcedure } from './procedures.mjs';
import { searchBooks } from './search.mjs';
import { createProperty, getProperty, listProperties, updateProperty } from './properties.mjs';
import { workspace, operationView, updateOperations } from './operations/workspace.mjs';
import { generateRoll } from './operations/register.mjs';
import { propertyContext } from './operations/access.mjs';
import { portfolio } from './operations/portfolio.mjs';
import { markQueueSeen, reviewQueue } from './review-queue.mjs';

const maxBody = 200_000;
const privateHeaders = {
  'cache-control': 'private, no-store',
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'same-origin',
};

async function readJSON(request, origin) {
  requireInput(request.headers.get('origin') === origin && request.headers.get('sec-fetch-site') !== 'cross-site', 'Use this application to submit changes.', 403);
  requireInput(request.headers.get('content-type')?.split(';')[0] === 'application/json', 'Send JSON for this request.', 415);
  const read = request.body?.getReader();
  requireInput(read, 'Send a request body.', 400);
  const decoder = new TextDecoder('utf-8', { fatal: true });
  let buffer = '', bytes = 0;
  try {
    while (true) {
      const { value, done } = await read.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > maxBody) {
        await read.cancel().catch(() => {});
        throw new PilotError(413, 'This request is too large.');
      }
      buffer += decoder.decode(value, { stream: true });
    }
    const data = JSON.parse(buffer + decoder.decode());
    requireInput(data && typeof data === 'object' && !Array.isArray(data), 'Send a JSON object.', 400);
    return data;
  } catch (failure) {
    if (failure instanceof PilotError) throw failure;
    throw new PilotError(400, 'The request body is not valid JSON.');
  } finally {
    read.releaseLock();
  }
}

const json = (data, status = 200) => Response.json(data, { status, headers: privateHeaders });

export async function apiRequest(request, db, identity, { businessDate } = {}) {
  const url = new URL(request.url);
  try {
    const subject = identity?.id;
    requireInput(typeof subject === 'string' && subject.length > 0 && subject.length <= 180, 'Sign in to HOUZEY to open your property books.', 401);
    requireInput(db, 'The working database is unavailable.', 503);
    const route = apiRoute(url.pathname);
    if (route === '/session' && request.method === 'GET') {
      await db.prepare('select id from erp_property limit 1').first();
      return json({ id: subject, name: identity.name ?? null });
    }
    if (route === '/properties' && request.method === 'GET') return json(await listProperties(db, subject));
    if (route === '/properties' && request.method === 'POST') {
      return json(await createProperty(db, subject, await readJSON(request, url.origin), clientKey(request.headers.get('idempotency-key'))), 201);
    }
    const property = /^\/properties\/([0-9a-f-]{36})(\/books)?$/.exec(route);
    if (property) {
      const [, id, books] = property;
      if (!books && request.method === 'GET') return json(await getProperty(db, id, subject));
      if (!books && request.method === 'PUT') return json(await updateProperty(db, id, subject, await readJSON(request, url.origin)));
      if (books && request.method === 'POST') {
        return json(await createBook(db, subject, await readJSON(request, url.origin), clientKey(request.headers.get('idempotency-key')), id), 201);
      }
    }
    if (route === '/workspace' && request.method === 'GET') return json(await workspace(db, subject));
    if (route === '/portfolio' && request.method === 'GET') return json(await portfolio(db, subject, url.searchParams, businessDate));
    const operations = /^\/properties\/([0-9a-f-]{36})\/operations(?:\/([a-z-]{1,48}))?$/.exec(route);
    if (operations) {
      const [, id, action] = operations;
      if (!action && request.method === 'GET') return json(await operationView(db, id, subject));
      if (action === 'rent-roll' && request.method === 'GET') {
        return json(generateRoll(await propertyContext(db, id, subject), url.searchParams.get('period')));
      }
      if (action && request.method === 'POST') {
        return json(await updateOperations(db, id, subject, action, await readJSON(request, url.origin),
          clientKey(request.headers.get('idempotency-key')), businessDate));
      }
    }
    if (route === '/work-queue/seen' && request.method === 'POST') return json(await markQueueSeen(db, subject, await readJSON(request, url.origin)));
    if (route === '/work-queue' && request.method === 'GET') return json(await reviewQueue(db, subject));
    if (route === '/books' && request.method === 'GET') return json(await listBooks(db, subject));
    if (route === '/books' && request.method === 'POST') {
      const input = await readJSON(request, url.origin);
      return json(await createBook(db, subject, input, clientKey(request.headers.get('idempotency-key'))), 201);
    }
    if (route === '/learning' && request.method === 'GET') return json(await listLearning(db, subject));
    if (route === '/learning' && request.method === 'POST') return json(await saveLearning(db, subject, await readJSON(request, url.origin)));
    if (route === '/search' && request.method === 'GET') return json(await searchBooks(db, subject, url.searchParams.get('q')));
    const procedures = /^\/books\/([0-9a-f-]{36})\/procedures(?:\/([0-9a-f-]{36}))?$/.exec(route);
    if (procedures) {
      const [, book, id] = procedures;
      if (request.method === 'GET' && !id) return json(await listProcedures(db, book, subject));
      if (request.method === 'POST') {
        const input = await readJSON(request, url.origin);
        return id ? json(await updateProcedure(db, book, subject, id, input)) : json(await createProcedure(db, book, subject, input), 201);
      }
    }
    const match = /^\/books\/([0-9a-f-]{36})(?:\/(commands|evidence)\/([a-z0-9-]{1,64}))?$/.exec(route);
    if (match) {
      const [, id, sub, key] = match;
      if (!sub && request.method === 'GET') return json(await getBook(db, id, subject));
      if (sub === 'commands' && request.method === 'POST') {
        const input = await readJSON(request, url.origin);
        return json(await updateBook(db, id, subject, key, input, clientKey(request.headers.get('idempotency-key'))));
      }
      if (sub === 'evidence' && request.method === 'GET') {
        const file = await getFile(db, id, key, subject);
        return new Response(file.contents, { headers: { ...privateHeaders, 'content-type': 'application/octet-stream',
          'content-disposition': 'attachment; filename="' + file.name.replace(/[^A-Za-z0-9_.-]/g, '_') + '"' } });
      }
    }
    return json({ error: 'This HOUZEY route is unavailable.' }, 404);
  } catch (failure) {
    if (failure instanceof PilotError) return json({ error: failure.message, details: failure.details }, failure.status);
    const reference = crypto.randomUUID();
    console.error('HOUZEY request failed', reference, failure?.name);
    return json({ error: 'The server could not complete this request. Retry the same action or contact support with ' + reference + '.' }, 500);
  }
}
