/**
 * Client-free config entry point (`@ontoverse/core/config`).
 *
 * Re-exports the config schema/helpers and presets WITHOUT pulling in the main
 * barrel's React ("use client") components. Import from here in code that runs
 * on the server (API routes, data adapters) so bundlers don't drag client
 * components into a Server Component graph.
 */
export {
  createOntoverseConfig,
  normalizeConnectionsConfig,
  resolveDirectionality,
  DEFAULT_APP_CONFIG,
  type Config,
  type DeepPartial,
  type ConnectionTypeConfig,
  type ConnectionDirectionality,
  type ConnectionsConfig,
  type SchemaConfig,
  type ApiConfig,
  type FeatureFlags,
  type PermissionsConfig,
  type MessagesConfig,
  type GraphInstanceConfig,
} from "./config";

export {
  ONTOVERSE_CONFIG_MINI,
  ONTOVERSE_CONFIG_SMALL,
  ONTOVERSE_CONFIG_MEDIUM,
  ONTOVERSE_CONFIG_LARGE,
  ONTOVERSE_PRESETS,
  type OntoversePresetName,
} from "./presets";

// Schema-identifier validation + connection-type resolution. Dependency-free
// and server-safe: the future @ontoverse/server route factories import these
// from here to validate config-supplied labels/relationship names and to pick
// the connection type for a request.
export {
  SAFE_NEO4J_IDENTIFIER,
  isSafeNeo4jIdentifier,
  assertSafeNeo4jIdentifier,
  validateSchemaIdentifiers,
  resolveConnectionType,
  connectionTypeIdFromRelationship,
  fallbackConnectionType,
  listConnectionTypes,
  type SchemaIdentifierIssue,
  type ResolvedConnectionType,
} from "./schema";
