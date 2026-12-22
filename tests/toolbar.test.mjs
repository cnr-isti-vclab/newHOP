import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';

class Element {
  children = [];
  attributes = {};
  listeners = {};
  style = {};
  classList = { toggle() {} };

  appendChild(child) { this.children.push(child); return child; }
  setAttribute(name, value) { this.attributes[name] = value; }
  addEventListener(name, listener) { this.listeners[name] = listener; }
}

function fixture() {
  const document = {
    head: new Element(),
    getElementById: () => null,
    createElement: () => new Element()
  };
  const source = readFileSync(new URL('../src/ui/Toolbar.ts', import.meta.url), 'utf8');
  const output = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 }
  }).outputText;
  const exports = {};
  runInNewContext(output, { exports, document, getComputedStyle: () => ({ position: 'relative' }) });

  let fitCalls = 0;
  const presenter = {
    container: new Element(),
    interaction: { onModeChange: () => () => {} },
    fitToScene: () => { fitCalls++; }
  };
  return { Toolbar: exports.Toolbar, presenter, get fitCalls() { return fitCalls; } };
}

test('default toolbar omits Fit', () => {
  const f = fixture();
  new f.Toolbar(f.presenter);
  const buttons = f.presenter.container.children[0].children[0].children;
  assert.deepEqual(buttons.map((button) => button.attributes['aria-label']),
    ['Reset view', 'Zoom in', 'Zoom out', 'Fullscreen']);
});

test('explicit Fit button still fits the scene', () => {
  const f = fixture();
  new f.Toolbar(f.presenter, { buttons: ['fit'] });
  const button = f.presenter.container.children[0].children[0].children[0];
  assert.equal(button.attributes['aria-label'], 'Fit to scene');
  button.listeners.click({});
  assert.equal(f.fitCalls, 1);
});
