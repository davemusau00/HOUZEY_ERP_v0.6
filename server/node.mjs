import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { Readable } from 'node:stream';
import { openLocalDatabase } from './db/sqlite.mjs';

export function nodeOptions(defaultPort, managedPreview = false) {
  const port = Number(process.env.HOUZEY_LOCAL_PORT ?? process.env.PORT ?? defaultPort);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('Choose a valid HOUZEY_LOCAL_PORT.');
  return { port, host: managedPreview ? '0.0.0.0' : '127.0.0.1', managedPreview };
}

export function localDatabase({ managedPreview }) {
  const filename = managedPreview ? ':memory:' : process.env.HOUZEY_LOCAL_DB ?? '.houzey-local/pilot.sqlite';
  if (filename !== ':memory:') mkdirSync(dirname(filename), { recursive: true });
  return openLocalDatabase(filename);
}

export function nodeHandler(fetchApp, { port, managedPreview, account = { id: 'local-operator', name: 'Local operator' } }) {
  const origin = 'http://127.0.0.1:' + port;
  return async (incoming, outgoing) => {
    try {
      if (!incoming.url?.startsWith('/') || incoming.url.startsWith('//')) { outgoing.writeHead(400).end(); return; }
      if (!managedPreview && incoming.headers.host !== '127.0.0.1:' + port) { outgoing.writeHead(403).end(); return; }
      const headers = new Headers(incoming.headers);
      const requestOrigin = managedPreview && headers.get('sec-fetch-site') === 'same-origin' && headers.has('origin')
        ? new URL(headers.get('origin')).origin : origin;
      headers.set('oai-authenticated-user-id', account.id);
      headers.set('oai-authenticated-user-full-name', account.name);
      headers.delete('oai-authenticated-user-full-name-encoding');
      const method = incoming.method;
      const request = new Request(requestOrigin + incoming.url, {
        method, headers,
        ...(method === 'GET' || method === 'HEAD' ? {} : { body: Readable.toWeb(incoming), duplex: 'half' }),
      });
      const response = await fetchApp(request);
      outgoing.writeHead(response.status, Object.fromEntries(response.headers.entries()));
      if (response.body) Readable.fromWeb(response.body).pipe(outgoing);
      else outgoing.end();
    } catch (error) {
      console.error('HOUZEY local request failed', error.name);
      if (!outgoing.headersSent) outgoing.writeHead(500);
      outgoing.end('Local request failed.');
    }
  };
}
