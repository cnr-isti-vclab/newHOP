declare module 'nexus3d' {
  import type * as THREE from 'three';

  interface NexusMesh {
    httpRequest(
      url: string,
      start: number,
      end: number,
      onLoad: (this: XMLHttpRequest) => void,
      onError: () => void,
      onAbort: () => void,
      type?: XMLHttpRequestResponseType
    ): XMLHttpRequest;
    open(url: string): void;
  }

  export class Nexus3D extends THREE.Mesh {
    constructor(url: string, renderer: THREE.WebGLRenderer, options?: Record<string, unknown>);
    mesh: NexusMesh;
    open(url: string): void;
    update(camera: THREE.Camera): void;
    dispose(): void;
  }
}
