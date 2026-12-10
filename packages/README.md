# Packages

Publishable libraries. The apps under `apps/` use the versions published to npm.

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

The apps use the packages published to npm, not these local builds, so a change here
only reaches an app after a new version is published and the app's dependency is updated.
See the [root README](../README.md#publishing-the-packages) for publishing notes
(peer deps, subpath exports, `"use client"`).

## Testing unpublished builds in another project

To try the packages in a separate project — or in one of the apps under `apps/`,
which otherwise use the npm versions — before they are published, install them from
`.tgz` files.

1. In this repo, run `yarn install` and then `yarn pack:packages`. The files are
   written to `tarballs/`.
2. Copy them into a `vendor/` folder at the root of the other project.
3. Point your dependencies at the files, and add a `resolutions` entry for
   `core`:

   ```json
   "dependencies": {
     "@ontoverse/core": "file:./vendor/ontoverse-core-0.1.0.tgz",
     "@ontoverse/server": "file:./vendor/ontoverse-server-0.1.0.tgz",
     "@ontoverse/ui": "file:./vendor/ontoverse-ui-0.1.0.tgz"
   },
   "resolutions": {
     "@ontoverse/core": "file:./vendor/ontoverse-core-0.1.0.tgz"
   }
   ```

4. Run `yarn install`.

`resolutions` is a Yarn feature that overrides where a dependency of a
dependency comes from. It is needed because `@ontoverse/ui` and
`@ontoverse/server` depend on `@ontoverse/core`, which Yarn would otherwise look
for on npm. List only the packages you use, but always include `core`.

If your project uses workspaces, paths in an app's `package.json` are relative
to that app (for example `file:../../vendor/…`). Paths in the root
`resolutions` stay relative to the root.

- Your project must also install the peer dependencies of the packages it uses.
- If it is a workspace with its own packages under these names, remove them from
  `workspaces`, or you may not be testing the packed builds.
- After changing a package, raise its `version`, pack again and update the paths.
  Reusing a file name can leave Yarn with a cached copy or a checksum error.
- Docker builds must copy `vendor/` before running `yarn install`.

Once the packages are on npm, remove `resolutions` and `vendor/`, and use normal
version ranges.

## Adding a new package

1. Create `packages/<name>/` with `package.json` (`name`, `version`, `license`, `main`/`module`/`types`, `files`), a `README.md` and a `LICENSE`.
2. Ensure the folder is matched by `"packages/*"` in the root workspaces config.
3. Run `yarn install` from the repo root.

## License

Apache License 2.0 — see [LICENSE](../LICENSE).
