import { createReadStream, statSync } from 'node:fs';
import { extname, join, resolve, sep } from 'node:path';

const mime = new Map(Object.entries({
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.xml': 'application/xml; charset=utf-8', '.txt': 'text/plain; charset=utf-8',
  '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.woff': 'font/woff', '.csv': 'text/csv; charset=utf-8',
}));

function isFile(path) {
  try { return statSync(path).isFile(); }
  catch { return false; }
}

export function publicArtifact(root, request, response) {
  if (!['GET', 'HEAD'].includes(request.method)) return response.writeHead(405, { allow: 'GET, HEAD' }).end();
  const relative = request.url.split('?')[0];
  let pathname;
  try { pathname = decodeURIComponent(relative); }
  catch { return response.writeHead(400).end(); }
  if (!pathname.startsWith('/') || pathname.includes('\\') || pathname.split('/').some(part => part.startsWith('.'))) return response.writeHead(404).end();
  const absolute = resolve(root, '.' + pathname);
  if (absolute !== root && !absolute.startsWith(root + sep)) return response.writeHead(404).end();
  const file = [absolute, join(absolute, 'index.html'), absolute + '.html'].find(isFile);
  const selected = file ?? join(root, '404.html');
  const headers = { 'content-type': mime.get(extname(selected)) ?? 'application/octet-stream', 'x-content-type-options': 'nosniff' };
  response.writeHead(file ? 200 : 404, headers);
  if (request.method === 'HEAD' || !isFile(selected)) return response.end();
  createReadStream(selected).pipe(response);
}
