import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import test from 'node:test';
import { build } from 'vite';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const bundle = resolve(root, 'dist', 'newhop.js');

test('ESM bundle links against standard Three.js exports', () => {
  const script = `
    globalThis.WebGLRenderingContext = class {};
    const module = await import(${JSON.stringify(pathToFileURL(bundle).href)});
    if (typeof module.Presenter !== 'function') throw new Error('Presenter export missing');
  `;
  execFileSync(process.execPath, ['--input-type=module', '-e', script]);
});

test('ESM bundle can be rebuilt in a Vite application', async () => {
  const entry = '\0newhop-consumer-test';
  const result = await build({
    configFile: false,
    logLevel: 'silent',
    plugins: [{
      name: 'newhop-consumer-test',
      resolveId: (id) => id === entry ? entry : null,
      load: (id) => id === entry
        ? `import { Presenter } from ${JSON.stringify(bundle.replace(/\\/g, '/'))}; globalThis.Presenter = Presenter;`
        : null
    }],
    build: {
      write: false,
      minify: false,
      rollupOptions: { input: entry }
    }
  });
  assert.ok(result);
});
