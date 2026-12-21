import { defineConfig } from 'vite';
import { createReadStream, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const packageVersion = (JSON.parse(readFileSync(resolve(__dirname, 'package.json'), 'utf8')) as { version: string }).version;
const workers = [
  { route: '/nexus3d/corto.em.js', fileName: 'corto.em.js', source: 'node_modules/nexus3d/dist/corto.em.js' },
  { route: '/loaders.gl/las-worker.js', fileName: 'las-worker.js', source: 'node_modules/@loaders.gl/las/dist/las-worker.js' }
];

export default defineConfig(({ mode }) => ({
  define: {
    __NEWHOP_VERSION__: JSON.stringify(packageVersion),
    __NEWHOP_LIBRARY_URL__: mode === 'global'
      ? 'document.currentScript.src'
      : mode === 'esm'
        ? 'import.meta.url'
        : 'undefined'
  },
  resolve: {
    dedupe: ['three'],
    alias: [
      {
        find: 'web-e57/e57_bg.js',
        replacement: resolve(__dirname, 'node_modules/web-e57/e57_bg.js')
      },
      {
        find: /^web-e57\/e57_bg\.wasm/,
        replacement: resolve(__dirname, 'node_modules/web-e57/e57_bg.wasm')
      },
      {
        find: /^three$/,
        replacement: resolve(__dirname, 'node_modules/three/build/three.module.js')
      }
    ]
  },
  plugins: [
    {
      name: 'newhop-workers',
      configureServer(server) {
        for (const worker of workers) {
          const workerPath = resolve(__dirname, worker.source);
          server.middlewares.use(worker.route, (_request, response, next) => {
            response.setHeader('Content-Type', 'text/javascript');
            createReadStream(workerPath).on('error', next).pipe(response);
          });
        }
      },
      generateBundle() {
        for (const worker of workers) {
          this.emitFile({
            type: 'asset',
            fileName: worker.fileName,
            source: readFileSync(resolve(__dirname, worker.source))
          });
        }
      }
    }
  ],
  build: {
    emptyOutDir: mode === 'esm',
    commonjsOptions: {
      esmExternals: ['three']
    },
    lib: {
      entry: resolve(__dirname, 'src/index.ts'),
      name: 'newHOP',
      formats: [mode === 'global' ? 'iife' : 'es'],
      fileName: () => mode === 'global' ? 'newhop.global.js' : 'newhop.js'
    },
    rollupOptions: {
      external: mode === 'global' ? [] : ['three', /^three\//],
      output: {
        globals: {
          three: 'THREE'
        }
      }
    },
    sourcemap: mode !== 'global'
  }
}));
