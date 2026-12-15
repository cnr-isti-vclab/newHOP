import type { Nexus3D } from 'nexus3d';

const HEADER_BYTES = 88;
const NEXUS_MAGIC = 0x4e787320;
const HEADER_RETRIES = 2;

export function openNexusWithHeaderRecovery(nexus: Nexus3D, url: string, reject: (error: Error) => void): void {
  const mesh = nexus.mesh;
  const httpRequest = mesh.httpRequest.bind(mesh);
  let retries = 0;

  // Nexus 1.0.10 references an undefined retry limit when its header is invalid.
  mesh.httpRequest = (requestUrl, start, end, onLoad, onError, onAbort, type) => {
    if (start !== 0 || end !== HEADER_BYTES) {
      return httpRequest(requestUrl, start, end, onLoad, onError, onAbort, type);
    }
    return httpRequest(requestUrl, start, end, function () {
      const buffer: unknown = this.response;
      if (buffer instanceof ArrayBuffer && buffer.byteLength === HEADER_BYTES &&
          new DataView(buffer).getUint32(0, true) === NEXUS_MAGIC) {
        mesh.httpRequest = httpRequest;
        onLoad.call(this);
        return;
      }
      if (retries >= HEADER_RETRIES) {
        reject(new Error(`Unable to load a valid Nexus header for ${url} after ${retries + 1} attempts.`));
        return;
      }
      retries++;
      const retryUrl = new URL(url);
      retryUrl.searchParams.append('_newhop_nexus_retry', `${retries}-${Math.random().toString(36).slice(2)}`);
      console.warn(`Invalid Nexus header; retrying (${retries}/${HEADER_RETRIES}).`);
      mesh.open(retryUrl.href);
    }, () => {
      reject(new Error(`Unable to load the Nexus header for ${url}. Check that the server supports HTTP byte-range requests.`));
    }, () => {
      reject(new Error(`Nexus header request aborted for ${url}.`));
    }, type);
  };
  nexus.open(url);
}
