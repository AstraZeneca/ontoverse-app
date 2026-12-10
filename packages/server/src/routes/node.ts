import { buildDeleteNodeQuery } from "../cypher";
import type { NodeRouteDeps } from "../deps";
import {
  errorMessage,
  json,
  resolveDriver,
  runWriteTransaction,
} from "../neo4j";

/**
 * Build a generic node route. Returns `{ DELETE }`.
 *
 * DELETE detaches and deletes a single item/clone node identified by the `id`
 * query parameter, inside a write transaction. Returns 404 when no such node
 * exists, and invalidates the cache after a successful delete.
 */
export function createNodeRoute(deps: NodeRouteDeps) {
  return {
    async DELETE(request: Request): Promise<Response> {
      try {
        if (deps.authorize && !(await deps.authorize(request, "delete-node"))) {
          return json({ error: "Unauthorized" }, 403);
        }

        const url = new URL(request.url);
        const nodeId = Number(url.searchParams.get("id"));
        if (!Number.isFinite(nodeId)) {
          return json({ error: "Query parameter id must be a number." }, 400);
        }

        const query = buildDeleteNodeQuery(deps.schema);
        const driver = await resolveDriver(deps.driverFactory);
        const result = await runWriteTransaction(driver, (tx) =>
          tx.run(query, { nodeId }),
        );

        if (result.records.length === 0) {
          return json({ error: "No item or clone found with that id." }, 404);
        }

        await deps.cache?.invalidate();
        return json({ ok: true, deleted: 1 });
      } catch (error) {
        deps.logger?.error?.("DELETE node failed", error);
        return json({ error: errorMessage(error) }, 500);
      }
    },
  };
}
