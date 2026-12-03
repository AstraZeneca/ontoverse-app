/**
 * Schema + connection-type helpers (domain-neutral, dependency-free).
 *
 * These live in core so both the client (`@ontoverse/core`) and the future
 * `@ontoverse/server` route factories share ONE definition of:
 *  - what counts as a safe Neo4j identifier (labels / relationship-type names
 *    are interpolated into Cypher strings and therefore MUST be validated to
 *    prevent injection), and
 *  - how a connection type is resolved from config (by explicit id, then the
 *    configured default, then the sole type).
 */
import type {
  ConnectionsConfig,
  ConnectionTypeConfig,
  SchemaConfig,
} from "./config";

/**
 * Neo4j identifiers that are safe to interpolate into a Cypher query without
 * escaping: a letter/underscore followed by letters, digits, or underscores.
 * Node labels and relationship-type names supplied via config are checked
 * against this before being spliced into query text.
 */
export const SAFE_NEO4J_IDENTIFIER = /^[A-Za-z_]\w*$/;

/** True when `name` is a string safe to interpolate as a Neo4j label/rel-type. */
export function isSafeNeo4jIdentifier(name: unknown): name is string {
  return typeof name === "string" && SAFE_NEO4J_IDENTIFIER.test(name);
}

/**
 * Assert `name` is a safe Neo4j identifier, returning it narrowed to `string`.
 * Throws a descriptive error (naming `context`) otherwise. Use at the boundary
 * where config-supplied labels/relationship names enter Cypher construction.
 */
export function assertSafeNeo4jIdentifier(
  name: unknown,
  context = "identifier",
): string {
  if (!isSafeNeo4jIdentifier(name)) {
    throw new Error(
      `Unsafe Neo4j ${context}: ${JSON.stringify(name)} — must match ${SAFE_NEO4J_IDENTIFIER}.`,
    );
  }
  return name;
}

/** A single invalid identifier found while validating a schema/connections config. */
export interface SchemaIdentifierIssue {
  /** Dotted path of the offending field (e.g. "schema.itemLabel"). */
  context: string;
  /** The offending value. */
  value: unknown;
}

/**
 * Validate every label + relationship-type name in a {@link SchemaConfig} and
 * {@link ConnectionsConfig}. Only defined fields are checked (relationship names
 * are optional in core). Returns all issues; empty array means valid.
 */
export function validateSchemaIdentifiers(
  schema: SchemaConfig | undefined,
  connections?: ConnectionsConfig,
): SchemaIdentifierIssue[] {
  const issues: SchemaIdentifierIssue[] = [];
  const check = (context: string, value: unknown) => {
    if (value === undefined) return;
    if (!isSafeNeo4jIdentifier(value)) issues.push({ context, value });
  };

  if (schema) {
    check("schema.itemLabel", schema.itemLabel);
    check("schema.collectionLabel", schema.collectionLabel);
    check("schema.cloneLabel", schema.cloneLabel);
    check("schema.memberOfRelationship", schema.memberOfRelationship);
    check("schema.parentOfRelationship", schema.parentOfRelationship);
    check("schema.cloneLinkRelationship", schema.cloneLinkRelationship);
    check("schema.similarityCrossRelationship", schema.similarityCrossRelationship);
    check("schema.similarityWithinRelationship", schema.similarityWithinRelationship);
  }

  for (const [id, type] of Object.entries(connections?.types ?? {})) {
    check(`connections.types.${id}.relationshipType`, type.relationshipType);
  }
  for (const [index, id] of (connections?.customEdges ?? []).entries()) {
    check(`connections.customEdges.${index}`, id);
  }

  return issues;
}

/** A connection type together with the id it is keyed under in config. */
export interface ResolvedConnectionType {
  id: string;
  type: ConnectionTypeConfig;
}

/**
 * Resolve which connection type to use from a {@link ConnectionsConfig}.
 *
 * Resolution order:
 *  1. explicit `id` (if it names a configured type),
 *  2. the configured `defaultType`,
 *  3. the sole type when exactly one is configured.
 *
 * Returns `undefined` when no type can be chosen unambiguously (no types at all,
 * or multiple types with neither an explicit id nor a default) — the caller
 * (e.g. a multi-type ConnectModal) must then let the user pick.
 */
export function resolveConnectionType(
  connections: ConnectionsConfig | undefined,
  id?: string,
): ResolvedConnectionType | undefined {
  const types = connections?.types ?? {};
  const keys = Object.keys(types);
  if (keys.length === 0) return undefined;

  if (id && types[id]) return { id, type: types[id] };

  const defaultId = connections?.defaultType;
  if (defaultId && types[defaultId]) {
    return { id: defaultId, type: types[defaultId] };
  }

  if (keys.length === 1) return { id: keys[0], type: types[keys[0]] };

  return undefined;
}

/** The type marked `fallback`, if the config has one. */
export function fallbackConnectionType(
  connections: ConnectionsConfig | undefined,
): ResolvedConnectionType | undefined {
  const found = Object.entries(connections?.types ?? {}).find(
    ([, type]) => type.fallback,
  );
  return found ? { id: found[0], type: found[1] } : undefined;
}

/** Resolve a configured type by its concrete Neo4j relationship name. */
export function connectionTypeIdFromRelationship(
  connections: ConnectionsConfig | undefined,
  relationshipType: string,
): string | undefined {
  const match = Object.entries(connections?.types ?? {}).find(
    ([, type]) => type.relationshipType === relationshipType,
  )?.[0];
  return match ?? fallbackConnectionType(connections)?.id;
}

/** All configured connection types, optionally restricted to creatable ones. */
export function listConnectionTypes(
  connections: ConnectionsConfig | undefined,
  options: { creatableOnly?: boolean } = {},
): ResolvedConnectionType[] {
  return Object.entries(connections?.types ?? {})
    .filter(([, type]) => !options.creatableOnly || type.canCreate !== false)
    .map(([id, type]) => ({ id, type }));
}
