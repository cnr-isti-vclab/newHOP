# newHOP authoring package

newHOP is a Three.js framework for interactive 3D heritage presentations. This
package contains everything needed to build a visualization webpage: the built
library, working examples, and the authoring documentation. No installation,
Node.js, or internet connection is required.

## Contents

```text
index.html               start page
dist/                    built library
examples/                working example pages and their assets
docs/                    authoring reference
version.json             package version
LICENSE                  newHOP license (MIT)
THIRD-PARTY-NOTICES.md   licenses of the software included in the library
```

The included example assets were created by the Visual Computing Laboratory, ISTI-CNR, and are available under the MIT license in `LICENSE`. Envmap `examples/media/env.jpg` comes from the [High-Resolution Light Probe Image Gallery](https://vgl.ict.usc.edu/Data/HighResProbes/), courtesy of Prof. Paul Debevec.

## Quick start

Models are loaded with network requests, so serve the package over HTTP instead
of opening the files directly from disk. Nexus (`.nxz` and `.nxs`) models
require a server that supports HTTP byte-range requests, such as a properly
configured Apache or nginx server. Python 3.11's built-in `http.server` does not
support these requests. Open the server's URL for the package root; the start
page lists the examples, and the smallest one is `examples/minimal.html`.

## Your first page

```html
<div id="viewer" style="width: 100%; height: 100vh"></div>

<script src="dist/newhop.global.js"></script>
<script>
  const presenter = new newHOP.Presenter({ mount: 'viewer' });

  presenter.setScene({
    world: { background: 0x1c2024 },
    objects: {
      model: { file: 'examples/models/pumpkin.glb' }
    }
  });
</script>
```

This page uses a model included in the package; replace its path with your own
model when ready. Add `new newHOP.Toolbar(presenter)` for the built-in controls.
Copy the example closest to your goal and change its scene description; the
[authoring documentation](docs/index.html) describes every block.

## Library files

| File | Use |
| --- | --- |
| `dist/newhop.global.js` | Self-contained browser build exposing `newHOP`. It includes Three.js, available as `newHOP.THREE`. Use it for plain HTML pages. |
| `dist/newhop.js` | ES module build for applications with a bundler. Three.js (version 0.160 or later) is not included and must be resolvable by the application. |
| `dist/corto.em.js` | Worker used to decode Nexus (`.nxz`) models. Keep it in the same folder as the library file that you load. |
| `dist/las-worker.js` | Worker used to decode LAS/LAZ point clouds. Keep it in the same folder as the library file that you load. |

## Deploying

A deployed page needs the library file it loads, `corto.em.js` for Nexus models,
`las-worker.js` for LAS/LAZ point clouds, the page itself, and its model and
image assets. Copy those to a web server or kiosk machine; Nexus models require
HTTP byte-range support. Nothing is loaded from a CDN, so a deployment works
offline.

## Documentation

Open `docs/index.html` (or `index.html`, then **Authoring
documentation**). The pages cover the viewer, objects, world, helpers, spots,
navigation, interaction, toolbar, and lighting.

The package version is in `version.json` and available in a page as
`newHOP.VERSION`.

For the library source, architecture, and contribution instructions, see the
development repository, which is separate from this package.
