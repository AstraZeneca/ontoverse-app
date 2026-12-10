![Ontoverse Logo](./apps/ontoverse-demo-app/public/ontoverse_logo.svg)
![License](https://img.shields.io/badge/License-Apache%202.0-blue.svg)
![Maturity level-0](https://img.shields.io/badge/Maturity%20Level-ML--0-red)
[![arXiv](https://img.shields.io/badge/arXiv-2408.03339-b31b1b.svg)](https://arxiv.org/abs/2408.03339)

![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=next.js)
![TypeScript](https://img.shields.io/badge/TypeScript-5.0-blue?logo=typescript)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react)
![Neo4j](https://img.shields.io/badge/Neo4j-4.0+-008CC1?logo=neo4j)
![D3.js](https://img.shields.io/badge/D3.js-7-F9A03C?logo=d3.js)

**Ontoverse** is a **white-label platform for exploring any connected data as an
interactive, cartographic graph.** Items and collections are laid out in a
zoomable map; users filter, select, and connect related entities. You compose
your own "verse" by importing components, passing one config object, and
supplying data.

## Monorepo layout

This is a **Yarn workspaces monorepo** for the three packages. The apps under `apps/` are
**standalone installs**: they use the published `@ontoverse/*` packages from npm and have
their own `yarn.lock`, so they only see released versions of the packages.

| Path | Package | Role |
|------|---------|------|
| [`packages/ontoverse`](./packages/ontoverse/) | **`@ontoverse/core`** | Domain-neutral engine: types, config schema, id-based shared-selection reducer, D3 `GraphRuntime`, Zustand stores, typed API clients. **No React, no MUI.** |
| [`packages/ui`](./packages/ui/) | **`@ontoverse/ui`** | All React: `OntoverseApp`, `AppShell`, `OntoverseMap`/`LeafMap`/`FolderTreeView`, `AppBar`, `RightDrawer`, `Filter`, `DetailsPanel`, modals, `ConfigPanel`. |
| [`packages/server`](./packages/server/) | **`@ontoverse/server`** | Schema-safe, transactional Neo4j route factories (`createItemsRoute`, `createNodeRoute`, `createConnectionRoute`) + Cypher builders. Server-only. |
| [`apps/ontoverse-demo-app`](./apps/ontoverse-demo-app/) | `ontoverse-demo-app` | The Ontoverse sandbox, loading graph data from Neo4j. The default app wired into the root scripts and Docker build. |
| [`apps/starter-verse`](./apps/starter-verse/) | `starter-verse` | A **minimal** white-label example: one config, a static fixture, generic chrome, no Neo4j. Proves the packages are domain-neutral. |

See also: [packages/README.md](./packages/README.md) · [apps/README.md](./apps/README.md)

## How composition works

A verse is built from three inputs — **config**, **data**, and a **shell** that
arranges generic chrome:

```
┌──────────────────────────────────────────────────────────────────┐
│  your app (Next.js)                                                │
│                                                                    │
│   config ─┐                                                        │
│   data  ──┤►  <OntoverseApp config data selection …>               │
│   sel.  ──┘        │  (context: graphData, selection, config)      │
│                    ▼                                               │
│        ┌─────────── @ontoverse/ui ────────────┐                    │
│        │  <AppShellProvider>                   │                    │
│        │    <AppBar/> <RightDrawer top=Filter  │                    │
│        │       bottom=DetailsPanel/>           │                    │
│        │    <ConnectModal/> <ConfigPanel/>     │                    │
│        │    <VisualisationStack>               │                    │
│        │       <OntoverseMap/> (D3 pack graph) │                    │
│        │       <LeafMap/>      (Leaflet map)   │                    │
│        │       <FolderTreeView/> (tree)        │                    │
│        └───────────────────────────────────────┘                    │
│                                                                    │
│   /api/items  ◄── createItemsRoute (@ontoverse/server → Neo4j)     │
└──────────────────────────────────────────────────────────────────┘
```

**Key ideas**

- **Controlled selection.** The host holds `selection` state and passes it in.
  Selection is **id-based and app-global**, so selecting an item in one graph
  highlights it in every other graph and panel — including across a D3 map and a
  Leaflet map on the same page (**multi-graph shared selection**).
- **Per-graph runtime.** Each graph view owns an independent `GraphRuntime`
  (zoom, SVG, hierarchy) so multiple graphs coexist without global-state clashes.
- **Config-driven, domain-neutral core.** DB labels, relationship names, and
  connection types live in `Config` (see `@ontoverse/core/config`). The engine
  only knows semantic `EdgeKind`s; your data adapter maps DB strings onto them.
- **Tiered customization.** Use the generic `Filter`/`DetailsPanel` as-is, pass
  `sortOptions`/`itemDefinitions` for light domain flavor, or drop in fully
  custom components — all against the same public API.
- **`?config=true` gating.** Config surfaces (the `ConfigPanel` and its toggle)
  stay hidden unless the URL contains `?config=true`.

## Quick start — run the demos

### Requirements

- Node.js 20.9+ (`.nvmrc` pins 24)
- Yarn 1.x
- (demo apps only) Neo4j 4.0+ with an Ontoverse graph loaded

```bash
git clone <repository-url>
cd ontoverse-app
yarn install                 # the packages (workspaces)
yarn install:apps            # each app's own dependencies, from npm
yarn build:packages          # only needed to work on the packages
```

**Ontoverse demo** (primary app, needs Neo4j):

```bash
cp apps/ontoverse-demo-app/.env.example apps/ontoverse-demo-app/.env.local
# edit .env.local with your Neo4j settings, then:
yarn dev                     # http://localhost:3000
```

**Starter verse** (zero infra — serves a bundled sample graph):

```bash
yarn dev --app starter-verse       # http://localhost:3001
```

Append `?config=true` to the starter verse URL to reveal its config panel.

## Working on the packages

The apps use the **published** packages from npm, not the code in `packages/`. So a
change under `packages/` does not show up in an app until you publish a new version
(see [Publishing the packages](#publishing-the-packages)) and raise the version
range in the app's `package.json`.

To try an unpublished change in an app first, pack the packages and install the
`.tgz` files in the app — see
[Testing unpublished builds](./packages/README.md#testing-unpublished-builds-in-another-project).
`yarn build:packages`, `yarn test` and `yarn type-check` still work on the packages
themselves.

## Quick start — compose your own verse

1. **Define config** with `createOntoverseConfig` — brand, Neo4j schema names,
   and one or more connection types:

   ```ts
   // lib/myConfig.ts
   import { createOntoverseConfig, ONTOVERSE_PRESETS } from "@ontoverse/core/config";

   export const myConfig = createOntoverseConfig(ONTOVERSE_PRESETS.MEDIUM, {
     brand: { primary: "MY VERSE" },
     schema: { itemLabel: "Thing", collectionLabel: "Group", /* … */ },
     connections: {
       defaultType: "link",
       types: {
         link: { relationshipType: "LINKED_TO", label: "Link", canCreate: true },
         // `description` is shown in the type pickers, `selectedColor` is the
         // colour the type's edges are drawn in, and `allowBidirectional: false`
         // keeps the link one-way (omit it to let the user choose per link).
         referral: {
           relationshipType: "REFERS_TO",
           label: "Refers to",
           description: "One-way referral from the sender to the receiver",
           allowBidirectional: false,
           selectedColor: "#dc2626",
         },
       },
     },
   });
   ```

2. **Wire the app** — pass config, data, and controlled selection into
   `OntoverseApp`, and arrange the shell (see
   [`apps/starter-verse`](./apps/starter-verse/) for the smallest complete
   example).

3. **Serve data** — either point `config.api.items` at your own endpoint or use
   `createItemsRoute` from `@ontoverse/server` for a schema-safe Neo4j route.

## Scripts (from repo root)

| Command | Description |
|---------|-------------|
| `yarn build:packages` | Build `@ontoverse/core`, `/server`, `/ui` |
| `yarn pack:packages` | Build the packages and pack them as `.tgz` files in `tarballs/` (macOS/Linux) |
| `yarn install:apps` | Install each app's dependencies (apps are not workspaces) |
| `yarn dev` | Start the default app (`ontoverse-demo-app`, port 3000) |
| `yarn dev --app <name>` | Start a specific app, e.g. `yarn dev --app starter-verse` |
| `yarn build` | Build the default app (`--app <name>` to pick another) |
| `yarn start` | Serve the default app (`--app <name>` to pick another) |
| `yarn lint` | Lint the default app (`--app <name>` to pick another) |
| `yarn type-check` | TypeScript check for core/server/ui and both apps |
| `yarn test` | Vitest for core/server/ui |
| `yarn ci` | `type-check` + `test` |

> **Choosing an app.** `yarn dev`, `build`, `start`, and `lint` accept
> `--app <name>` (default `ontoverse-demo-app`). Any folder under `apps/` with
> a `package.json` is a valid target — run without a valid `--app` to see the
> list. Each task runs inside the app's own folder (`yarn --cwd apps/<name> …`).

## Publishing the packages

`@ontoverse/core`, `@ontoverse/server` and `@ontoverse/ui` are published to npm
under Apache-2.0. You need publish rights in the `ontoverse` npm organization
and two-factor authentication on your npm account.

A published version can't be reused, so every release needs a new version.

1. Set the new `version` in each package you're releasing. If `server` or `ui`
   needs the new `core`, update their `@ontoverse/core` range too.
2. Run `yarn install`, commit and push.
3. Build and check: `yarn build:packages && yarn ci`
4. Preview the contents of each package: `npm pack --dry-run` (in its folder)
5. Log in with `npm login`, then publish the packages you're releasing, `core`
   first:

   ```bash
   (cd packages/ontoverse && npm publish --access public)
   (cd packages/server    && npm publish --access public)
   (cd packages/ui        && npm publish --access public)
   ```

6. Verify with `npm view @ontoverse/core version` (and `server`, `ui`), then tag
   the release: `git tag vX.Y.Z && git push origin vX.Y.Z`

Publishing uploads your local `dist/`, not the code on GitHub, so always build
from a clean, committed tree. Only `dist` is published (`files: ["dist"]`),
along with `package.json`, `README.md` and `LICENSE`.

Notes on the packages:

- **Peer dependencies (host provides them):**
  - `@ontoverse/core` → `d3`, `zustand`
  - `@ontoverse/ui` → `react`, `react-dom`, `@mui/material`, `@mui/icons-material`,
    `@emotion/react`, `@emotion/styled`, `d3`, `zustand`, `leaflet`,
    `react-leaflet`, `react-virtuoso`
  - `@ontoverse/server` → `neo4j-driver`
- **Subpath exports on `@ontoverse/core`** keep server/RSC code React-free:
  - `@ontoverse/core` — full client API
  - `@ontoverse/core/config` — config schema + presets (client-free)
  - `@ontoverse/core/model` — data-model types (client-free)
  - `@ontoverse/core/selection` — shared-selection reducer
- **`@ontoverse/ui` is client-side.** Its build injects a `"use client"` banner;
  consume it from client components / behind `next/dynamic`.
- **Next.js consumers** should list the packages under `transpilePackages`.

## Docker

```bash
docker build -t ontoverse:latest .
docker run -p 80:8080 \
  -e DB_SCHEME=neo4j -e DB_HOST=your-host -e DB_PORT=7687 \
  -e DB_USERNAME=neo4j -e DB_PASSWORD=your-password \
  -e DB_DATABASE=neo4j ontoverse:latest
```

See [DOCKER_TEST.md](./DOCKER_TEST.md) for details.

## Documentation

- [packages/ontoverse/README.md](./packages/ontoverse/README.md) — `@ontoverse/core` API
- [packages/ui/README.md](./packages/ui/README.md) — `@ontoverse/ui` components
- [packages/server/README.md](./packages/server/README.md) — `@ontoverse/server` route factories
- [apps/ontoverse-demo-app/README.md](./apps/ontoverse-demo-app/README.md) — primary demo setup and API routes
- [apps/starter-verse/README.md](./apps/starter-verse/README.md) — minimal composition walkthrough

## License

Apache License 2.0 — see [LICENSE](./LICENSE).

## Contributing

See [CONTRIBUTING.md](./CONTRIBUTING.md).

## Authors

See [AUTHORS.md](./AUTHORS.md).

## Citation

**The Ontoverse: Democratising Access to Knowledge Graph-based Data Through a Cartographic Interface**

Johannes Zimmermann, Dariusz Wiktorek, Thomas Meusburger, Miquel Monge-Dalmau, Antonio Fabregat, Alexander Jarasch, Günter Schmidt, Jorge S. Reis-Filho, T. Ian Simpson

*arXiv preprint arXiv:2408.03339* (2024)

[[arXiv]](https://arxiv.org/abs/2408.03339) [[PDF]](https://arxiv.org/pdf/2408.03339)
