# @ontoverse/server

Schema-safe, transactional Neo4j route factories for Ontoverse apps.
**Server-only**: no React, no MUI, no d3. Depends on
[`@ontoverse/core`](../ontoverse/) for config types and schema validation.

## Peer dependencies

`neo4j-driver`.

## Route factories

Handlers take a Web `Request` and return a Web `Response`, so they work in
Next.js App Router route files or any Web-standard server.

| Factory | Handlers | Purpose |
|---------|----------|---------|
| `createItemsRoute` | `GET` | Load graph data and pass the records to your `transform` |
| `createNodeRoute` | `DELETE` | Delete one item or clone node (`?id=`) |
| `createConnectionRoute` | `POST`, `PUT`, `DELETE` | Create, update and delete connections in one transaction |

## Usage

```ts
// app/api/items/route.ts
import { createItemsRoute } from "@ontoverse/server";
import { myConfig } from "@/lib/myConfig";
import { getDriver } from "@/lib/neo4j"; // your neo4j-driver instance
import { toGraphPayload } from "@/lib/toGraphPayload"; // your record adapter

export const { GET } = createItemsRoute({
  driverFactory: getDriver,
  schema: myConfig.schema!,
  transform: toGraphPayload,
});
```

## Dependencies you can inject

| Option | Used by | Purpose |
|--------|---------|---------|
| `driverFactory`, `schema` | all (required) | Neo4j driver and label/relationship names |
| `authorize` | all | Gate each action; returning `false` gives 403 |
| `logger` | all | Structured logging (no-op by default) |
| `transform` | items (required) | Adapt records to the response payload |
| `query` | items | Replace the built graph-data query |
| `cache` | all | Read cache, invalidated after writes |
| `connections` | connection (required) | Available connection types |
| `validate` | connection | Request body validation hook |
| `allowCollectionEndpoints` | connection | Allow collections as endpoints (default `false`) |
| `connectionProperties` | connection | Extra properties set when a connection is created |
| `canModifyConnection` | connection | Per-connection permission check for edit and delete |

Routes are open unless you pass `authorize`; authentication is the host app's
responsibility.

## Security

Labels and relationship names are validated before they are placed into Cypher.
The package also exports the Cypher builders and Neo4j transaction helpers.

## License

Apache License 2.0 — see [LICENSE](./LICENSE).
