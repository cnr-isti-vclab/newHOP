# ADR 0028: Co-located LAS/LAZ Worker

- Status: accepted
- Date: 2026-12-21

## Context

The loaders.gl LAS/LAZ loader defaults to downloading its worker from a CDN,
which prevents a self-contained authoring package and offline deployment.

## Decision

Place the installed loaders.gl `las-worker.js` beside each built newHOP
library and configure the loader to use that local worker. Built libraries
derive its URL from their script or module URL, as for the Nexus worker.
Source-based Vite development serves it at `/loaders.gl/las-worker.js`.

## Consequences

- Deployments using LAS/LAZ point clouds must keep `las-worker.js` beside the
  loaded library.
- The worker ships with the authoring package and does not require a CDN.
- Applications that inline the library have no separate library URL from which
  to derive the worker location.
