import { rename, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { hasPublicLanding } from './status-content.mjs';

const publicOrigin = new URL(process.env.HOUZEY_PUBLIC_ORIGIN).origin;
const demoOrigin = new URL(process.env.HOUZEY_DEMO_ORIGIN).origin;
const dir = process.env.HOUZEY_STATUS_DIRECTORY ?? '/var/lib/houzey-acquisition/status';

async function observation(url, check) {
  try {
    const response = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(5000) });
    return response.ok && await check(response) ? 'operational' : 'degraded';
  } catch { return 'unavailable'; }
}

const ready = async reply => (await reply.json()).status === 'ready';
const [website, demo, enquiries] = await Promise.all([
  observation(publicOrigin + '/', async reply => hasPublicLanding(await reply.text())),
  observation(demoOrigin + '/ready', ready),
  observation('http://127.0.0.1:8803/ready', ready),
]);
const path = join(dir, 'status-observations.json');
const pending = path + '.partial';
await writeFile(pending, JSON.stringify({ observedAt: new Date().toISOString(), services: { website, demo, enquiries } }) + '\n', { mode: 0o644 });
await rename(pending, path);
