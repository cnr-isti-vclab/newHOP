# newHOP Agent Instructions

## Project Documentation

- Treat `docs/development/architecture.md` as the current high-level design document. Keep it updated whenever runtime ownership, public APIs, scene blocks, navigation behavior, loading behavior, or bundle structure changes.
- Keep the author-facing documentation in `docs/authoring/` and the examples in `examples/` aligned with user-visible behavior and public APIs.
- Update `docs/development/roadmap.md` when priorities, completed work, or open questions change.
- Record durable architectural decisions in a new numbered file under `docs/development/decisions/` rather than leaving them only in chat or code comments.
- Keep documentation changes in the same change as the implementation they describe.
- `examples/` and `docs/authoring/` are published in the authoring package. Keep them free of developer-only material, and see `docs/development/release.md` for the release process. Run `npm run build:distribution` only to debug the distribution procedure or generate a package.

## Pre-1.0 Policy

- Before the official 1.0 release, current requirements and architecture take priority over old 3DHOP compatibility expectations and provisional prior decisions.
- Earlier decisions may be revised or superseded when implementation experience or current requirements justify it.
- Intentional breaking changes must update the public API, documentation, examples, architectural decision records, and validation in the same change.

## Defaults and Configuration

- Each feature that has configurable parameters should preferably declare a concise, human-readable defaults structure in the code owned by that feature.
- The feature's defaults structures should preferably appear clearly near the beginning of its owning file rather than scattering fallback literals across constructors, initialization paths, and runtime update methods.
- When a feature exposes author-facing options, its public defaults structure should mirror the option declaration shape and contain only parameters authors can set at declaration time or runtime. It should not include fixed implementation constants.
- Fixed implementation defaults should preferably live in a separate private structure or grouped constants in the same owning module. Use the public defaults structure for author-facing initialization and runtime normalization where practical, while preserving explicit caller values.
- Update the relevant API documentation and architectural notes when defaults or their ownership change.

## Audience Levels

- Treat newHOP as middleware used to build third-party interactive 3D visualization applications.
- Use these terms consistently: **developer** builds and distributes the newHOP library; **author** uses the distributed library to build a visualization webpage; **user** accesses and interacts with that webpage.
- When describing a requirement, API, default, validation step, or visible behavior, identify the audience level it serves when the distinction matters.
- Keep author-facing APIs and documentation focused on building applications, and keep user-facing behavior focused on the finished visualization rather than library internals.

## Validation

- Run `npm run typecheck` after TypeScript changes.
- Run `npm run build` when changes affect build output, public APIs, loaders, examples, or documentation references to generated bundles.