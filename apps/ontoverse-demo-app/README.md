# ontoverse-demo-app

The original Ontoverse sandbox from `main`, hosted as the default Next.js app
in this monorepo. It loads graph data from Neo4j and keeps the original
`Paper`/`PaperClone` `/api/items` query.

A package-based composition example lives in
[`../starter-verse`](../starter-verse/).

## Prerequisites

- Node.js 20.9+
- Yarn 1.x
- Neo4j 4.0+ with an Ontoverse knowledge graph loaded

Database dump: [`demoKG/ontoversesandbox.dump`](./demoKG/ontoversesandbox.dump).

## Setup

```bash
yarn install
cp apps/ontoverse-demo-app/.env.example apps/ontoverse-demo-app/.env.local
```

Edit `.env.local` with Neo4j credentials, then:

```bash
yarn dev
# or: yarn workspace ontoverse-demo-app dev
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
