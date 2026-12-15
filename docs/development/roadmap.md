# newHOP Roadmap

This is a working plan, not a promise of release dates. Keep entries small enough to validate in an example.

## Current Baseline

- Trackball navigation supports switchable turntable and full-sphere modes.
- Scene blocks are established for world, navigation, lighting, helpers, objects, and spots.
- Navigation has home view, limits, speed, runtime control, status subscriptions, reset, viewpoint animation, input locking, and double-click recentering.
- Navigation supports Y-up and Z-up scenes without rewriting authored mesh or entity coordinates.
- Scene loading updates bounds and extent helpers incrementally, with a final `onSceneReady()` signal after all entities are ready.
- World content transforms align authored entities without rotating the navigation/reference frame.
- Model loading supports Nexus, GLB/GLTF, PLY, OBJ, STL, LAS, LAZ, and E57; LAS, LAZ, and E57 infer point-cloud rendering automatically.
- GLB/GLTF clips are retained by name, with per-object playback, pause/resume/stop, declaration-time autoplay, time-based scrubbing, and frame-accurate playback-state listeners.
- Helpers support explicit world-space placement; fixed-position grids no longer follow scene-bound refreshes.
- Static HTML documentation covers the viewer, world, helpers, navigation, objects, spots, lighting, interaction, and the basic toolbar.
- Static HTML documentation includes an Interaction reference covering tool ownership and the intended picking and click contracts.
- Presenter screenshots support PNG, JPEG, and WebP data-URL or Blob output, timestamped downloads, and an opt-in toolbar control.
- World backgrounds support runtime partial get/set updates and visibility toggling while retaining loaded image resources.
- The basic Toolbar includes an optional `pickpoint` control with an attached object ID and coordinate readout.
- Auxiliary interaction modes include configurable pickpoint feedback through `setInteractionMode(mode, options?)`.
- Entity behavior profiles currently control bounds, clipping, generic picking, and distance measurement for imported, hotspot, and procedural entities; `clippable` and `measurable` override the clipping and measurement participation of a profile.
- A generated authoring distribution (`npm run build:distribution`) and a manually triggered GitHub Release workflow produce separate developer and authoring packages. Releases use calendar versioning (`YYYY.M.D`, [Decision 0024](decisions/0024-calendar-versioning.md)).

## Next Priorities

### Navigation

- Centralize navigation fallback values in exported `TRACKBALL_DEFAULTS` and `TRACKBALL_GIZMO_DEFAULTS` structures, following the defaults convention in `AGENTS.md`. The values are currently literals in `Trackball` and `TrackballGizmo`.
- Add focused tests for limits, home view, animation interruption, subscriptions, and double-click recentering.
- Improve the turntable interaction model based on real application experiments.
- Decide whether named viewpoints should extend the existing save/restore API.
- Add focused tests for sphere arcball math, mode conversion, pose animation, sphere home views, and Y-up/Z-up pole conversions.

### Scene Blocks

- Document and validate the remaining `world` and `lighting` properties.
- Extend explicit placement controls consistently across helper types and clarify which helpers follow scene bounds.
- Keep renderer options such as antialiasing, alpha, and shadows owned by `Presenter` construction; add scene-level viewer configuration only if a concrete authoring need establishes clear ownership.
- Extend runtime transform APIs only if later use cases require additional constraints or animation support.

### NXS Loading and Rendering Rework

- Replace the temporary NXS color/texture workaround with explicit material and attribute ownership. The current behavior intentionally allows only one color source at a time, gives texture data precedence, and supplies a placeholder color stream to avoid an empty data stream.
- Define a stable boundary between Nexus progressive loading, its native WebGL rendering path, and Three.js renderer state, including texture-unit and texture-binding synchronization or a deliberately isolated render path.
- Rework NXS material creation and runtime appearance updates for textured, vertex-colored, untextured, uniform-color, shadeless, transparent, and double-sided models without mutating format-owned data as a compatibility side effect.
- Define NXS bounds semantics for progressive data, camera fitting, scene extents, clipping, picking, and measurement, documenting the conservative bounding-sphere limitation where no tighter format metadata is available.
- Review NXS lifecycle ownership for concurrent loads, request cancellation, failed loads, repeated remove/reload, multiple instances, renderer disposal, texture disposal, and scene replacement.
- Add browser regression scenes covering textured and untextured NXS files, color and no-color variants, multiple NXS instances, NXS mixed with textured Three.js assets, appearance toggles, transforms, fit-to-scene, and remove/reload behavior.
- Keep the public model-loading and appearance documentation aligned with the final NXS ownership and rendering contract.

### Unified Entities and Procedural Geometry

- Extend the entity model so imported models, Three.js primitives, custom buffer geometry, dynamic geometry, and gizmos share identity, visibility, transforms, and lifecycle management.
- Add runtime APIs for mutating or replacing procedural geometry while preserving entity identity, interaction state, and disposal ownership.
- Support simple unlit materials and custom shaders for gizmos, while allowing standard shaded materials for intermediate procedural scene geometry.
- Define and document dynamic geometry bounds refresh and renderer update behavior.
- Add an example covering a shaded procedural object, a dynamic polyline or grid, and an overlay gizmo using the existing behavior profiles.

### Clipping and Section Planes

- The initial implementation provides three independently enabled, axis-aligned open section planes. Relative positions use normalized scene bounds and absolute positions use world-space coordinates.
- Mesh objects are required to support clipping. Primitive lines and points participate when their materials support Three.js clipping; Gaussian-splat clipping remains optional.
- Helpers, gizmos, and measurement graphics remain outside clipping through participation policy and dedicated overlay roots.
- Keep plane movement cheap by updating persistent shader planes and shared active-plane state without CPU geometry slicing or per-move scene traversal.
- The initial toolbar exposes per-axis enable/invert controls and a global section-plane visibility toggle; keep visual helpers outside bounds, clipping, picking, and measurement.
- Defer per-object opposite-side clipping for before/after comparisons, solid caps, translucent discarded halves, and oblique planes until the axis-aligned open workflow is stable.

### Model Animation

- Add focused tests for clip discovery, clip selection, duration clamping, mixer lifecycle, declaration-time autoplay, and repeated or skinned model instances.
- Decide whether frame-based seeking is needed in addition to the implemented seconds-based seeking; glTF clips do not reliably carry a source frame rate.
- Add focused tests for pingpong effective-time mapping, resume behavior, listener lifecycle, and listener updates during scrubbing.

### Tools and UI

- Add examples for compass and minimap observers using `onNavigationChange`.
- Add focused browser coverage for the object-only, drag-qualified generic picking contract described in `docs/authoring/interaction.html`.
- Improve Toolbar customization and accessibility.

### Quality and Collaboration

- Add automated browser checks for the minimal and advanced examples.
- Add unit tests for pure navigation math and limit normalization.
- Carefully review scene disposal for both in-place scene reset and permanent Presenter/viewer removal, including animation mixers, event listeners, renderer resources, and overlapping asynchronous scene loads.
- Add a pull-request checklist and a CI workflow for ordinary commits. The manually triggered Release workflow already exists; see [release.md](release.md).
- Keep generated bundles out of hand-edited workflows; release generation is documented in [release.md](release.md).

### Repository Preparation

- Finish a small set of tests, examples, and documentation improvements before creating the public repository.
- Curate `examples/` and its assets as the author-facing distribution set.
- Validate the generated authoring distribution (`npm run build:distribution`) through a first run of the manual Release workflow.
- Review the licenses and redistribution requirements for bundled dependencies. Third-party code notices are regenerated during distribution assembly and shipped as `THIRD-PARTY-NOTICES.md`.
- The current example assets, except `examples/media/env.jpg`, were created by the Visual Computing Laboratory, ISTI-CNR, and are available under MIT. `env.jpg` comes from the [High-Resolution Light Probe Image Gallery](https://vgl.ict.usc.edu/Data/HighResProbes/), courtesy of Prof. Paul Debevec. Document the terms and confirm redistribution rights for any assets added later.
- Define the first repository snapshot, including which generated bundles and large demonstration assets belong in Git.

## Open Questions

- Should runtime state updates emit a richer event with source and phase, or is `TrackballStatus` sufficient?
- Should `reset()` support an optional animation duration?
- Should scene-block types expose more explicit mode-specific home-view unions while preserving the current shared navigation block?
- Which object and spot properties should be strict errors when they are unsupported or ignored?
- Should animation playback be object-level only, or should a later API support synchronized timelines across multiple objects?
- What default FPS, if any, should frame-based seeking use when the caller does not provide one?
