# newHOP

newHOP is a TypeScript and Three.js framework for interactive 3D heritage presentations. It is a modern successor to the 3DHOP approach: scene content is described declaratively, while a central presenter coordinates rendering, navigation, loading, interaction, and runtime control.

The project supports ordinary 3D models, Gaussian splats, supplied Three.js geometry, and interactive hotspot objects. It is intended for browser-based presentations that can run during development with Vite or be deployed as a self-contained local application, including offline museum kiosk installations.

## Project Basis

newHOP is built around a small set of focused runtime components:

- `Presenter` owns the Three.js scene, camera, renderer, lifecycle, and public runtime API.
- `EntityManager` owns object and spot collections, transforms, visibility, appearance, bounds, and disposal.
- `ModelLoader` loads Nexus, GLB/GLTF, PLY, OBJ, and STL model files.
- Spark provides Gaussian-splat rendering for objects declared with `type: 'splat'`.
- `Trackball` provides turntable and full-sphere navigation with authored viewpoints, limits, and runtime animation.
- Picking, measurement, clipping, lighting, and toolbar behavior are provided by focused managers.

Scene declarations are organized into independent blocks such as `world`, `navigation`, `lighting`, `helpers`, `objects`, and `spots`. Objects and spots have separate runtime namespaces.

## Requirements

- Node.js with npm
- A browser with WebGL support

Install dependencies from the project root:

```text
npm install
```

## Development

Start the Vite development server:

```text
npm run dev -- --host 127.0.0.1
```

Then open the URL reported by Vite. The root page lists the available examples. Examples load the generated bundle from `dist/`, so run `npm run build` after changing the library source.

Available examples:

- `examples/minimal.html` - smallest deployable page using the global bundle
- `examples/basic.html` - basic viewer setup
- `examples/advanced.html` - multiple models, transforms, tools, clipping, picking, and measurement
- `examples/animation.html` - GLB shape-key animation playback
- `examples/splats.html` - Gaussian splat (SPZ) shown with other models
- `examples/turntable.html` - runtime navigation controls
- `examples/navigation.html` - switchable turntable and full-sphere navigation
- `examples/transforms.html` - runtime object transforms
- `examples/lighting.html` - scene lights and flashlight controls
- `examples/spots.html` - spot visibility, highlighting, and click events
- `examples/multi-viewer.html` - two independent viewers in one page
- `examples/z-up.html` - Z-up navigation with an architectural model

### GLB animation clips

GLB/GLTF animations can be discovered and controlled through the `Presenter` API. The
`clip` property is optional when enabling autoplay; omitting it plays the first clip
found in the file. Clips without names are exposed as `Animation 1`, `Animation 2`,
and so on.

```ts
await presenter.setScene({
  objects: {
    animated: {
      file: 'models/opening.glb',
      animation: {
        autoplay: true,
        mode: 'loop'
      }
    }
  }
});

const clips = presenter.getObjectAnimations('animated');
presenter.playObjectAnimation('animated', clips[0].name);
```

To select a particular clip, pass its name from `getObjectAnimations()` as the
second argument to `playObjectAnimation()`.

## Building

Run the validation and build pipeline:

```text
npm run typecheck
npm run build
```

The build produces:

- `dist/newhop.js` - ESM library build
- `dist/newhop.global.js` - self-contained browser global build
- `dist/corto.em.js` - Nexus3D worker beside the built library

The ESM build externalizes Three.js for application bundlers. The global build bundles Three.js and Spark support, making it suitable for a simple browser deployment without CDN dependencies.

To generate the author-facing distribution package, run `npm run build:distribution`. This is needed only when debugging the distribution procedure or producing a package; see the [release checklist](docs/development/release.md).

## Basic Scene

A scene can declare a model and shared navigation settings like this, using the global bundle:

```html
<div id="viewer"></div>
<script src="dist/newhop.global.js"></script>
<script>
  const { Presenter } = newHOP;

  const presenter = new Presenter({ mount: 'viewer' });

  presenter.setScene({
    world: {
      background: 0x202b3c
    },
    navigation: {
      type: 'turntable',
      homeView: {
        target: [0, 0, 0],
        azimuth: 35,
        elevation: 18,
        distance: 4
      }
    },
    objects: {
      model: {
        file: 'models/example.glb',
        position: [0, 0, 0]
      },
      scan: {
        type: 'splat',
        file: 'models/example.spz',
        rotation: [0, 0, 180]
      }
    }
  });
</script>
```


## Offline Deployment

This repository is for developing newHOP. Authors building a visualization page should use the authoring package published with each release, which contains the built library, curated examples, and author documentation. See [Decision 0023](docs/development/decisions/0023-authoring-distribution-boundary.md).

A fully local kiosk deployment needs only the built files and the page's own assets. The [minimal example](examples/minimal.html) demonstrates the global bundle:

```text
dist/
  newhop.global.js
  corto.em.js            # required when Nexus models are used
examples/
  minimal.html
  models/
```

newHOP locates the Nexus worker beside the loaded library, so deploy `newhop.global.js` and `corto.em.js` together when a page uses Nexus models. Serve the files over HTTP rather than opening them from `file://`. No internet connection, CDN, npm installation, or Node.js runtime is required after the built files and assets have been copied to the deployment.

## Documentation

Author-facing reference pages:

- [Authoring documentation](docs/authoring/index.html)
- [Authoring package README](docs/authoring/README.md)
- [Viewer](docs/authoring/viewer.html)
- [Objects](docs/authoring/objects.html)
- [World](docs/authoring/world.html)
- [Helpers](docs/authoring/helpers.html)
- [Spots](docs/authoring/spots.html)
- [Navigation](docs/authoring/navigation.html)
- [Interaction](docs/authoring/interaction.html)
- [Basic toolbar](docs/authoring/toolbar.html)
- [Lighting](docs/authoring/illumination.html)

Developer documentation:

- [Architecture](docs/development/architecture.md)
- [Contributing](docs/development/contributing.md)
- [Release checklist](docs/development/release.md)
- [Third-party notices](docs/development/third-party-notices.md)
- [Roadmap](docs/development/roadmap.md)
- [Architecture decisions](docs/development/decisions/)

## Repository Notes

`dist/`, `authoring-package/`, and `node_modules/` are generated or installed content. The `examples/models/` directory contains redistributable example assets. The ignored `workbench/` directory is reserved for project pages, experiments, and project-specific or non-redistributable assets. Large Gaussian-splat and Nexus files should be reviewed before committing them to a public Git repository; smaller substitutes or Git LFS may be more appropriate.

The project is currently focused on the core viewer, scene authoring API, examples, and documentation. See the roadmap and decision records for current priorities and architectural context.
