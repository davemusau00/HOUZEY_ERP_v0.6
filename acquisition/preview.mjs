import { spawn } from 'node:child_process';
import { createServer, request as forward } from 'node:http';
import { existsSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { publicArtifact } from './static.mjs';

const publicOrigin = new URL(process.env.HOUZEY_PUBLIC_ORIGIN ?? 'http://127.0.0.1:8800');
const demoOrigin = new URL(process.env.HOUZEY_DEMO_ORIGIN ?? 'http://127.0.0.1:8801');
const staffOrigin = new URL(process.env.HOUZEY_STAFF_ORIGIN ?? 'http://127.0.0.1:8802');
for (const origin of [publicOrigin, demoOrigin, staffOrigin]) {
  if (origin.protocol !== 'http:' || origin.hostname !== '127.0.0.1' || !origin.port || origin.href !== origin.origin + '/') {
    throw new Error('Local preview needs three explicitly ported HTTP loopback origins.');
  }
}
const intakePort = Number(process.env.HOUZEY_INTAKE_PORT ?? 8803);
const ports = [Number(publicOrigin.port), Number(demoOrigin.port), Number(staffOrigin.port), intakePort];
if (ports.some(port => !Number.isInteger(port) || port < 1024 || port > 65535) || new Set(ports).size !== 4) throw new Error('Choose four distinct loopback ports.');

const root = resolve('dist-public');
if (!existsSync(resolve(root, 'index.html')) || !existsSync(resolve('dist-demo/seeds/manifest.json'))) throw new Error('Run npm run build:acquisition first.');
const data = resolve(process.env.HOUZEY_ACQUISITION_PREVIEW_STATE ?? '.houzey-acquisition/preview');
mkdirSync(data, { recursive: true });
const env = { ...process.env, HOUZEY_PUBLIC_ORIGIN: publicOrigin.origin, HOUZEY_DEMO_ORIGIN: demoOrigin.origin,
  HOUZEY_STAFF_ORIGIN: staffOrigin.origin, HOUZEY_DEMO_PORT: demoOrigin.port, HOUZEY_STAFF_PORT: staffOrigin.port,
  HOUZEY_INTAKE_PORT: String(intakePort), HOUZEY_DEMO_STATE: resolve(data, 'demo'), HOUZEY_LEADS_DB: resolve(data, 'leads.sqlite') };
delete env.HOUZEY_INTAKE_MODE;
delete env.HOUZEY_STAFF_AUTH_FILE;
if (!env.HOUZEY_LOCAL_STAFF_PASSWORD) env.HOUZEY_INTAKE_MODE = 'public';

const children = ['acquisition/demo/server.mjs', 'acquisition/intake/start.mjs'].map(entry => spawn(process.execPath, [entry], { env, stdio: 'inherit' }));
const server = createServer((req, res) => {
  if (req.headers.host !== publicOrigin.host) return res.writeHead(404).end();
  if (!req.url.split('?')[0].startsWith('/api/public/v1/')) return publicArtifact(root, req, res);
  const proxy = forward({ hostname: '127.0.0.1', port: intakePort, path: req.url, method: req.method, headers: req.headers }, upstream => {
    res.writeHead(upstream.statusCode, upstream.headers);
    upstream.pipe(res);
  });
  proxy.on('error', () => {
    if (!res.headersSent) res.writeHead(503, { 'content-type': 'application/json', 'cache-control': 'no-store' });
    res.end(JSON.stringify({ error: 'The enquiry service is starting. Please retry.' }));
  });
  req.pipe(proxy);
});

let stopping = false;
function stop(code = 0) {
  if (stopping) return;
  stopping = true;
  process.exitCode = code;
  server.close();
  children.forEach(child => child.kill());
}
for (const child of children) {
  child.on('exit', () => stop(1));
  child.on('error', () => stop(1));
}
server.on('error', error => { console.error(error.message); stop(1); });
process.on('SIGINT', () => stop());
process.on('SIGTERM', () => stop());
server.listen(Number(publicOrigin.port), '127.0.0.1', () => console.log(`HOUZEY acquisition preview · ${publicOrigin.origin}`));
