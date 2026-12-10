# starter-verse

A minimal, runnable example of composing an Ontoverse "verse" from the
published packages. It shows how little app code you need: one config object,
a data source, and a thin shell that arranges generic chrome from
`@ontoverse/ui`.

## Run it

This app is a **standalone install**: it uses the published `@ontoverse/core` and
`@ontoverse/ui` packages from npm and has its own `yarn.lock` (it is not a root
workspace, so changes under `packages/` do not reach it until they are published).

```bash
cd apps/starter-verse
yarn install
yarn dev                     # http://localhost:3001
```

Or from the monorepo root: `yarn install:apps` once, then `yarn dev --app starter-verse`.

Add `?config=true` to the URL to reveal the config panel (hidden by default).

## What the starter provides

- **`lib/starterConfig.ts`** — the only domain config: a preset plus brand,
  schema names, searchable leaf properties, and a generic connection type.
  Connection display/filtering is enabled; create/delete is off (read-only fixture).
- **`app/api/items/route.ts`** — serves a bundled static sample graph
  (`lib/fixture/graphData.json`) so the example runs with zero infrastructure.
  A real verse swaps this for `createItemsRoute` from `@ontoverse/server`.
- **`components/StarterShell.tsx`** — arranges `AppBar`, `AppMainContainer`,
  `RightDrawer` (generic `Filter` + `DetailsPanel`), `ConnectModal`, and
  `ConfigPanel` from `@ontoverse/ui`. No domain adapters — everything uses the
  generic defaults.
- **`components/StarterComposer.tsx`** — a `VisualisationStack` with the
  `OntoverseMap` graph and a `FolderTreeView`, sharing one global selection.
- **`app/page.tsx`** — wires `OntoverseApp` (config + data + selection) around
  the shell.

## Make it yours

1. Edit `starterConfig` (brand, schema, connection types).
2. Point `api.items` at your own backend, or replace the fixture route.
3. Add domain flavor incrementally: pass `sortOptions` to `<Filter>`,
   `itemDefinitions` to `<DetailsPanel>`, extra views to the stack.

## License

Apache License 2.0 — see [LICENSE](../../LICENSE).
