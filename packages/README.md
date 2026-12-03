# Packages

Shared, publishable libraries used by apps in this monorepo.

## Workspaces

| Package | NPM name | Description |
|---------|----------|-------------|
| [ontoverse](./ontoverse/) | `@ontoverse/core` | Domain-neutral engine — types, config schema, id-based shared-selection reducer, D3 `GraphRuntime`, stores, API clients. No React. |
| [ui](./ui/) | `@ontoverse/ui` | All React components — `OntoverseApp`, `AppShell`, graph/map/tree views, `AppBar`, `RightDrawer`, `Filter`, `DetailsPanel`, modals, `ConfigPanel`. |
| [server](./server/) | `@ontoverse/server` | Schema-safe, transactional Neo4j route factories + Cypher builders (server-only). |

`@ontoverse/ui` and `@ontoverse/server` both depend on `@ontoverse/core`.

## Build

Library packages must be built (in dependency order) before apps that consume
their `dist/` output:

```bash
yarn build:packages   # core → server → ui
```

The root `yarn build` script runs this automatically before building `ontoverse-demo-app`.
See the [root README](../README.md#publishing-the-packages) for publishing notes
(peer deps, subpath exports, `"use client"`).

## Adding a new package

1. Create `packages/<name>/` with `package.json` (`name`, `version`, `license`, `main`/`module`/`types`, `files`), a `README.md` and a `LICENSE`.
2. Ensure the folder is matched by `"packages/*"` in the root workspaces config.
3. Run `yarn install` from the repo root.

## License

Apache License 2.0 — see [LICENSE](../LICENSE).
