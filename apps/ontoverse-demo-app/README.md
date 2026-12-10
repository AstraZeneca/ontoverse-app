# ontoverse-demo-app

The Ontoverse sandbox. It loads graph data from Neo4j and keeps the original
`Paper`/`PaperClone` `/api/items` query.

It uses the published `@ontoverse/core` and `@ontoverse/ui` npm packages instead of
its own copy of the engine and UI. It is installed on its own (it is not a root
workspace), so run `yarn install` inside this folder; it has its own `yarn.lock`.

## Prerequisites

- Node.js 20.9+
- Yarn 1.x
- Neo4j 4.0+ with an Ontoverse knowledge graph loaded

Database dump: [`demoKG/ontoversesandbox.dump`](./demoKG/ontoversesandbox.dump).

## Setup

```bash
cd apps/ontoverse-demo-app
yarn install
cp .env.example .env.local
```

Edit `.env.local` with Neo4j credentials, then:

```bash
yarn dev
```

Open [http://localhost:3000](http://localhost:3000).

## Production

```bash
yarn build
yarn start
```

The root `Dockerfile` builds this app by default.

## Environment variables

| Variable | Description |
| --- | --- |
| `DB_SCHEME` | `neo4j`, `neo4j+s`, or `neo4j+ssc` |
| `DB_HOST` | Neo4j host |
| `DB_PORT` | Bolt port (default `7687`) |
| `DB_USERNAME` | Neo4j username |
| `DB_PASSWORD` | Neo4j password |
| `DB_DATABASE` | Database name |
| `CONFIG_ID` | Sandbox preset: `SMALL` or `MEDIUM` |

## License

Apache License 2.0 — see [LICENSE](../../LICENSE).
