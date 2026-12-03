import { buildGraphDataQuery } from "../cypher";
import type { ItemsRouteDeps } from "../deps";
import { errorMessage, json, resolveDriver, runReadQuery } from "../neo4j";

/**
 * Build a generic items (graph-data) route. Returns `{ GET }`.
 *
 * GET runs the schema-safe graph-data query in a read transaction, hands the
 * raw records to `deps.transform` (which adapts them to the app's payload), and
 * optionally reads/writes a cache. `?useCache=false` bypasses a cached read.
 */
export function createItemsRoute(deps: ItemsRouteDeps) {
  return {
    async GET(request: Request): Promise<Response> {
      try {
        if (deps.authorize && !(await deps.authorize(request, "read-items"))) {
          return json({ error: "Unauthorized" }, 403);
        }

        const url = new URL(request.url);
        const useCache = url.searchParams.get("useCache") !== "false";
        if (useCache && deps.cache?.get) {
          const cached = await deps.cache.get();
          if (cached) return json(cached);
        }

        const query = deps.query ?? buildGraphDataQuery(deps.schema);
        const driver = await resolveDriver(deps.driverFactory);
        const records = await runReadQuery(driver, query, {});
        const payload = await deps.transform(records);

        await deps.cache?.set?.(payload);
        return json(payload);
      } catch (error) {
        deps.logger?.error?.("GET items failed", error);
        return json({ error: errorMessage(error) }, 500);
      }
    },
  };
}
