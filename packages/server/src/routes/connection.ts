import { resolveConnectionType } from "@ontoverse/core/config";
import type { ResolvedConnectionType } from "@ontoverse/core/config";
import type { ManagedTransaction } from "neo4j-driver";
import {
  CONNECTION_SOURCE_TAG,
  RESERVED_CONNECTION_PROPERTIES,
  buildDeleteConnectionQuery,
  buildDeleteFallbackConnectionQuery,
  buildMergeConnectionQuery,
  buildReadConnectionQuery,
  buildReadFallbackConnectionQuery,
  protectedRelationshipTypes,
} from "../cypher";
import type {
  ConnectionModifyContext,
  ConnectionProperties,
  ConnectionRouteDeps,
  ConnectionWriteContext,
} from "../deps";
import {
  errorMessage,
  json,
  readDeletedCount,
  resolveDriver,
  runWriteTransaction,
} from "../neo4j";

async function readJsonBody(request: Request): Promise<Record<string, unknown>> {
  try {
    const body = await request.json();
    return body && typeof body === "object" ? (body as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

function num(value: unknown): number {
  return Number(value);
}

/** Raised when a MERGE matched no node pair, i.e. an id was not a legal endpoint. */
class ConnectionEndpointError extends Error {}

/** Raised when the app's `connectionProperties` hook returns an unstorable map. */
class ConnectionPropertiesError extends Error {}

/** Raised when `canModifyConnection` refuses a change; rolls the tx back. */
class ConnectionForbiddenError extends Error {}

type ModifyCheck = Omit<ConnectionModifyContext, "sourceId" | "targetId" | "properties">;

/**
 * Read the stored properties of every relationship the change would remove
 * between `sourceId` -> `targetId`, check each with `canModifyConnection`
 * (when set), and return them. Runs inside the caller's write transaction.
 */
async function readAndCheck(
  tx: ManagedTransaction,
  deps: ConnectionRouteDeps,
  readQuery: string,
  extraParams: Record<string, unknown>,
  check: ModifyCheck,
  sourceId: number,
  targetId: number,
): Promise<Record<string, unknown>[]> {
  const result = await tx.run(readQuery, { sourceId, targetId, ...extraParams });
  const all = result.records.map(
    (record) => (record.get("props") as Record<string, unknown> | null) ?? {},
  );
  if (deps.canModifyConnection) {
    for (const properties of all) {
      const allowed = await deps.canModifyConnection({
        ...check,
        sourceId,
        targetId,
        properties,
      });
      if (!allowed) {
        throw new ConnectionForbiddenError(
          "You do not have permission to change this connection.",
        );
      }
    }
  }
  return all;
}

function isNeo4jPrimitive(value: unknown): boolean {
  return (
    typeof value === "string" ||
    typeof value === "boolean" ||
    (typeof value === "number" && Number.isFinite(value)) ||
    typeof value === "bigint"
  );
}

/**
 * Check app-supplied props before they reach Cypher: no package-owned keys,
 * only primitive or homogeneous primitive-array values. null/undefined entries
 * are dropped. Fails with a clear message instead of an opaque driver error.
 */
export function sanitizeConnectionProperties(
  props: ConnectionProperties | undefined,
): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  if (!props) return out;
  if (typeof props !== "object" || Array.isArray(props)) {
    throw new ConnectionPropertiesError("connectionProperties must return a plain object.");
  }
  for (const [key, value] of Object.entries(props)) {
    if (RESERVED_CONNECTION_PROPERTIES.includes(key)) {
      throw new ConnectionPropertiesError(`Connection property '${key}' is reserved.`);
    }
    if (value === null || value === undefined) continue;
    if (Array.isArray(value)) {
      const kinds = new Set(value.map((v) => typeof v));
      if (!value.every(isNeo4jPrimitive) || kinds.size > 1) {
        throw new ConnectionPropertiesError(
          `Connection property '${key}' must be an array of one primitive type.`,
        );
      }
    } else if (!isNeo4jPrimitive(value)) {
      throw new ConnectionPropertiesError(
        `Connection property '${key}' must be a string, number, boolean or array of those.`,
      );
    }
    out[key] = value;
  }
  return out;
}

/**
 * Run the MERGE and fail loudly when it matched nothing.
 *
 * The endpoint label predicate silently yields zero rows for an id that is not
 * a connectable node (a collection where collections are not allowed, a node
 * outside the dataset, a stale id). Without this check the transaction commits
 * and the caller is told the connection was created, only for it to be missing
 * after the next reload. Throwing also rolls back the sibling direction of a
 * bidirectional write.
 */
async function mergeConnection(
  tx: ManagedTransaction,
  query: string,
  sourceId: number,
  targetId: number,
  createProps: Record<string, unknown>,
  carryProps: Record<string, unknown> = {},
): Promise<void> {
  const result = await tx.run(query, {
    sourceId,
    targetId,
    connectionSource: CONNECTION_SOURCE_TAG,
    createProps,
    carryProps,
  });
  if (result.records.length === 0) {
    throw new ConnectionEndpointError(
      `No connectable node found for sourceId ${sourceId} and targetId ${targetId}.`,
    );
  }
}

/**
 * Build a generic, multi-connection-type-aware connection route. Returns
 * `{ POST, PUT, DELETE }`.
 *
 * All writes run in a single write transaction so bidirectional create/update/
 * delete are atomic (both directions commit or roll back together). The
 * connection type is resolved from config via {@link resolveConnectionType}
 * (request `connectionType` -> configured default -> sole type); an unknown or
 * ambiguous type is rejected with 400. PUT accepts optional `oldConnectionType`
 * so an edit can change type (delete the old relationship, merge the new one).
 */
export function createConnectionRoute(deps: ConnectionRouteDeps) {
  const resolve = (type?: unknown): ResolvedConnectionType | undefined =>
    resolveConnectionType(
      deps.connections,
      typeof type === "string" ? type : undefined,
    );

  /** Resolve + validate app props once per request, before opening the tx. */
  const createPropsFor = async (
    ctx: ConnectionWriteContext,
  ): Promise<Record<string, unknown>> =>
    sanitizeConnectionProperties(await deps.connectionProperties?.(ctx));

  return {
    async POST(request: Request): Promise<Response> {
      try {
        if (deps.authorize && !(await deps.authorize(request, "create-connection"))) {
          return json({ error: "Unauthorized" }, 403);
        }

        const body = await readJsonBody(request);
        const sourceId = num(body.sourceId);
        const targetId = num(body.targetId);
        const bidirectional = Boolean(body.bidirectional);

        if (!Number.isFinite(sourceId) || !Number.isFinite(targetId)) {
          return json(
            { error: "sourceId and targetId must be numbers (graph node ids)." },
            400,
          );
        }
        if (sourceId === targetId) {
          return json({ error: "Source and target must be different nodes." }, 400);
        }

        const resolved = resolve(body.connectionType);
        if (!resolved) {
          return json({ error: "Unknown or ambiguous connectionType." }, 400);
        }
        if (resolved.type.canCreate === false) {
          return json({ error: `Connection type '${resolved.id}' is not creatable.` }, 403);
        }
        if (deps.validate) {
          const result = deps.validate(body, "connection");
          if (!result.valid) {
            return json({ error: "Invalid connection body.", details: result.errors }, 400);
          }
        }

        const query = buildMergeConnectionQuery(
          deps.schema,
          resolved.type.relationshipType,
          { allowCollectionEndpoints: deps.allowCollectionEndpoints },
        );
        const createProps = await createPropsFor({
          request,
          operation: "create-connection",
          connectionType: resolved.id,
          sourceId,
          targetId,
        });
        const driver = await resolveDriver(deps.driverFactory);
        await runWriteTransaction(driver, async (tx) => {
          await mergeConnection(tx, query, sourceId, targetId, createProps);
          if (bidirectional) {
            await mergeConnection(tx, query, targetId, sourceId, createProps);
          }
        });

        await deps.cache?.invalidate();
        return json({ ok: true, connectionType: resolved.id });
      } catch (error) {
        if (error instanceof ConnectionEndpointError) {
          return json({ error: error.message }, 400);
        }
        if (error instanceof ConnectionPropertiesError) {
          deps.logger?.error?.("connectionProperties hook returned invalid props", error);
          return json({ error: error.message }, 500);
        }
        deps.logger?.error?.("POST connection failed", error);
        return json({ error: errorMessage(error) }, 500);
      }
    },

    async DELETE(request: Request): Promise<Response> {
      try {
        if (deps.authorize && !(await deps.authorize(request, "delete-connection"))) {
          return json({ error: "Unauthorized" }, 403);
        }

        const body = await readJsonBody(request);
        const sourceId = num(body.sourceId);
        const targetId = num(body.targetId);
        const bothDirections = Boolean(body.bothDirections);

        if (!Number.isFinite(sourceId) || !Number.isFinite(targetId) || sourceId === targetId) {
          return json({ error: "sourceId and targetId must be different numbers." }, 400);
        }

        const resolved = resolve(body.connectionType);
        if (!resolved) {
          return json({ error: "Unknown or ambiguous connectionType." }, 400);
        }
        if (resolved.type.canDelete === false) {
          return json({ error: `Connection type '${resolved.id}' is not deletable.` }, 403);
        }

        const query = resolved.type.fallback
          ? buildDeleteFallbackConnectionQuery(deps.schema)
          : buildDeleteConnectionQuery(deps.schema, resolved.type.relationshipType);
        const params = resolved.type.fallback
          ? {
              sourceId,
              targetId,
              protectedTypes: protectedRelationshipTypes(deps.schema, deps.connections),
            }
          : { sourceId, targetId };
        const readQuery = resolved.type.fallback
          ? buildReadFallbackConnectionQuery(deps.schema)
          : buildReadConnectionQuery(deps.schema, resolved.type.relationshipType);
        const { sourceId: _s, targetId: _t, ...extraParams } = params as Record<string, unknown>;
        const check: ModifyCheck = {
          request,
          operation: "delete-connection",
          connectionType: resolved.id,
        };
        const driver = await resolveDriver(deps.driverFactory);
        const deleted = await runWriteTransaction(driver, async (tx) => {
          if (deps.canModifyConnection) {
            await readAndCheck(tx, deps, readQuery, extraParams, check, sourceId, targetId);
            if (bothDirections) {
              await readAndCheck(tx, deps, readQuery, extraParams, check, targetId, sourceId);
            }
          }
          let count = readDeletedCount(await tx.run(query, params));
          if (bothDirections) {
            count += readDeletedCount(
              await tx.run(query, {
                ...params,
                sourceId: targetId,
                targetId: sourceId,
              }),
            );
          }
          return count;
        });

        if (deleted === 0) {
          return json({ error: "No connection found for those endpoints." }, 404);
        }

        await deps.cache?.invalidate();
        return json({ ok: true, deleted });
      } catch (error) {
        if (error instanceof ConnectionForbiddenError) {
          return json({ error: error.message }, 403);
        }
        deps.logger?.error?.("DELETE connection failed", error);
        return json({ error: errorMessage(error) }, 500);
      }
    },

    async PUT(request: Request): Promise<Response> {
      try {
        if (deps.authorize && !(await deps.authorize(request, "update-connection"))) {
          return json({ error: "Unauthorized" }, 403);
        }

        const body = await readJsonBody(request);
        const oldSourceId = num(body.oldSourceId);
        const oldTargetId = num(body.oldTargetId);
        const newSourceId = num(body.newSourceId);
        const newTargetId = num(body.newTargetId);
        const bidirectional = Boolean(body.bidirectional);

        if (
          !Number.isFinite(oldSourceId) ||
          !Number.isFinite(oldTargetId) ||
          !Number.isFinite(newSourceId) ||
          !Number.isFinite(newTargetId)
        ) {
          return json(
            { error: "oldSourceId, oldTargetId, newSourceId, and newTargetId are required." },
            400,
          );
        }
        if (newSourceId === newTargetId) {
          return json({ error: "Source and target must be different nodes." }, 400);
        }

        const resolved = resolve(body.connectionType);
        if (!resolved) {
          return json({ error: "Unknown or ambiguous connectionType." }, 400);
        }
        const resolvedOld = resolve(body.oldConnectionType ?? body.connectionType);
        if (!resolvedOld) {
          return json({ error: "Unknown or ambiguous oldConnectionType." }, 400);
        }

        if (resolvedOld.id !== resolved.id) {
          if (resolvedOld.type.canDelete === false) {
            return json(
              { error: `Connection type '${resolvedOld.id}' is not deletable.` },
              403,
            );
          }
          if (resolved.type.canCreate === false) {
            return json(
              { error: `Connection type '${resolved.id}' is not creatable.` },
              403,
            );
          }
        }

        const mergeQuery = buildMergeConnectionQuery(
          deps.schema,
          resolved.type.relationshipType,
          { allowCollectionEndpoints: deps.allowCollectionEndpoints },
        );
        const deleteQuery = resolvedOld.type.fallback
          ? buildDeleteFallbackConnectionQuery(deps.schema)
          : buildDeleteConnectionQuery(
              deps.schema,
              resolvedOld.type.relationshipType,
            );
        const deleteParams = resolvedOld.type.fallback
          ? {
              protectedTypes: protectedRelationshipTypes(deps.schema, deps.connections),
            }
          : {};
        const createProps = await createPropsFor({
          request,
          operation: "update-connection",
          connectionType: resolved.id,
          sourceId: newSourceId,
          targetId: newTargetId,
        });
        const driver = await resolveDriver(deps.driverFactory);

        const readQuery = resolvedOld.type.fallback
          ? buildReadFallbackConnectionQuery(deps.schema)
          : buildReadConnectionQuery(deps.schema, resolvedOld.type.relationshipType);
        const check: ModifyCheck = {
          request,
          operation: "update-connection",
          connectionType: resolvedOld.id,
        };

        // Check + delete-old + merge-new run in ONE transaction so an edit never
        // leaves the graph with the old edge removed but the new one not created,
        // and the permission check sees exactly what is about to be removed.
        await runWriteTransaction(driver, async (tx) => {
          const forward = await readAndCheck(
            tx, deps, readQuery, deleteParams, check, oldSourceId, oldTargetId,
          );
          const reverse = await readAndCheck(
            tx, deps, readQuery, deleteParams, check, oldTargetId, oldSourceId,
          );
          // An edit keeps the connection's identity: its creator and creation
          // time carry over instead of being reset to the editor and now.
          const carryProps = forward[0] ?? reverse[0] ?? {};
          await tx.run(deleteQuery, {
            sourceId: oldSourceId,
            targetId: oldTargetId,
            ...deleteParams,
          });
          await tx.run(deleteQuery, {
            sourceId: oldTargetId,
            targetId: oldSourceId,
            ...deleteParams,
          });
          await mergeConnection(
            tx, mergeQuery, newSourceId, newTargetId, createProps, carryProps,
          );
          if (bidirectional) {
            await mergeConnection(
              tx, mergeQuery, newTargetId, newSourceId, createProps, carryProps,
            );
          }
        });

        await deps.cache?.invalidate();
        return json({ ok: true, connectionType: resolved.id });
      } catch (error) {
        if (error instanceof ConnectionEndpointError) {
          return json({ error: error.message }, 400);
        }
        if (error instanceof ConnectionPropertiesError) {
          deps.logger?.error?.("connectionProperties hook returned invalid props", error);
          return json({ error: error.message }, 500);
        }
        if (error instanceof ConnectionForbiddenError) {
          return json({ error: error.message }, 403);
        }
        deps.logger?.error?.("PUT connection failed", error);
        return json({ error: errorMessage(error) }, 500);
      }
    },
  };
}
