import type { Nexus3D } from 'nexus3d';

const HEADER_BYTES = 88;
const NEXUS_MAGIC = 0x4e787320;
const HEADER_RETRIES = 2;

export function openNexusWithHeaderRecovery(nexus: Nexus3D, url: string, reject: (error: Error) => void): void {
  const mesh = nexus.mesh;
  const httpRequest = mesh.httpRequest.bind(mesh);
  let retries = 0;
  let finished = false;

  const fail = (error: Error): void => {
    if (finished) return;
    finished = true;
    mesh.httpRequest = httpRequest;
    reject(error);
  };

  // Nexus 1.0.10 references an undefined retry limit when its header is invalid.
  mesh.httpRequest = (requestUrl, start, end, onLoad, onError, onAbort, type) => {
    const isHeader = start === 0 && end === HEADER_BYTES;
    const isIndex = start === HEADER_BYTES;
    if (!isHeader && !isIndex) {
      return httpRequest(requestUrl, start, end, onLoad, onError, onAbort, type);
    }
    const part = isHeader ? 'header' : 'index';
    const request = httpRequest(requestUrl, start, end, function () {
      if (!isHeader) {
        finished = true;
        mesh.httpRequest = httpRequest;
        onLoad.call(this);
        return;
      }
      const buffer: unknown = this.response;
      if (buffer instanceof ArrayBuffer && buffer.byteLength === HEADER_BYTES &&
          new DataView(buffer).getUint32(0, true) === NEXUS_MAGIC) {
        onLoad.call(this);
        return;
      }
      if (retries >= HEADER_RETRIES) {
        fail(new Error(`Unable to load a valid Nexus header for ${url} after ${retries + 1} attempts.`));
        return;
      }
      retries++;
      const retryUrl = new URL(url);
      retryUrl.searchParams.append('_newhop_nexus_retry', `${retries}-${Math.random().toString(36).slice(2)}`);
      console.warn(`Invalid Nexus header; retrying (${retries}/${HEADER_RETRIES}).`);
      mesh.open(retryUrl.href);
    }, () => {
      fail(new Error(`Unable to load the Nexus ${part} for ${url}. Check that the server supports HTTP byte-range requests.`));
    }, () => {
      fail(new Error(`Nexus ${part} request aborted for ${url}.`));
    }, type);
    request.addEventListener('load', () => {
      if (request.status !== 0 && request.status !== 200 && request.status !== 206) {
        const status = `${request.status}${request.statusText ? ` ${request.statusText}` : ''}`;
        fail(new Error(`Unable to load the Nexus ${part} for ${url}: HTTP ${status}.`));
      }
    });
    return request;
  };
  nexus.open(url);
}
