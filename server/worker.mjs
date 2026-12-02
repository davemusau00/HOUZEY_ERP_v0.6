import assets from 'houzey-site-assets';
import { applicationFetch } from './runtime.mjs';

const retireWorker = `self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', event => event.waitUntil((async () => {
  for (const key of await caches.keys()) if (key.startsWith('houzey-demo-')) await caches.delete(key);
  await self.registration.unregister();
})()));`;

export function serveAssets(request) {
  const { pathname } = new URL(request.url);
  if (request.method !== 'GET' && request.method !== 'HEAD') return new Response(null, { status: 405 });
  if (pathname === '/sw.js') {
    return new Response(request.method === 'HEAD' ? null : retireWorker, {
      headers: { 'content-type': 'application/javascript; charset=utf-8', 'cache-control': 'no-store' },
    });
  }
  const resource = pathname === '/' ? '/index.html' : pathname;
  const asset = Object.hasOwn(assets, resource) && assets[resource];
  if (!asset) return new Response('Page unavailable', { status: 404 });
  const [type, contents] = asset;
  const immutable = /^\/assets\/[^/]+-[A-Za-z0-9_\-]{8}\.[a-z0-9]+$/.test(resource);
  const headers = {
    'content-type': type, 'x-content-type-options': 'nosniff', 'referrer-policy': 'same-origin',
    'cache-control': immutable ? 'public, max-age=31536000, immutable' : 'private, no-cache',
  };
  return new Response(request.method === 'HEAD' ? null : Uint8Array.from(atob(contents), c => c.charCodeAt(0)), { headers });
}

export default {
  fetch(request, env) {
    return applicationFetch(request, env.DB, serveAssets);
  },
};
