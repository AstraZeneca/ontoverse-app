import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import type { ConnectionsConfig } from "../lib/config";
import { createConnectionClient } from "./connectionClient";
import { createItemsClient } from "./itemsClient";
import {
  CONNECTION_EVENT_NAMES,
  type ConnectionEventDetail,
} from "./connectionEvents";

const connections: ConnectionsConfig = {
  defaultType: "link",
  types: {
    link: {
      label: "Link",
      relationshipType: "LINKED_CONNECTED_TO",
      directionality: "user-selectable",
    },
  },
};

function okResponse(body: unknown = { ok: true }) {
  return { ok: true, status: 200, statusText: "OK", json: async () => body } as Response;
}
function errResponse(error: string, status = 400) {
  return { ok: false, status, statusText: "Bad Request", json: async () => ({ error }) } as Response;
}

// Core tests run in a Node env where `globalThis` is not an EventTarget. Back
// the connection-event helpers with a real EventTarget so dispatch/subscribe
// work in-process (jsdom-free).
let eventBus: EventTarget;
beforeEach(() => {
  eventBus = new EventTarget();
  (globalThis as unknown as { addEventListener: EventTarget["addEventListener"] }).addEventListener =
    eventBus.addEventListener.bind(eventBus);
  (globalThis as unknown as { removeEventListener: EventTarget["removeEventListener"] }).removeEventListener =
    eventBus.removeEventListener.bind(eventBus);
  (globalThis as unknown as { dispatchEvent: EventTarget["dispatchEvent"] }).dispatchEvent =
    eventBus.dispatchEvent.bind(eventBus);
});
afterEach(() => {
  const g = globalThis as unknown as Record<string, unknown>;
  delete g.addEventListener;
  delete g.removeEventListener;
  delete g.dispatchEvent;
});

/** Capture connection events dispatched during a call. */
function captureConnectionEvents() {
  const events: ConnectionEventDetail[] = [];
  const listener = (e: Event) => events.push((e as CustomEvent<ConnectionEventDetail>).detail);
  for (const name of Object.values(CONNECTION_EVENT_NAMES)) {
    globalThis.addEventListener(name, listener);
  }
  return {
    events,
    dispose: () => {
      for (const name of Object.values(CONNECTION_EVENT_NAMES)) {
        globalThis.removeEventListener(name, listener);
      }
    },
  };
}

describe("createConnectionClient", () => {
  let capture: ReturnType<typeof captureConnectionEvents>;
  beforeEach(() => {
    capture = captureConnectionEvents();
  });
  afterEach(() => capture.dispose());

  it("POSTs create and emits a typed created event with the resolved type", async () => {
    const fetchImpl = vi.fn(async (_url: string, _init?: RequestInit) => okResponse());
    const client = createConnectionClient({
      endpoint: "/api/graph/connection",
      connections,
      graphId: "g1",
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });

    await client.create({ sourceId: 1, targetId: 2, bidirectional: true });

    expect(fetchImpl).toHaveBeenCalledTimes(1);
    const [url, init] = fetchImpl.mock.calls[0]!;
    expect(url).toBe("/api/graph/connection");
    expect(init!.method).toBe("POST");
    expect(JSON.parse(init!.body as string)).toMatchObject({
      sourceId: 1,
      targetId: 2,
      bidirectional: true,
    });

    expect(capture.events).toHaveLength(1);
    expect(capture.events[0]).toMatchObject({
      action: "created",
      connectionType: "link",
      sourceId: 1,
      targetId: 2,
      bidirectional: true,
      graphId: "g1",
    });
  });

  it("PUTs update and emits an updated event carrying old + new endpoints", async () => {
    const fetchImpl = vi.fn(async (_url: string, _init?: RequestInit) => okResponse());
    const client = createConnectionClient({
      endpoint: "/api/graph/connection",
      connections,
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });

    await client.update({ oldSourceId: 1, oldTargetId: 2, newSourceId: 1, newTargetId: 3 });

    expect(fetchImpl.mock.calls[0]![1]!.method).toBe("PUT");
    expect(capture.events[0]).toMatchObject({
      action: "updated",
      sourceId: 1,
      targetId: 3,
      oldSourceId: 1,
      oldTargetId: 2,
    });
  });

  it("PUTs a type change with oldConnectionType and emits it on the event", async () => {
    const fetchImpl = vi.fn(async (_url: string, _init?: RequestInit) => okResponse());
    const twoTypes: ConnectionsConfig = {
      defaultType: "link",
      types: {
        ...connections.types,
        introduced: {
          label: "Introduced by",
          relationshipType: "INTRODUCED_BY",
          directionality: "user-selectable",
        },
      },
    };
    const client = createConnectionClient({
      endpoint: "/api/graph/connection",
      connections: twoTypes,
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });

    await client.update({
      oldSourceId: 1,
      oldTargetId: 2,
      newSourceId: 1,
      newTargetId: 2,
      connectionType: "link",
      oldConnectionType: "introduced",
    });

    expect(JSON.parse(fetchImpl.mock.calls[0]![1]!.body as string)).toMatchObject({
      connectionType: "link",
      oldConnectionType: "introduced",
    });
    expect(capture.events[0]).toMatchObject({
      action: "updated",
      connectionType: "link",
      oldConnectionType: "introduced",
    });
  });

  it("DELETEs remove and emits a deleted event", async () => {
    const fetchImpl = vi.fn(async (_url: string, _init?: RequestInit) => okResponse());
    const client = createConnectionClient({
      endpoint: "/api/graph/connection",
      connections,
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });

    await client.remove({ sourceId: 5, targetId: 6, bothDirections: true });

    expect(fetchImpl.mock.calls[0]![1]!.method).toBe("DELETE");
    expect(JSON.parse(fetchImpl.mock.calls[0]![1]!.body as string)).toMatchObject({
      sourceId: 5,
      targetId: 6,
      bothDirections: true,
    });
    expect(capture.events[0]).toMatchObject({ action: "deleted", sourceId: 5, targetId: 6 });
  });

  it("throws the server error and emits no event on failure", async () => {
    const fetchImpl = vi.fn(async () => errResponse("Unknown or ambiguous connectionType."));
    const client = createConnectionClient({
      endpoint: "/api/graph/connection",
      connections,
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });

    await expect(client.create({ sourceId: 1, targetId: 2 })).rejects.toThrow(
      /ambiguous connectionType/,
    );
    expect(capture.events).toHaveLength(0);
  });
});

describe("createItemsClient", () => {
  it("fetches the items endpoint and returns the payload", async () => {
    const payload = { graphDataResult: { nodes: [] } };
    const fetchImpl = vi.fn(async () => okResponse(payload));
    const client = createItemsClient({
      itemsEndpoint: "/api/items",
      nodeEndpoint: "/api/graph/node",
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });

    const result = await client.fetchGraph();
    expect(fetchImpl).toHaveBeenCalledWith("/api/items");
    expect(result).toEqual(payload);
  });

  it("bypasses the cache when useCache is false", async () => {
    const fetchImpl = vi.fn(async () => okResponse({}));
    const client = createItemsClient({
      itemsEndpoint: "/api/items",
      nodeEndpoint: "/api/graph/node",
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });
    await client.fetchGraph({ useCache: false });
    expect(fetchImpl).toHaveBeenCalledWith("/api/items?useCache=false");
  });

  it("deletes a node via the node endpoint", async () => {
    const fetchImpl = vi.fn(async () => okResponse());
    const client = createItemsClient({
      itemsEndpoint: "/api/items",
      nodeEndpoint: "/api/graph/node",
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });
    await client.deleteNode(42);
    expect(fetchImpl).toHaveBeenCalledWith("/api/graph/node?id=42", { method: "DELETE" });
  });

  it("throws the server error on a failed delete", async () => {
    const fetchImpl = vi.fn(async () => errResponse("No item or clone found with that id.", 404));
    const client = createItemsClient({
      itemsEndpoint: "/api/items",
      nodeEndpoint: "/api/graph/node",
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });
    await expect(client.deleteNode(42)).rejects.toThrow(/No item or clone/);
  });
});
