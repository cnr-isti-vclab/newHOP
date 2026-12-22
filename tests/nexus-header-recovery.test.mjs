import assert from 'node:assert/strict';
import test from 'node:test';
import { openNexusWithHeaderRecovery } from '../src/loaders/NexusHeaderRecovery.ts';

function fixture() {
  const requests = [];
  const errors = [];
  let loaded = 0;
  const mesh = {
    httpRequest(url, start, end, onLoad, onError, onAbort) {
      const request = {
        url, start, end, onLoad, onError, onAbort,
        status: 0,
        statusText: '',
        addEventListener(type, listener) {
          if (type === 'load') this.onLoadEvent = listener;
        },
        complete(status, statusText = '') {
          this.status = status;
          this.statusText = statusText;
          this.onLoadEvent?.();
        }
      };
      requests.push(request);
      return request;
    },
    open(url) {
      this.httpRequest(url, 0, 88, () => { loaded++; }, () => {}, () => {});
    }
  };
  const nexus = { mesh, open: (url) => mesh.open(url) };
  return { nexus, requests, errors, get loaded() { return loaded; } };
}

function header(valid = true, length = 88) {
  const buffer = new ArrayBuffer(length);
  if (valid && length >= 4) new DataView(buffer).setUint32(0, 0x4e787320, true);
  return buffer;
}

test('invalid Nexus header is retried with a cache-busting URL', (t) => {
  t.mock.method(console, 'warn', () => {});
  const f = fixture();
  openNexusWithHeaderRecovery(f.nexus, 'https://example.test/model.nxz?token=example', (error) => f.errors.push(error));
  f.requests[0].onLoad.call({ response: header(false) });
  assert.equal(f.requests.length, 2);
  const retryUrl = new URL(f.requests[1].url);
  assert.equal(retryUrl.searchParams.get('token'), 'example');
  assert.ok(retryUrl.searchParams.has('_newhop_nexus_retry'));
  f.requests[1].onLoad.call({ response: header() });
  assert.equal(f.loaded, 1);
  assert.deepEqual(f.errors, []);
});

test('repeated invalid Nexus headers reject after the retry limit', (t) => {
  t.mock.method(console, 'warn', () => {});
  const f = fixture();
  openNexusWithHeaderRecovery(f.nexus, 'https://example.test/model.nxz', (error) => f.errors.push(error));
  f.requests[0].onLoad.call({ response: header(false) });
  f.requests[1].onLoad.call({ response: header(false, 0) });
  f.requests[2].onLoad.call({ response: header(false) });
  assert.equal(f.requests.length, 3);
  assert.equal(f.loaded, 0);
  assert.match(f.errors[0].message, /after 3 attempts/);
});

test('failed or aborted header requests reject instead of hanging', () => {
  for (const [callback, message] of [
    ['onError', /HTTP byte-range requests/],
    ['onAbort', /aborted/]
  ]) {
    const f = fixture();
    openNexusWithHeaderRecovery(f.nexus, 'https://example.test/model.nxz', (error) => f.errors.push(error));
    f.requests[0][callback]();
    assert.match(f.errors[0].message, message);
  }
});

test('unexpected header HTTP statuses reject instead of hanging', () => {
  for (const [status, statusText] of [[404, 'Not Found'], [416, 'Range Not Satisfiable'], [500, '']]) {
    const f = fixture();
    openNexusWithHeaderRecovery(f.nexus, 'https://example.test/missing.nxz', (error) => f.errors.push(error));
    f.requests[0].complete(status, statusText);
    assert.equal(f.requests.length, 1);
    assert.match(f.errors[0].message, new RegExp(`Nexus header.*missing\\.nxz: HTTP ${status}`));
  }
});

test('failed or aborted index requests reject instead of hanging', () => {
  for (const failure of ['http', 'error', 'abort']) {
    const f = fixture();
    const url = 'https://example.test/model.nxz';
    openNexusWithHeaderRecovery(f.nexus, url, (error) => f.errors.push(error));
    f.requests[0].onLoad.call({ response: header() });
    f.nexus.mesh.httpRequest(url, 88, 256, () => {}, () => {}, () => {});
    if (failure === 'http') f.requests[1].complete(404, 'Not Found');
    else if (failure === 'error') f.requests[1].onError();
    else f.requests[1].onAbort();
    assert.equal(f.errors.length, 1);
    assert.match(f.errors[0].message, failure === 'http' ? /Nexus index.*HTTP 404/ : /Nexus index/i);
  }
});

test('successful index loading restores Nexus request handling', () => {
  const f = fixture();
  const url = 'https://example.test/model.nxz';
  openNexusWithHeaderRecovery(f.nexus, url, (error) => f.errors.push(error));
  f.requests[0].onLoad.call({ response: header() });
  let indexLoaded = false;
  f.nexus.mesh.httpRequest(url, 88, 256, () => { indexLoaded = true; }, () => {}, () => {});
  f.requests[1].onLoad.call({});
  f.nexus.mesh.httpRequest(url, 256, 512, () => {}, () => {}, () => {});
  assert.equal(indexLoaded, true);
  assert.equal(f.requests[2].onLoadEvent, undefined);
  assert.deepEqual(f.errors, []);
});
