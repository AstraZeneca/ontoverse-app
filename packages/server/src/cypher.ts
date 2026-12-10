/**
 * Schema-safe Cypher builders.
 *
 * Neo4j node labels and relationship-type names cannot be passed as query
 * parameters, so they are interpolated into the query text. Every interpolated
 * identifier is first validated with {@link assertSafeNeo4jIdentifier}, so a
 * misconfigured/hostile schema can never produce injectable Cypher.
 */
import { assertSafeNeo4jIdentifier } from "@ontoverse/core/config";
import type { ConnectionsConfig, SchemaConfig } from "@ontoverse/core/config";

/** Provenance tag stamped on connections created through a route factory. */
export const CONNECTION_SOURCE_TAG = "ontoverse-ui";

/** Relationship properties owned by the package; app-supplied props may not set them. */
export const RESERVED_CONNECTION_PROPERTIES: readonly string[] = ["createdAt", "source"];

function requireRelationship(
  schema: SchemaConfig,
  key: keyof SchemaConfig,
  context: string,
): string {
  const value = schema[key];
  if (!value) {
    throw new Error(
      `schema.${String(key)} is required to build this query (${context}).`,
    );
  }
  return assertSafeNeo4jIdentifier(value, context);
}

/**
 * Query returning the full graph payload: leaf-connected items/clones plus all
 * collections, then every relationship among that node set. Ported from the
 * app's hand-written query, now schema-parameterized.
 */
export function buildGraphDataQuery(schema: SchemaConfig): string {
  const collection = assertSafeNeo4jIdentifier(schema.collectionLabel, "collection label");
  const item = assertSafeNeo4jIdentifier(schema.itemLabel, "item label");
  const clone = assertSafeNeo4jIdentifier(schema.cloneLabel, "clone label");
  const memberOf = requireRelationship(schema, "memberOfRelationship", "membership relationship");
  const parentOf = requireRelationship(schema, "parentOfRelationship", "hierarchy relationship");

  return `
/* Step 1: Define all relevant nodes (leaf-connected items + all collections) */
CALL {
  MATCH (leaf:${collection})
  WHERE NOT (leaf)-[:${parentOf}]->(:${collection})

  MATCH (p)
  WHERE (p:${item} OR p:${clone}) AND (p)-[:${memberOf}]->(leaf)

  MATCH (c:${collection})

  RETURN collect(DISTINCT p) + collect(DISTINCT c) AS allNodes
}

UNWIND allNodes AS n
RETURN n AS result

UNION

CALL {
  MATCH (leaf:${collection})
  WHERE NOT (leaf)-[:${parentOf}]->(:${collection})
  MATCH (p)
  WHERE (p:${item} OR p:${clone}) AND (p)-[:${memberOf}]->(leaf)
  MATCH (c:${collection})
  RETURN collect(DISTINCT p) + collect(DISTINCT c) AS allNodes
}
UNWIND allNodes AS n
WITH collect(n) AS nodeSet
UNWIND nodeSet AS a
UNWIND nodeSet AS b
MATCH (a)-[r]->(b)
RETURN r AS result
`;
}

/** DETACH DELETE a single item/clone node by its internal id (`$nodeId`). */
export function buildDeleteNodeQuery(schema: SchemaConfig): string {
  const item = assertSafeNeo4jIdentifier(schema.itemLabel, "item label");
  const clone = assertSafeNeo4jIdentifier(schema.cloneLabel, "clone label");
  return `
MATCH (n)
WHERE id(n) = $nodeId AND (n:${item} OR n:${clone})
DETACH DELETE n
RETURN 1 AS ok
`;
}

/** Options shared by the connection query builders. */
export interface ConnectionQueryOptions {
  /**
   * Also accept collection nodes as connection endpoints. Off by default so the
   * endpoint set stays item/clone-only unless an app opts in (apps that render
   * selectable collections wire this from `graph.clickableCollections`).
   */
  allowCollectionEndpoints?: boolean;
}

/** Endpoint label predicate, e.g. `source:Paper OR source:PaperClone`. */
function endpointLabelPredicate(
  variable: string,
  schema: SchemaConfig,
  { allowCollectionEndpoints }: ConnectionQueryOptions,
): string {
  const labels = [
    assertSafeNeo4jIdentifier(schema.itemLabel, "item label"),
    assertSafeNeo4jIdentifier(schema.cloneLabel, "clone label"),
  ];
  if (allowCollectionEndpoints) {
    labels.push(
      assertSafeNeo4jIdentifier(schema.collectionLabel, "collection label"),
    );
  }
  return labels.map((label) => `${variable}:${label}`).join(" OR ");
}

/**
 * MERGE a single directed connection of `relationshipType` from `$sourceId` to
 * `$targetId`. Both endpoints must be item/clone nodes — or, with
 * `allowCollectionEndpoints`, collection nodes too. Idempotent per ordered pair.
 *
 * The label predicate is what keeps an arbitrary `$sourceId`/`$targetId` from
 * attaching a connection to any node in the database, so it is also the switch
 * that decides whether collections are connectable at all.
 */
export function buildMergeConnectionQuery(
  schema: SchemaConfig,
  relationshipType: string,
  options: ConnectionQueryOptions = {},
): string {
  const source = endpointLabelPredicate("source", schema, options);
  const target = endpointLabelPredicate("target", schema, options);
  const rel = assertSafeNeo4jIdentifier(relationshipType, "connection relationship");
  return `
MATCH (source)
WHERE id(source) = $sourceId AND (${source})
MATCH (target)
WHERE id(target) = $targetId AND (${target})
MERGE (source)-[r:${rel}]->(target)
ON CREATE SET r += $createProps, r.createdAt = datetime(), r.source = $connectionSource,
  r += $carryProps
RETURN r AS rel
`;
}

/** DELETE a single directed connection of `relationshipType` between the pair. */
export function buildDeleteConnectionQuery(
  schema: SchemaConfig,
  relationshipType: string,
): string {
  const rel = assertSafeNeo4jIdentifier(relationshipType, "connection relationship");
  // Validate item/clone labels are configured/safe even though the delete match
  // is by internal id (keeps schema requirements consistent across builders).
  assertSafeNeo4jIdentifier(schema.itemLabel, "item label");
  assertSafeNeo4jIdentifier(schema.cloneLabel, "clone label");
  return `
MATCH (source)-[r:${rel}]->(target)
WHERE id(source) = $sourceId AND id(target) = $targetId
DELETE r
RETURN count(r) AS deleted
`;
}

/**
 * Relationship names that must not be removed when deleting a fallback
 * (catch-all) connection: structural schema edges plus every named, non-fallback
 * connection type. Leftover Neo4j types (legacy LINKED_CONNECTED_TO, etc.) are
 * deliberately left out — they are what the fallback is for.
 */
export function protectedRelationshipTypes(
  schema: SchemaConfig,
  connections: ConnectionsConfig,
): string[] {
  const named = Object.values(connections.types ?? {})
    .filter((type) => !type.fallback)
    .map((type) => type.relationshipType);
  return [
    ...new Set(
      [
        schema.memberOfRelationship,
        schema.parentOfRelationship,
        schema.cloneLinkRelationship,
        schema.similarityCrossRelationship,
        schema.similarityWithinRelationship,
        ...named,
      ].filter((name): name is string => Boolean(name)),
    ),
  ];
}

/**
 * DELETE the fallback catch-all between a pair: any relationship whose type is
 * not in `$protectedTypes`. Named connection types and structural edges stay.
 *
 * Needed because unknown Neo4j types are *displayed* as the fallback type, but
 * are not stored as that type's `relationshipType` (there is no UNSPECIFIED
 * rel for a leftover LINKED_CONNECTED_TO edge). Matching only the fallback
 * name would 404 even though the line is on screen.
 */
export function buildDeleteFallbackConnectionQuery(schema: SchemaConfig): string {
  assertSafeNeo4jIdentifier(schema.itemLabel, "item label");
  assertSafeNeo4jIdentifier(schema.cloneLabel, "clone label");
  return `
MATCH (source)-[r]->(target)
WHERE id(source) = $sourceId AND id(target) = $targetId
AND NOT type(r) IN $protectedTypes
DELETE r
RETURN count(r) AS deleted
`;
}

/**
 * Read the stored properties of the relationship(s) of `relationshipType` from
 * `$sourceId` to `$targetId` — the same match as
 * {@link buildDeleteConnectionQuery}, so a permission check sees exactly what a
 * delete would remove.
 */
export function buildReadConnectionQuery(
  schema: SchemaConfig,
  relationshipType: string,
): string {
  const rel = assertSafeNeo4jIdentifier(relationshipType, "connection relationship");
  assertSafeNeo4jIdentifier(schema.itemLabel, "item label");
  assertSafeNeo4jIdentifier(schema.cloneLabel, "clone label");
  return `
MATCH (source)-[r:${rel}]->(target)
WHERE id(source) = $sourceId AND id(target) = $targetId
RETURN properties(r) AS props
`;
}

/** Fallback counterpart of {@link buildReadConnectionQuery}; see {@link buildDeleteFallbackConnectionQuery}. */
export function buildReadFallbackConnectionQuery(schema: SchemaConfig): string {
  assertSafeNeo4jIdentifier(schema.itemLabel, "item label");
  assertSafeNeo4jIdentifier(schema.cloneLabel, "clone label");
  return `
MATCH (source)-[r]->(target)
WHERE id(source) = $sourceId AND id(target) = $targetId
AND NOT type(r) IN $protectedTypes
RETURN properties(r) AS props
`;
}
