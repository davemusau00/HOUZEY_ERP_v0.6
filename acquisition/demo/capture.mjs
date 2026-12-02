// Run after the ERP build and demo seeds. Pass the installed Playwright entry module as the sole argument.
import { createServer } from 'node:http';
import { once } from 'node:events';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import worker from '../../dist/server/index.js';
import { openLocalDatabase } from '../../server/db/sqlite.mjs';
import { nodeHandler } from '../../server/node.mjs';

if (!process.argv[2]) throw new Error('Pass the path to a local Playwright entry module.');
const browserModule = await import(pathToFileURL(resolve(process.argv[2])));
const { chromium } = browserModule.default ?? browserModule;
const seeds = resolve('dist-demo/seeds');
const { version, scenarios } = JSON.parse(readFileSync(join(seeds, 'manifest.json'), 'utf8'));
const captures = resolve('acquisition/site/assets/captures');
const temporary = mkdtempSync(join(tmpdir(), 'houzey-captures-'));
mkdirSync(captures, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.HOUZEY_CAPTURE_BROWSER });
const provenance = [];

async function capture(name, slug, viewport, target, path, identity, caption, setup) {
  const scenario = scenarios[slug];
  const localFile = join(temporary, `${name}.sqlite`);
  copyFileSync(join(seeds, scenario.file), localFile);
  const db = openLocalDatabase(localFile);
  const server = createServer();
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const port = server.address().port;
  server.on('request', nodeHandler(request => worker.fetch(request, { DB: db }), { port, account: identity }));
  const page = await browser.newPage({ viewport });
  try {
    await page.goto(`http://127.0.0.1:${port}${path}`);
    const frame = page.locator(target);
    await frame.waitFor();
    await page.evaluate(() => document.fonts.ready);
    if (setup) await setup(page);
    const png = await frame.screenshot({ animations: 'disabled' });
    const webp = await page.evaluate(async base64 => {
      const img = new Image();
      img.src = `data:image/png;base64,${base64}`;
      await img.decode();
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      canvas.getContext('2d').drawImage(img, 0, 0);
      return { width: canvas.width, height: canvas.height, data: canvas.toDataURL('image/webp', 0.88).split(',')[1] };
    }, png.toString('base64'));
    writeFileSync(join(captures, `${name}.webp`), Buffer.from(webp.data, 'base64'));
    provenance.push({ asset: `${name}.webp`, source: 'HOUZEY ERP 0.6.0', version, scenario: slug, actor: identity.name,
      period: '2026-06', capturedAt: new Date().toISOString(), ...(slug === 'tenant' && { statement: 'OS-ACACIA-202606' }),
      route: path, viewport, width: webp.width, height: webp.height, caption });
  } finally {
    await page.close();
    await new Promise(resolveClose => server.close(resolveClose));
    db.close();
  }
}

const operator = { id: 'local-operator', name: 'Agency operator' };
const tenant = { id: 'acacia-tenant', name: 'Tenant' };
const desktop = { width: 1280, height: 850 };
const closed = scenarios.tenant.records;
const close = `/?book=${closed.book}&section=close`;
try {
  await capture('agency-close', 'tenant', desktop, '#pilot-close', close, operator,
    'Approved June Acacia statement showing KSh 40,400 bank cash and KSh 16,400 payable.');
  await capture('tenant-balance', 'tenant', { width: 390, height: 820 }, 'section.card:has(h2:text-is("Rent and payments"))', scenarios.tenant.entry, tenant,
    'Tenant Balance showing zero due, KSh 20,000 deposit and KSh 2,600 credit.');
  await capture('unit-register', 'tenant', desktop, 'section.card:has(h2:text-is("Unit and tenancy register"))', `/?property=${closed.property}`, operator,
    'Filed Acacia Unit B04 tenancy register for June 2026.');
  await capture('issued-rent', 'tenant', desktop, '#pilot-documents', `/?book=${closed.book}&section=documents`, operator,
    'June Acacia issued bill and approved receipts.');
  await capture('reconciliation', 'tenant', desktop, '#pilot-reconciliation', `/?book=${closed.book}&section=reconciliation`, operator,
    'June BookView reconciliation showing Bank and PayBill proofs at cutoff.');
  writeFileSync(join(captures, 'provenance.json'), JSON.stringify(provenance, null, 2) + '\n');
} finally {
  await browser.close();
  rmSync(temporary, { recursive: true, force: true });
}
