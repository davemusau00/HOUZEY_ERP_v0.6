import { spawnSync } from 'node:child_process';
import { mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { createHash } from 'node:crypto';

const release = process.env.HOUZEY_ACQUISITION_RELEASE;
if (!/^[a-zA-Z0-9._-]{1,80}$/.test(release ?? '')) throw new Error('Set an explicit HOUZEY_ACQUISITION_RELEASE before packaging.');
if (process.env.HOUZEY_PUBLIC_STAGE !== 'production' || process.env.HOUZEY_PUBLIC_RELEASE !== release) {
  throw new Error('Build and package the same explicitly configured production public release.');
}
if (process.env.HOUZEY_DEMO_SEED_VERSION !== release) throw new Error('Set HOUZEY_DEMO_SEED_VERSION to the production release identifier.');
for (const file of ['dist-public/index.html', 'dist-demo/client/index.html', 'dist-demo/seeds/manifest.json']) {
  if (!(await stat(file)).isFile()) throw new Error('Run npm run verify:acquisition before packaging the VPS release. Missing ' + file);
}
const manifest = JSON.parse(await readFile('dist-demo/seeds/manifest.json', 'utf8'));
if (manifest.version !== release) throw new Error('Rebuild the demo templates with the same release identifier.');
const output = resolve(process.env.HOUZEY_ACQUISITION_PACKAGE ?? `houzey-acquisition-${release}.tar.gz`);
await mkdir(dirname(output), { recursive: true });
const list = [
  'package.json', 'package-lock.json', 'acquisition', 'server', 'shared', 'drizzle', 'docs/fixtures', 'public/assets/houzey.svg',
  'docs/public-launch', 'docs/PUBLIC_SITE_AND_DEMO.md', 'docs/SAAS.md', 'README.md', 'dist-public', 'dist-demo',
];
const result = spawnSync('tar', ['-czf', output, '--exclude=.houzey-acquisition', '--exclude=.env', '--exclude=.env.*', '-C', resolve('.'), ...list], {
  stdio: 'inherit', windowsHide: true,
});
if (result.error) throw result.error;
if (result.status !== 0) process.exit(result.status ?? 1);
const bytes = await readFile(output);
await writeFile(output + '.sha256', `${createHash('sha256').update(bytes).digest('hex')}  ${output.split(/[\\/]/).at(-1)}\n`);
console.log(`Packaged ${output} (${bytes.byteLength} bytes)`);
