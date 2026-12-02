import assert from 'node:assert/strict';
import { readFile, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { loadSiteConfig } from './config.mjs';

const output = 'dist-public';

test('public artifact contains real landing, direct pages, available assets and noindex preview metadata', async () => {
  const index = await readFile(join(output, 'index.html'), 'utf8');
  const routes = (await readFile(join(output, 'routes.txt'), 'utf8')).split(/\r?\n/);
  assert.match(index, /Manage rentals\.<br>Track rent\.<br><em>See the full month\.<\/em>/);
  assert.ok(index.indexOf('class="section audience-band"') < index.indexOf('id="workflow"'), 'audience choices appear before the workflow detail');
  assert.match(index, /I manage my own properties/);
  assert.match(index, /I manage properties for owners/);
  assert.match(index, /Explore the demo/);
  assert.match(index, /Book a walkthrough/);
  assert.match(index, /statement exports and related payment evidence/);
  assert.match(index, /noindex, nofollow/);
  assert.match(index, /agency-close\.webp/);
  assert.match(index, /data-image="tenant-balance"/);
  assert.match(index, /role="tablist" aria-label="Preview Acacia workflows"/);
  assert.match(index, /data-preview-choice/);
  assert.match(index, /data-preview-link/);
  assert.ok(routes.some(route => route.startsWith('/product/statement-reconciliation\t')));
  assert.ok(routes.some(route => route.startsWith('/request-received\t')));
  assert.match(await readFile(join(output, 'demo/index.html'), 'utf8'), /data-demo="owner-portal"/);
  const ownerPage = await readFile(join(output, 'for/owner-operators/index.html'), 'utf8');
  assert.match(ownerPage, /For owners who manage their own properties/);
  assert.match(ownerPage, /KSh 18,000 remains after a KSh 2,000 repair/);
  const agencyPage = await readFile(join(output, 'for/agencies/index.html'), 'utf8');
  assert.match(agencyPage, /A different authorised reviewer checks and approves that version/);
  assert.equal(await readFile(join(output, 'robots.txt'), 'utf8'), 'User-agent: *\nDisallow: /\n');
  for (const asset of ['assets/houzey.svg', 'assets/dm-sans.woff2', 'assets/instrument-serif.woff2', 'assets/captures/unit-register.webp', 'assets/rent-roll-template.csv']) {
    assert.ok((await readFile(join(output, asset))).byteLength > 0);
  }
});

test('production site config refuses missing public identity and reviewed policy pages', async () => {
  await assert.rejects(() => loadSiteConfig({ HOUZEY_PUBLIC_STAGE: 'production' }), /HOUZEY_PUBLIC_ORIGIN/);
  const directory = await mkdtemp(join(tmpdir(), 'houzey-policy-config-'));
  try {
    const policies = Object.fromEntries(['privacy', 'terms', 'security', 'data-processing'].map(slug =>
      [slug, { effectiveDate: '2026-12-01', sections: [{ heading: 'Purpose', body: ['Reviewed example policy text.'] }] }]));
    const file = join(directory, 'policies.json');
    await writeFile(file, JSON.stringify(policies));
    const env = {
      HOUZEY_PUBLIC_STAGE: 'production', HOUZEY_PUBLIC_ORIGIN: 'https://www.houzey.example',
      HOUZEY_DEMO_ORIGIN: 'https://demo.houzey.example', HOUZEY_PRIVATE_APP_URL: 'https://app.houzey.example',
      HOUZEY_PUBLIC_LEGAL_ENTITY: 'HOUZEY Example Limited', HOUZEY_PUBLIC_PRIVACY_CONTACT: 'privacy@example.invalid',
      HOUZEY_PUBLIC_CONTACT: 'sales@example.invalid', HOUZEY_PUBLIC_NOTICE_VERSION: '2026-12-01',
      HOUZEY_PUBLIC_LEAD_RETENTION_DAYS: '180', HOUZEY_PUBLIC_POLICIES_FILE: file, HOUZEY_PUBLIC_RELEASE: '0.7.0',
    };
    const config = await loadSiteConfig(env);
    assert.equal(config.production, true);
    assert.equal(config.acceptsEnquiries, true);
    assert.equal(config.policies.privacy.effectiveDate, '2026-12-01');
    await assert.rejects(() => loadSiteConfig({ ...env, HOUZEY_DEMO_ORIGIN: env.HOUZEY_PUBLIC_ORIGIN }), /separate/);
    await assert.rejects(() => loadSiteConfig({ ...env, HOUZEY_PUBLIC_POLICIES_FILE: '' }), /HOUZEY_PUBLIC_POLICIES_FILE/);
  } finally { await rm(directory, { recursive: true, force: true }); }
});
