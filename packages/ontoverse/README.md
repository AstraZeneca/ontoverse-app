# @ontoverse/core

The **domain-neutral engine** behind Ontoverse: data-model types, the config
schema, the id-based shared-selection reducer, the D3 `GraphRuntime`, Zustand
stores, and typed API clients. **It contains no React and no MUI** — React
components live in [`@ontoverse/ui`](../ui/), which depends on this package.
Built with [tsup](https://tsup.egoist.dev/) and consumed by Next.js apps via
`transpilePackages`.

## Install

```bash
yarn add @ontoverse/core
```

Apps in this repo install it from npm like any other project. Inside `packages/`
it is a Yarn workspace, built with `yarn install` from the repository root.

## Build

```bash
yarn workspace @ontoverse/core build
```

Output is written to `dist/`. Apps import the built package, not TypeScript
source directly.

## Public API (highlights)

### Config

- `createOntoverseConfig(preset, overrides)`, `ONTOVERSE_PRESETS`,
  `resolveConnectionType` — build/merge a resolved `Config` (brand, graph,
  zoom, Neo4j `schema`, `connections`, `api`). Also available React-free from
  `@ontoverse/core/config`.

### Data model & selection

- `GraphData`, `GraphNodeType`, `NodeKind`, `EdgeKind`, `TreeNode` — the
  domain-neutral graph shape (also from `@ontoverse/core/model`).
- `selectionReducer`, `createInitialOntoverseSelection`, `connectionKey`,
  `SharedSelection` — id-based, app-global selection (also from
  `@ontoverse/core/selection`).

### Engine, stores & clients

- `GraphRuntime` plumbing (`runInGraphRuntime`, `getActiveRuntime`, …) powering
  multiple independent graphs on one page.
- `useRichDataStore`, `useConnectionFilterStore`, `useSelectStore`, zoom stores.
- `createItemsClient`, `createConnectionClient`, `onConnectionEvent` — typed
  data/mutation clients emitting `ontoverse:connection-*` events.
- Geo-map data helpers (`collectTopicItemsFromGraph`, `buildGeoMarkerIndex`,
  `resolveGeoMarker`, `collectGeoMapConnections`, `GeoMapMarker`) — framework-
  free; projecting items to lat/lng is app-specific.
- `replaceNodeIdWithSolidData`, `appendConnectionAndZoom`.

## Subpath exports

| Import path | Contents |
|-------------|----------|
| `@ontoverse/core` | Full engine API |
| `@ontoverse/core/config` | Config schema + presets (client-free) |
| `@ontoverse/core/model` | Data-model types (client-free) |
| `@ontoverse/core/selection` | Shared-selection reducer and helpers |

The `config`/`model`/`selection` subpaths are free of any browser-only code so
they can be imported from server code / RSC boundaries.

## Peer dependencies

`d3`, `zustand`. (React/MUI/Leaflet are peers of `@ontoverse/ui`, not core.)

## Source layout

```
src/
  model/             GraphData model, stores, id→data resolution
  lib/               Config schema, presets, schema validation, utils
  selection/         Shared-selection reducer and utilities
  graph/             D3 hierarchy graph, GraphRuntime, connection edges, zoom
  connections/       Typed items/connection API clients + events
  maps/              Framework-free geo-map data helpers (no map component)
  items/             Concrete app props/store instantiation
```

## Composing UI

React components (`OntoverseApp`, `VisualisationStack`, `OntoverseMap`,
`LeafMap`, `FolderTreeView`, panels, modals) are exported from
[`@ontoverse/ui`](../ui/). `LeafMap` is a generic geo map: the host passes a
`resolveMarkers` function (and optional `center`/`zoom`) so lat/lng projection
stays app-specific.

## License

Apache License 2.0 — see [LICENSE](./LICENSE).
