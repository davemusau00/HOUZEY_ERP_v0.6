import { cp, mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { dirname, join, resolve } from 'node:path';
import { build } from 'esbuild';
import { loadSiteConfig } from './config.mjs';
import { pages, document } from './pages.mjs';
import { scenarios } from './contract.mjs';

const root = resolve('acquisition/site');
const output = resolve(process.env.HOUZEY_PUBLIC_OUTPUT ?? 'dist-public');
await mkdir(output, { recursive: true });
const config = await loadSiteConfig();
const captureDirectory = join(root, 'assets/captures');
let captures = new Set();
try { captures = new Set((await readdir(captureDirectory)).filter(file => file.endsWith('.webp')).map(file => file.slice(0, -5))); }
catch {}

const assets = join(output, 'assets');
await mkdir(assets, { recursive: true });
await mkdir(join(assets, 'captures'), { recursive: true });
await cp('public/assets/houzey.svg', join(assets, 'houzey.svg'));
for (const filename of ['houzey-192.png', 'houzey-512.png']) {
  try { await cp(join('public/assets', filename), join(assets, filename)); } catch {}
}
for (const capture of captures) await cp(join(captureDirectory, capture + '.webp'), join(assets, 'captures', capture + '.webp'));
const dmSans = await import.meta.resolve('@fontsource-variable/dm-sans/files/dm-sans-latin-wght-normal.woff2');
const instrument = await import.meta.resolve('@fontsource/instrument-serif/files/instrument-serif-latin-400-normal.woff2');
await cp(new URL(dmSans), join(assets, 'dm-sans.woff2'));
await cp(new URL(instrument), join(assets, 'instrument-serif.woff2'));

const [css, javascript] = await Promise.all([
  build({ entryPoints: [join(root, 'site.css')], bundle: true, write: false, minify: true, format: 'esm', external: ['/assets/*'] }),
  build({ entryPoints: [join(root, 'site.mjs')], bundle: true, write: false, minify: true, format: 'esm', platform: 'browser' }),
]);
const contentHash = value => createHash('sha256').update(value).digest('hex').slice(0, 12);
const cssName = `/assets/site.${contentHash(css.outputFiles[0].contents)}.css`;
const jsName = `/assets/site.${contentHash(javascript.outputFiles[0].contents)}.js`;
await writeFile(join(output, cssName.slice(1)), css.outputFiles[0].contents);
await writeFile(join(output, jsName.slice(1)), javascript.outputFiles[0].contents);

const allPages = pages(config, captures);
const routes = new Set(allPages.map(item => item.route));
if (routes.size !== allPages.length || !routes.has('/') || !routes.has('/404')) throw new Error('Public page routes must be unique and include the homepage and 404.');
const demoDocument = allPages.find(item => item.route === '/demo');
for (const [id] of scenarios) {
  if (!demoDocument.content.includes('data-demo="' + id + '"')) throw new Error('Missing guided scenario ' + id + '.');
}

for (const item of allPages) {
  const target = item.route === '/404' ? join(output, '404.html')
    : item.route === '/' ? join(output, 'index.html')
      : join(output, item.route.slice(1), 'index.html');
  await mkdir(dirname(target), { recursive: true });
  await writeFile(target, document(config, item, { css: cssName, js: jsName }, captures));
}

const rentTemplate = await readFile('docs/fixtures/rent_roll.csv');
await writeFile(join(assets, 'rent-roll-template.csv'), rentTemplate);
await writeFile(join(output, 'robots.txt'), config.production
  ? `User-agent: *\nAllow: /\nDisallow: /request-received\nDisallow: /maintenance\nSitemap: ${config.publicOrigin}/sitemap.xml\n`
  : 'User-agent: *\nDisallow: /\n');
if (config.production) {
  const indexable = allPages.filter(item => !item.noindex && item.route !== '/404' && item.route !== '/maintenance');
  await writeFile(join(output, 'sitemap.xml'), '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + indexable.map(item =>
      '<url><loc>' + config.publicOrigin + (item.route === '/' ? '/' : item.route) + '</loc></url>').join('') + '</urlset>\n');
}
const routesReport = allPages.map(item => `${item.route}\t${item.title}`).join('\n') + '\n';
await writeFile(join(output, 'routes.txt'), routesReport);
console.log(`Built ${allPages.length} public routes for ${config.stage} at ${output}`);
