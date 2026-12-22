import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';

const projectRoot = dirname(dirname(fileURLToPath(import.meta.url)));
const scriptsDir = join(projectRoot, 'scripts');

function createFixture() {
  const root = mkdtempSync(join(tmpdir(), 'newhop-distribution-test-'));
  function write(parts, content) {
    const path = join(root, ...parts);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, content);
  }

  mkdirSync(join(root, 'scripts'));
  for (const file of ['build-distribution.mjs', 'distribution-manifest.mjs', 'generate-third-party-notices.mjs']) {
    cpSync(join(scriptsDir, file), join(root, 'scripts', file));
  }
  write(['package.json'], JSON.stringify({ version: '2026.1.1' }));
  write(['package-lock.json'], JSON.stringify({ packages: { '': {}, 'node_modules/example-dep': {} } }));
  write(['node_modules', 'example-dep', 'package.json'], JSON.stringify({
    name: 'example-dep', version: '1.0.0', license: 'MIT'
  }));
  write(['node_modules', 'example-dep', 'LICENSE'], 'Example license text');
  for (const parts of [
    ['LICENSE'], ['docs', 'authoring', 'README.md'], ['docs', 'authoring', 'distribution-index.html'],
    ['docs', 'authoring', 'index.html'], ['examples', 'minimal.html'],
    ['dist', 'newhop.js'], ['dist', 'newhop.global.js'], ['dist', 'corto.em.js'], ['dist', 'las-worker.js']
  ]) {
    write(parts, '');
  }
  write(['dist', 'las-worker.js'], 'LAS worker');
  write(['docs', 'authoring', 'index.html'],
    '<a href="../../index.html">Home</a><a href="../../examples/minimal.html">Example</a>' +
    '<pre><code>href="../../example-code"</code></pre>');
  mkdirSync(join(root, 'docs', 'development'), { recursive: true });
  return root;
}

for (const state of ['missing', 'outdated']) {
  test(`distribution regenerates ${state} notices`, () => {
    const root = createFixture();
    try {
      const source = join(root, 'docs', 'development', 'third-party-notices.md');
      if (state === 'outdated') writeFileSync(source, 'Outdated notices\n');
      execFileSync(process.execPath, [join(root, 'scripts', 'build-distribution.mjs')], { cwd: root });
      const generated = readFileSync(source, 'utf8');
      assert.match(generated, /example-dep \| 1\.0\.0 \| MIT/);
      assert.equal(readFileSync(join(root, 'authoring-package', 'THIRD-PARTY-NOTICES.md'), 'utf8'), generated);
      const docs = join(root, 'authoring-package', 'docs');
      const index = readFileSync(join(docs, 'index.html'), 'utf8');
      assert.match(index, /href="\.\.\/index\.html"/);
      assert.match(index, /href="\.\.\/examples\/minimal\.html"/);
      assert.match(index, /<pre><code>href="\.\.\/\.\.\/example-code"<\/code><\/pre>/);
      assert.equal(existsSync(join(docs, 'authoring')), false);
      assert.equal(readFileSync(join(root, 'authoring-package', 'dist', 'las-worker.js'), 'utf8'), 'LAS worker');
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
}

test('notice generation failure preserves the existing distribution', () => {
  const root = createFixture();
  try {
    const source = join(root, 'docs', 'development', 'third-party-notices.md');
    writeFileSync(source, 'Existing notices\n');
    mkdirSync(join(root, 'authoring-package'));
    const marker = join(root, 'authoring-package', 'existing.txt');
    writeFileSync(marker, 'Existing distribution');
    rmSync(join(root, 'node_modules', 'example-dep', 'LICENSE'));
    const result = spawnSync(process.execPath, [join(root, 'scripts', 'build-distribution.mjs')], {
      cwd: root, encoding: 'utf8'
    });

    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /No license text available/);
    assert.equal(readFileSync(source, 'utf8'), 'Existing notices\n');
    assert.equal(existsSync(marker), true);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('distribution omits the ESM source map and its reference', () => {
  const root = createFixture();
  try {
    const source = join(root, 'dist', 'newhop.js');
    const bundle = 'export const example = 1;\n//# sourceMappingURL=newhop.js.map\n';
    writeFileSync(source, bundle);
    writeFileSync(join(root, 'dist', 'newhop.js.map'), '{"version":3}');
    execFileSync(process.execPath, [join(root, 'scripts', 'build-distribution.mjs')], { cwd: root });
    const dist = join(root, 'authoring-package', 'dist');
    assert.equal(existsSync(join(dist, 'newhop.js.map')), false);
    assert.equal(readFileSync(join(dist, 'newhop.js'), 'utf8'), 'export const example = 1;\n');
    assert.equal(readFileSync(source, 'utf8'), bundle);
    assert.equal(existsSync(join(root, 'dist', 'newhop.js.map')), true);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('distribution requires the LAS worker', () => {
  const root = createFixture();
  try {
    rmSync(join(root, 'dist', 'las-worker.js'));
    const result = spawnSync(process.execPath, [join(root, 'scripts', 'build-distribution.mjs')], {
      cwd: root, encoding: 'utf8'
    });
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /Generated distribution is missing: dist\/las-worker\.js/);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
