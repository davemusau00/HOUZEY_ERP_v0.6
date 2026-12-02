import { build } from 'vite';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));
await build({
  configFile: false,
  root,
  publicDir: false,
  esbuild: { jsx: 'automatic' },
  build: { outDir: resolve(root, '../../dist-demo/client'), emptyOutDir: true, target: 'es2020' },
});
