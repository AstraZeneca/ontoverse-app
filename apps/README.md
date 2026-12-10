# Apps

Runnable applications in the Ontoverse monorepo. Each app is a **standalone install** under `apps/`: it uses the published `@ontoverse/*` packages from npm and has its own `yarn.lock`. Apps are not root workspaces.

## Apps

| App | Package | Description |
|-----|---------|-------------|
| [ontoverse-demo-app](./ontoverse-demo-app/) | `ontoverse-demo-app` | The Ontoverse sandbox — the default app wired into the root scripts and Docker build, loading graph data from Neo4j (port 3000). |
| [starter-verse](./starter-verse/) | `starter-verse` | A **minimal** white-label example — one config, a bundled static fixture, generic chrome, no Neo4j (port 3001). |

## Commands

From the repository root:

```bash
yarn install:apps                   # install every app's dependencies (first time)
yarn dev                            # ontoverse-demo-app (default) on http://localhost:3000
yarn dev --app starter-verse        # starter-verse on http://localhost:3001
yarn build                          # builds the default app
yarn build --app starter-verse      # builds starter-verse
yarn start                          # production server for the default app
```

`yarn dev`, `build`, `start`, and `lint` accept `--app <name>` (default
`ontoverse-demo-app`). Any `apps/<name>` folder with a `package.json` is a valid target.

To run an app directly:

```bash
cd apps/ontoverse-demo-app && yarn install && yarn dev
```

## Adding a new app

1. Create `apps/<name>/` with its own `package.json`.
2. Depend on the published packages, e.g. `"@ontoverse/core": "^2.0.0"`,
   `"@ontoverse/ui": "^2.0.0"` and (if you serve a Neo4j API) `"@ontoverse/server": "^2.0.0"`.
   Do **not** add the app to the root `workspaces`, or Yarn links the local `packages/` instead of npm.
3. Run `yarn install` inside `apps/<name>/` (it creates its own `yarn.lock`).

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
