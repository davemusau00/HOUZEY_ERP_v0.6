import { mkdir, readdir, readFile } from 'node:fs/promises';
import { extname, join, relative } from 'node:path';
import { build } from 'esbuild';

const types = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8', '.woff': 'font/woff', '.woff2': 'font/woff2',
  '.webp': 'image/webp', '.svg': 'image/svg+xml', '.png': 'image/png', '.txt': 'text/plain; charset=utf-8',
};
const files = await readdir('dist', { recursive: true, withFileTypes: true });
const assets = {};
for (const file of files) {
  const parent = file.parentPath;
  const relativeParent = relative('dist', parent).replaceAll('\\', '/');
  if (!file.isFile() || !types[extname(file.name)] || relativeParent === 'server' || relativeParent.startsWith('server/')) continue;
  const filename = join(parent, file.name);
  const publicPath = '/' + [relativeParent, file.name].filter(Boolean).join('/');
  assets[publicPath] = [types[extname(file.name)], (await readFile(filename)).toString('base64')];
}
if (!Object.hasOwn(assets, '/index.html')) throw new Error('Build the frontend before packaging the Worker.');

await mkdir('dist/server', { recursive: true });
await build({
  entryPoints: ['server/worker.mjs'], outfile: 'dist/server/index.js', format: 'esm', bundle: true, minify: true,
  plugins: [{
    name: 'compiled-vite-assets',
    setup(builder) {
      builder.onResolve({ filter: /^houzey-site-assets$/ }, () => ({ path: 'assets', namespace: 'houzey' }));
      builder.onLoad({ filter: /^assets$/, namespace: 'houzey' }, () => ({ contents: 'export default ' + JSON.stringify(assets) }));
    },
  }],
});
