# Apps

Runnable applications in the Ontoverse monorepo. Each app lives in its own Yarn workspace under `apps/`.

## Workspaces

| App | Package | Description |
|-----|---------|-------------|
| [ontoverse-demo-app](./ontoverse-demo-app/) | `ontoverse-demo-app` | The **original Ontoverse sandbox from `main`** — the default app wired into the root scripts and Docker build, loading graph data from Neo4j (port 3000). |
| [starter-verse](./starter-verse/) | `starter-verse` | A **minimal** white-label example — one config, a bundled static fixture, generic chrome, no Neo4j (port 3001). |

## Commands

From the repository root:

```bash
yarn dev                            # ontoverse-demo-app (default) on http://localhost:3000
yarn workspace starter-verse dev    # starter-verse on http://localhost:3001
yarn build                          # builds packages, then the default app
yarn build --app starter-verse      # builds packages, then starter-verse
yarn start                          # production server for the default app
```

`yarn dev`, `build`, `start`, and `lint` accept `--app <name>` (default
`ontoverse-demo-app`). Any `apps/<name>` workspace is a valid target.

To run a single workspace directly:

```bash
yarn workspace ontoverse-demo-app dev
yarn workspace starter-verse dev
```

## Adding a new app

1. Create `apps/<name>/` with its own `package.json`.
2. Add `"apps/*"` to root `package.json` workspaces (already configured).
3. Depend on the packages via `"@ontoverse/core": "*"`, `"@ontoverse/ui": "*"`,
   and (if you serve a Neo4j API) `"@ontoverse/server": "*"`.
4. Run `yarn install` from the repo root.

`starter-verse` is the smallest end-to-end reference for a new verse — copy it
and swap `lib/starterConfig.ts` + the data source.

## Data-route strategies

- `starter-verse` serves a read-only bundled JSON fixture.
- Neo4j-backed verses can use the schema-parameterized route factory from
  `@ontoverse/server`.
- `ontoverse-demo-app` preserves the original main-branch `/api/items`
  implementation and its `Paper`/`PaperClone` Neo4j query. Do not replace it
  with an `Item`/`Clone` query when applying shared app templates.

## License

Apache License 2.0 — see [LICENSE](../LICENSE).
