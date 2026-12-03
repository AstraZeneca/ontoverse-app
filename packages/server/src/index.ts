/**
 * `@ontoverse/server` — schema-safe, transactional Neo4j route factories.
 *
 * Server-only (Node): no React, no MUI, no d3. Builds on `@ontoverse/core` for
 * the domain-neutral config, schema-identifier validation, and connection-type
 * resolution. Provides:
 *  - schema-safe Cypher builders (labels/relationship names validated before
 *    interpolation), and
 *  - route factories (`createItemsRoute` / `createNodeRoute` /
 *    `createConnectionRoute`) that take injectable deps (driver, schema,
 *    connections, authorize, validate, cache, transform, logger) and run all
 *    writes inside a single transaction.
 */

// Re-export the (server-safe, dependency-free) schema + connection helpers from
// core so server code imports them from `@ontoverse/server` directly.
export {
  SAFE_NEO4J_IDENTIFIER,
  isSafeNeo4jIdentifier,
  assertSafeNeo4jIdentifier,
  validateSchemaIdentifiers,
  resolveConnectionType,
  type SchemaIdentifierIssue,
  type ResolvedConnectionType,
} from "@ontoverse/core/config";

export type {
  Config,
  SchemaConfig,
  ApiConfig,
  ConnectionsConfig,
  ConnectionTypeConfig,
} from "@ontoverse/core/config";

// Schema-safe Cypher builders.
export {
  CONNECTION_SOURCE_TAG,
  RESERVED_CONNECTION_PROPERTIES,
  buildGraphDataQuery,
  buildDeleteNodeQuery,
  buildMergeConnectionQuery,
  buildDeleteConnectionQuery,
  buildDeleteFallbackConnectionQuery,
  buildReadConnectionQuery,
  buildReadFallbackConnectionQuery,
  protectedRelationshipTypes,
  type ConnectionQueryOptions,
} from "./cypher";

// Neo4j helpers (driver resolution, read/write transaction runners, coercions).
export {
  resolveDriver,
  runReadQuery,
  runWriteTransaction,
  toNumber,
  readDeletedCount,
  json,
  errorMessage,
  type DriverFactory,
} from "./neo4j";

// Injectable dependency types.
export type {
  Logger,
  CacheAdapter,
  ValidationResult,
  Validator,
  Authorizer,
  BaseRouteDeps,
  ItemsRouteDeps,
  NodeRouteDeps,
  ConnectionRouteDeps,
  ConnectionWriteContext,
  ConnectionProperties,
  ConnectionModifyContext,
} from "./deps";

// Route factories.
export { createItemsRoute } from "./routes/items";
export { createNodeRoute } from "./routes/node";
export { createConnectionRoute } from "./routes/connection";
