import { describe, it, expect, vi } from "vitest";
import type { ConnectionsConfig, SchemaConfig } from "@ontoverse/core/config";
import { createConnectionRoute } from "./connection";
import { createNodeRoute } from "./node";
import { createItemsRoute } from "./items";
import { fakeRecord, makeFakeDriver } from "../testing/fakeDriver";
import type { ConnectionModifyContext, ConnectionWriteContext } from "../deps";

const schema: SchemaConfig = {
  itemLabel: "Paper",
  collectionLabel: "Collection",
  cloneLabel: "PaperClone",
  memberOfRelationship: "MEMBER_OF",
  parentOfRelationship: "PARENT_OF",
};

const connections: ConnectionsConfig = {
  defaultType: "link",
  types: {
    link: {
      label: "Link",
      relationshipType: "LINKED_CONNECTED_TO",
      directionality: "user-selectable",
      canCreate: true,
      canDelete: true,
    },
  },
};

/** Connections config with two types and no default -> ambiguous by design. */
const ambiguousConnections: ConnectionsConfig = {
  types: {
    a: { label: "A", relationshipType: "REL_A", directionality: "directed" },
    b: { label: "B", relationshipType: "REL_B", directionality: "directed" },
  },
};

const twoTypes: ConnectionsConfig = {
  defaultType: "link",
  types: {
    link: connections.types.link,
    introduced: {
      label: "Introduced by",
      relationshipType: "INTRODUCED_BY",
      directionality: "user-selectable",
      canCreate: true,
      canDelete: true,
    },
  },
};

function makeCache() {
  return {
    get: vi.fn(async () => null),
    set: vi.fn(async () => {}),
    invalidate: vi.fn(async () => {}),
  };
}

function jsonRequest(method: string, body: unknown, url = "http://x/api/graph/connection") {
  return new Request(url, { method, body: JSON.stringify(body) });
}

describe("createConnectionRoute POST", () => {
  it("creates a single directed connection in a write transaction", async () => {
    const { driver, runs } = makeFakeDriver({ onRun: () => [fakeRecord({ rel: {} })] });
    const cache = makeCache();
    const route = createConnectionRoute({ driverFactory: () => driver, schema, connections, cache });

    const res = await route.POST(jsonRequest("POST", { sourceId: 1, targetId: 2 }));
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body).toEqual({ ok: true, connectionType: "link" });
    expect(runs).toHaveLength(1);
    expect(runs[0].cypher).toContain("LINKED_CONNECTED_TO");
    expect(runs[0].params).toMatchObject({ sourceId: 1, targetId: 2 });
    expect(cache.invalidate).toHaveBeenCalledTimes(1);
  });

  it("creates both directions when bidirectional", async () => {
    const { driver, runs } = makeFakeDriver({ onRun: () => [fakeRecord({ rel: {} })] });
    const route = createConnectionRoute({ driverFactory: () => driver, schema, connections });

    await route.POST(jsonRequest("POST", { sourceId: 1, targetId: 2, bidirectional: true }));

    expect(runs).toHaveLength(2);
    expect(runs[0].params).toMatchObject({ sourceId: 1, targetId: 2 });
    expect(runs[1].params).toMatchObject({ sourceId: 2, targetId: 1 });
  });

  it("rejects non-numeric ids with 400 and no write", async () => {
    const { driver, runs } = makeFakeDriver();
    const cache = makeCache();
    const route = createConnectionRoute({ driverFactory: () => driver, schema, connections, cache });

    const res = await route.POST(jsonRequest("POST", { sourceId: "x", targetId: 2 }));
    expect(res.status).toBe(400);
    expect(runs).toHaveLength(0);
    expect(cache.invalidate).not.toHaveBeenCalled();
  });

  it("rejects self-connections with 400", async () => {
    const { driver } = makeFakeDriver();
    const route = createConnectionRoute({ driverFactory: () => driver, schema, connections });
    const res = await route.POST(jsonRequest("POST", { sourceId: 5, targetId: 5 }));
    expect(res.status).toBe(400);
  });

  it("rejects an unknown/ambiguous connectionType with 400", async () => {
    const { driver } = makeFakeDriver();
    const route = createConnectionRoute({
      driverFactory: () => driver,
      schema,
      connections: ambiguousConnections,
    });
    // No default + two types => ambiguous.
    const res = await route.POST(jsonRequest("POST", { sourceId: 1, targetId: 2 }));
    expect(res.status).toBe(400);
  });

  it("returns 403 when unauthorized and performs no write", async () => {
    const { driver, runs } = makeFakeDriver();
    const route = createConnectionRoute({
      driverFactory: () => driver,
      schema,
      connections,
      authorize: async () => false,
    });
    const res = await route.POST(jsonRequest("POST", { sourceId: 1, targetId: 2 }));
    expect(res.status).toBe(403);
    expect(runs).toHaveLength(0);
  });

  it("returns 403 when the connection type is not creatable", async () => {
    const { driver } = makeFakeDriver();
    const route = createConnectionRoute({
      driverFactory: () => driver,
      schema,
      connections: {
        defaultType: "readonly",
        types: {
          readonly: {
            label: "Read only",
            relationshipType: "RELATED_TO",
            directionality: "directed",
            canCreate: false,
          },
        },
      },
    });
    const res = await route.POST(jsonRequest("POST", { sourceId: 1, targetId: 2 }));
    expect(res.status).toBe(403);
  });

  it("rolls back (500, no cache invalidation) when a statement fails", async () => {
    const { driver } = makeFakeDriver({ onRun: () => new Error("boom") });
    const cache = makeCache();
    const route = createConnectionRoute({ driverFactory: () => driver, schema, connections, cache });
    const res = await route.POST(jsonRequest("POST", { sourceId: 1, targetId: 2 }));
    expect(res.status).toBe(500);
    expect(cache.invalidate).not.toHaveBeenCalled();
  });
});

describe("createConnectionRoute DELETE", () => {
  it("deletes a directed connection and reports the count", async () => {
    const { driver, runs } = makeFakeDriver({ onRun: () => [fakeRecord({ deleted: 1 })] });
    const cache = makeCache();
    const route = createConnectionRoute({ driverFactory: () => driver, schema, connections, cache });

    const res = await route.DELETE(jsonRequest("DELETE", { sourceId: 1, targetId: 2 }));
    const body = await res.json();
    expect(res.status).toBe(200);
    expect(body).toEqual({ ok: true, deleted: 1 });
    expect(runs).toHaveLength(1);
    expect(runs[0].cypher).toContain("[r:LINKED_CONNECTED_TO]");
    expect(cache.invalidate).toHaveBeenCalledTimes(1);
  });

  it("deletes both directions and sums the counts", async () => {
    const { driver, runs } = makeFakeDriver({ onRun: () => [fakeRecord({ deleted: 1 })] });
    const route = createConnectionRoute({ driverFactory: () => driver, schema, connections });
    const res = await route.DELETE(
      jsonRequest("DELETE", { sourceId: 1, targetId: 2, bothDirections: true }),
    );
    const body = (await res.json()) as { deleted: number };
    expect(res.status).toBe(200);
    expect(body.deleted).toBe(2);
    expect(runs).toHaveLength(2);
  });

  it("returns 404 when nothing was deleted", async () => {
    const { driver } = makeFakeDriver({ onRun: () => [fakeRecord({ deleted: 0 })] });
    const cache = makeCache();
    const route = createConnectionRoute({ driverFactory: () => driver, schema, connections, cache });
    const res = await route.DELETE(jsonRequest("DELETE", { sourceId: 1, targetId: 2 }));
    expect(res.status).toBe(404);
    expect(cache.invalidate).not.toHaveBeenCalled();
  });

  it("deletes leftover Neo4j types when the requested type is the fallback catch-all", async () => {
    const { driver, runs } = makeFakeDriver({ onRun: () => [fakeRecord({ deleted: 1 })] });
    const route = createConnectionRoute({
      driverFactory: () => driver,
      schema,
      connections: {
        defaultType: "link",
        types: {
          link: connections.types.link,
          unspecified: {
            label: "Unspecified",
            relationshipType: "UNSPECIFIED",
            directionality: "directed",
            fallback: true,
            canDelete: true,
          },
        },
      },
    });

    const res = await route.DELETE(
      jsonRequest("DELETE", { sourceId: 1, targetId: 2, connectionType: "unspecified" }),
    );
    expect(res.status).toBe(200);
    expect(runs).toHaveLength(1);
    expect(runs[0].cypher).toContain("NOT type(r) IN $protectedTypes");
    expect(runs[0].cypher).not.toContain("[r:UNSPECIFIED]");
    expect(runs[0].params.protectedTypes).toEqual(
      expect.arrayContaining(["LINKED_CONNECTED_TO", "MEMBER_OF", "PARENT_OF"]),
    );
    expect(runs[0].params.protectedTypes).not.toContain("UNSPECIFIED");
  });
});

describe("createConnectionRoute PUT", () => {
  it("deletes old and merges new endpoints in one transaction", async () => {
    const { driver, runs } = makeFakeDriver({
      onRun: (cypher) =>
        cypher.includes("DELETE r") ? [fakeRecord({ deleted: 1 })] : [fakeRecord({ rel: {} })],
    });
    const cache = makeCache();
    const route = createConnectionRoute({ driverFactory: () => driver, schema, connections, cache });

    const res = await route.PUT(
      jsonRequest("PUT", {
        oldSourceId: 1,
        oldTargetId: 2,
        newSourceId: 1,
        newTargetId: 3,
      }),
    );
    expect(res.status).toBe(200);
    // 2 deletes (both directions of old) + 1 merge (new, directed).
    expect(runs.filter((r) => r.cypher.includes("DELETE r"))).toHaveLength(2);
    expect(runs.filter((r) => r.cypher.includes("MERGE"))).toHaveLength(1);
    expect(cache.invalidate).toHaveBeenCalledTimes(1);
  });

  it("deletes the old relationship type and merges the new one when type changes", async () => {
    const { driver, runs } = makeFakeDriver({
      onRun: (cypher) =>
        cypher.includes("DELETE r") ? [fakeRecord({ deleted: 1 })] : [fakeRecord({ rel: {} })],
    });
    const route = createConnectionRoute({
      driverFactory: () => driver,
      schema,
      connections: twoTypes,
    });

    const res = await route.PUT(
      jsonRequest("PUT", {
        oldSourceId: 1,
        oldTargetId: 2,
        newSourceId: 1,
        newTargetId: 2,
        oldConnectionType: "introduced",
        connectionType: "link",
      }),
    );
    expect(res.status).toBe(200);
    const deletes = runs.filter((r) => r.cypher.includes("DELETE r"));
    const merges = runs.filter((r) => r.cypher.includes("MERGE"));
    expect(deletes).toHaveLength(2);
    expect(deletes.every((r) => r.cypher.includes("INTRODUCED_BY"))).toBe(true);
    expect(merges).toHaveLength(1);
    expect(merges[0]?.cypher).toContain("LINKED_CONNECTED_TO");
  });

  it("drops leftover Neo4j types when the old type is the fallback catch-all", async () => {
    const { driver, runs } = makeFakeDriver({
      onRun: (cypher) =>
        cypher.includes("DELETE r") ? [fakeRecord({ deleted: 1 })] : [fakeRecord({ rel: {} })],
    });
    const route = createConnectionRoute({
      driverFactory: () => driver,
      schema,
      connections: {
        defaultType: "link",
        types: {
          link: connections.types.link,
          unspecified: {
            label: "Unspecified",
            relationshipType: "UNSPECIFIED",
            directionality: "directed",
            fallback: true,
            canDelete: true,
          },
        },
      },
    });

    const res = await route.PUT(
      jsonRequest("PUT", {
        oldSourceId: 1,
        oldTargetId: 2,
        newSourceId: 1,
        newTargetId: 2,
        oldConnectionType: "unspecified",
        connectionType: "link",
      }),
    );
    expect(res.status).toBe(200);
    const deletes = runs.filter((r) => r.cypher.includes("DELETE r"));
    expect(deletes).toHaveLength(2);
    expect(deletes.every((r) => r.cypher.includes("NOT type(r) IN $protectedTypes"))).toBe(
      true,
    );
    expect(deletes.every((r) => !r.cypher.includes("[r:UNSPECIFIED]"))).toBe(true);
  });
});

describe("createNodeRoute DELETE", () => {
  const base = () => ({ driverFactory: () => makeFakeDriver().driver, schema });

  it("deletes an existing node", async () => {
    const { driver } = makeFakeDriver({ onRun: () => [fakeRecord({ ok: 1 })] });
    const cache = makeCache();
    const route = createNodeRoute({ driverFactory: () => driver, schema, cache });
    const res = await route.DELETE(new Request("http://x/api/graph/node?id=7", { method: "DELETE" }));
    const body = await res.json();
    expect(res.status).toBe(200);
    expect(body).toEqual({ ok: true, deleted: 1 });
    expect(cache.invalidate).toHaveBeenCalledTimes(1);
  });

  it("returns 404 when the node does not exist", async () => {
    const { driver } = makeFakeDriver({ onRun: () => [] });
    const cache = makeCache();
    const route = createNodeRoute({ driverFactory: () => driver, schema, cache });
    const res = await route.DELETE(new Request("http://x/api/graph/node?id=7", { method: "DELETE" }));
    expect(res.status).toBe(404);
    expect(cache.invalidate).not.toHaveBeenCalled();
  });

  it("rejects a non-numeric id with 400", async () => {
    const route = createNodeRoute(base());
    const res = await route.DELETE(new Request("http://x/api/graph/node?id=abc", { method: "DELETE" }));
    expect(res.status).toBe(400);
  });

  it("returns 403 when unauthorized", async () => {
    const route = createNodeRoute({ ...base(), authorize: async () => false });
    const res = await route.DELETE(new Request("http://x/api/graph/node?id=7", { method: "DELETE" }));
    expect(res.status).toBe(403);
  });
});

describe("createItemsRoute GET", () => {
  it("returns cached payload without querying the driver", async () => {
    const { driver, runs } = makeFakeDriver();
    const cache = makeCache();
    cache.get.mockResolvedValueOnce({ graphDataResult: "cached" });
    const route = createItemsRoute({
      driverFactory: () => driver,
      schema,
      transform: () => ({ graphDataResult: "fresh" }),
      cache,
    });
    const res = await route.GET(new Request("http://x/api/items"));
    const body = await res.json();
    expect(body).toEqual({ graphDataResult: "cached" });
    expect(runs).toHaveLength(0);
  });

  it("queries, transforms, and caches on a miss", async () => {
    const { driver, runs } = makeFakeDriver({ onRun: () => [fakeRecord({ result: {} })] });
    const cache = makeCache();
    const transform = vi.fn(() => ({ graphDataResult: "fresh" }));
    const route = createItemsRoute({ driverFactory: () => driver, schema, transform, cache });

    const res = await route.GET(new Request("http://x/api/items"));
    const body = await res.json();
    expect(res.status).toBe(200);
    expect(body).toEqual({ graphDataResult: "fresh" });
    expect(runs).toHaveLength(1);
    expect(transform).toHaveBeenCalledTimes(1);
    expect(cache.set).toHaveBeenCalledWith({ graphDataResult: "fresh" });
  });

  it("bypasses the cache read when useCache=false", async () => {
    const { driver } = makeFakeDriver({ onRun: () => [fakeRecord({ result: {} })] });
    const cache = makeCache();
    const route = createItemsRoute({
      driverFactory: () => driver,
      schema,
      transform: () => ({ graphDataResult: "fresh" }),
      cache,
    });
    await route.GET(new Request("http://x/api/items?useCache=false"));
    expect(cache.get).not.toHaveBeenCalled();
  });

  it("returns 403 when unauthorized", async () => {
    const { driver } = makeFakeDriver();
    const route = createItemsRoute({
      driverFactory: () => driver,
      schema,
      transform: () => ({}),
      authorize: async () => false,
    });
    const res = await route.GET(new Request("http://x/api/items"));
    expect(res.status).toBe(403);
  });
});

describe("createConnectionRoute connectionProperties", () => {
  it("passes app props into the MERGE with request context; drops nulls", async () => {
    const { driver, runs } = makeFakeDriver({ onRun: () => [fakeRecord({ rel: {} })] });
    const hook = vi.fn(async (_ctx: ConnectionWriteContext) => ({ createdBy: "u-1", note: null }));
    const route = createConnectionRoute({
      driverFactory: () => driver,
      schema,
      connections,
      connectionProperties: hook,
    });

    const res = await route.POST(
      jsonRequest("POST", { sourceId: 1, targetId: 2, bidirectional: true }),
    );
    expect(res.status).toBe(200);
    expect(hook).toHaveBeenCalledTimes(1);
    expect(hook.mock.calls[0]?.[0]).toMatchObject({
      operation: "create-connection",
      connectionType: "link",
      sourceId: 1,
      targetId: 2,
    });
    expect(runs).toHaveLength(2);
    for (const run of runs) {
      expect(run.cypher).toContain("r += $createProps");
      expect(run.params.createProps).toEqual({ createdBy: "u-1" });
    }
  });

  it("passes an empty map when no hook is configured", async () => {
    const { driver, runs } = makeFakeDriver({ onRun: () => [fakeRecord({ rel: {} })] });
    const route = createConnectionRoute({ driverFactory: () => driver, schema, connections });
    await route.POST(jsonRequest("POST", { sourceId: 1, targetId: 2 }));
    expect(runs[0]?.params.createProps).toEqual({});
  });

  it("applies props on PUT with operation update-connection", async () => {
    const { driver, runs } = makeFakeDriver({
      onRun: (cypher) =>
        cypher.includes("DELETE r") ? [fakeRecord({ deleted: 1 })] : [fakeRecord({ rel: {} })],
    });
    const hook = vi.fn((_ctx: ConnectionWriteContext) => ({ createdBy: "u-2" }));
    const route = createConnectionRoute({
      driverFactory: () => driver,
      schema,
      connections,
      connectionProperties: hook,
    });
    const res = await route.PUT(
      jsonRequest("PUT", { oldSourceId: 1, oldTargetId: 2, newSourceId: 1, newTargetId: 3 }),
    );
    expect(res.status).toBe(200);
    expect(hook.mock.calls[0]?.[0]).toMatchObject({ operation: "update-connection", targetId: 3 });
    const merge = runs.find((r) => r.cypher.includes("MERGE"));
    expect(merge?.params.createProps).toEqual({ createdBy: "u-2" });
  });

  it.each([
    [{ createdAt: "x" }, "reserved"],
    [{ source: "x" }, "reserved"],
    [{ meta: { nested: true } }, "must be a string"],
    [{ tags: ["a", 1] }, "array of one primitive type"],
  ])("rejects invalid props %j without writing", async (props, message) => {
    const { driver, runs } = makeFakeDriver({ onRun: () => [fakeRecord({ rel: {} })] });
    const route = createConnectionRoute({
      driverFactory: () => driver,
      schema,
      connections,
      connectionProperties: () => props,
    });
    const res = await route.POST(jsonRequest("POST", { sourceId: 1, targetId: 2 }));
    expect(res.status).toBe(500);
    expect(((await res.json()) as { error: string }).error).toContain(message);
    expect(runs).toHaveLength(0);
  });
});

describe("createConnectionRoute canModifyConnection", () => {
  /** Fake DB: read queries return the given props per "source->target". */
  function driverWith(props: Record<string, Record<string, unknown>>) {
    return makeFakeDriver({
      onRun: (cypher, params) => {
        if (cypher.includes("RETURN properties(r)")) {
          const p = props[`${params.sourceId}->${params.targetId}`];
          return p ? [fakeRecord({ props: p })] : [];
        }
        if (cypher.includes("DELETE r")) return [fakeRecord({ deleted: 1 })];
        return [fakeRecord({ rel: {} })];
      },
    });
  }
  const ownerOnly = (ctx: ConnectionModifyContext) =>
    !ctx.properties.createdBy || ctx.properties.createdBy === "me";

  it("DELETE: 403 and nothing deleted when the hook refuses", async () => {
    const { driver, runs } = driverWith({ "1->2": { createdBy: "bob" } });
    const route = createConnectionRoute({
      driverFactory: () => driver, schema, connections, canModifyConnection: ownerOnly,
    });
    const res = await route.DELETE(jsonRequest("DELETE", { sourceId: 1, targetId: 2 }));
    expect(res.status).toBe(403);
    expect(runs.some((r) => r.cypher.includes("DELETE r"))).toBe(false);
  });

  it("DELETE: allowed for own and for untracked connections", async () => {
    for (const props of [{ createdBy: "me" }, {}]) {
      const { driver } = driverWith({ "1->2": props });
      const route = createConnectionRoute({
        driverFactory: () => driver, schema, connections, canModifyConnection: ownerOnly,
      });
      const res = await route.DELETE(jsonRequest("DELETE", { sourceId: 1, targetId: 2 }));
      expect(res.status).toBe(200);
    }
  });

  it("DELETE bothDirections: the reverse edge is checked too", async () => {
    const { driver } = driverWith({ "1->2": { createdBy: "me" }, "2->1": { createdBy: "bob" } });
    const hook = vi.fn(ownerOnly);
    const route = createConnectionRoute({
      driverFactory: () => driver, schema, connections, canModifyConnection: hook,
    });
    const res = await route.DELETE(
      jsonRequest("DELETE", { sourceId: 1, targetId: 2, bothDirections: true }),
    );
    expect(res.status).toBe(403);
    expect(hook.mock.calls.map(([c]) => c.operation)).toEqual([
      "delete-connection",
      "delete-connection",
    ]);
  });

  it("PUT: 403 and no write when the hook refuses", async () => {
    const { driver, runs } = driverWith({ "1->2": { createdBy: "bob" } });
    const route = createConnectionRoute({
      driverFactory: () => driver, schema, connections, canModifyConnection: ownerOnly,
    });
    const res = await route.PUT(
      jsonRequest("PUT", { oldSourceId: 1, oldTargetId: 2, newSourceId: 1, newTargetId: 3 }),
    );
    expect(res.status).toBe(403);
    expect(runs.some((r) => r.cypher.includes("DELETE r") || r.cypher.includes("MERGE"))).toBe(false);
  });

  it("PUT: carries the original creator props over to the new relationship", async () => {
    const original = { createdBy: "me", createdAt: "2026-01-01" };
    const { driver, runs } = driverWith({ "1->2": original });
    const route = createConnectionRoute({
      driverFactory: () => driver,
      schema,
      connections,
      canModifyConnection: ownerOnly,
      connectionProperties: () => ({ createdBy: "me-again" }),
    });
    const res = await route.PUT(
      jsonRequest("PUT", { oldSourceId: 1, oldTargetId: 2, newSourceId: 1, newTargetId: 3 }),
    );
    expect(res.status).toBe(200);
    const merge = runs.find((r) => r.cypher.includes("MERGE"));
    expect(merge?.cypher).toMatch(/r\.source = \$connectionSource,\s*r \+= \$carryProps/);
    expect(merge?.params.carryProps).toEqual(original);
  });

  it("without a hook, DELETE does not read first", async () => {
    const { driver, runs } = driverWith({});
    const route = createConnectionRoute({ driverFactory: () => driver, schema, connections });
    await route.DELETE(jsonRequest("DELETE", { sourceId: 1, targetId: 2 }));
    expect(runs.some((r) => r.cypher.includes("RETURN properties(r)"))).toBe(false);
  });
});
