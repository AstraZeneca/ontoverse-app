import { describe, expect, it } from "vitest";
import { connectionKey } from "../selection/sharedSelection";
import { EdgeKind, type GraphData } from "../model/GraphDataModel";
import {
  collectConnectedNodeIds,
  isCustomConnectionEdgeVisible,
  matchesConnectionTypeFilter,
} from "./connectionVisibility";
import { GraphRuntime } from "./GraphRuntime";

describe("GraphRuntime connection selection index", () => {
  it("keeps configured custom edge types distinct for identical endpoints", () => {
    const runtime = new GraphRuntime("typed-edges");
    const graphData = {
      treeNode: undefined,
      nodes: [],
      collectionNodes: [],
      itemNodes: [],
      cloneNodes: [],
      edges: [],
      edgesToSend: [
        {
          id: 1,
          type: EdgeKind.CUSTOM_CONNECTION,
          connectionType: "LINK",
          source: 10,
          target: 20,
          value: 1,
          weight: 1,
        },
        {
          id: 2,
          type: EdgeKind.CUSTOM_CONNECTION,
          connectionType: "INTRODUCED_BY",
          source: 10,
          target: 20,
          value: 1,
          weight: 1,
        },
      ],
    } satisfies GraphData;

    runtime.rebuildSelectionIndex(graphData);

    expect(
      runtime.selectionIndex.edgeIdByConnectionKey.get(
        connectionKey({
          connectionType: "LINK",
          sourceId: 10,
          targetId: 20,
        }),
      ),
    ).toBe(1);
    expect(
      runtime.selectionIndex.edgeIdByConnectionKey.get(
        connectionKey({
          connectionType: "INTRODUCED_BY",
          sourceId: 10,
          targetId: 20,
        }),
      ),
    ).toBe(2);
  });
});

describe("typed connection visibility", () => {
  it("collects nodes only for the active custom edge type", () => {
    const graphData = {
      treeNode: undefined,
      nodes: [],
      collectionNodes: [],
      itemNodes: [],
      cloneNodes: [],
      edges: [],
      edgesToSend: [
        {
          id: 1,
          type: EdgeKind.CUSTOM_CONNECTION,
          connectionType: "LINK",
          source: 1,
          target: 2,
          value: 1,
          weight: 1,
        },
        {
          id: 2,
          type: EdgeKind.CUSTOM_CONNECTION,
          connectionType: "INTRODUCED_BY",
          source: 3,
          target: 4,
          value: 1,
          weight: 1,
        },
      ],
    } satisfies GraphData;

    expect(collectConnectedNodeIds(graphData, "LINK")).toEqual(
      new Set([1, 2]),
    );
    expect(collectConnectedNodeIds(graphData, "INTRODUCED_BY")).toEqual(
      new Set([3, 4]),
    );
  });

  it("collects nodes across every selected type, and all types when none is", () => {
    const graphData = {
      treeNode: undefined,
      nodes: [],
      collectionNodes: [],
      itemNodes: [],
      cloneNodes: [],
      edges: [],
      edgesToSend: [
        edge(1, "LINK", 1, 2),
        edge(2, "INTRODUCED_BY", 3, 4),
        edge(3, "COLLABORATES_WITH", 5, 6),
      ],
    } satisfies GraphData;

    expect(
      collectConnectedNodeIds(graphData, ["LINK", "COLLABORATES_WITH"]),
    ).toEqual(new Set([1, 2, 5, 6]));
    // Nothing selected means the filter is not narrowing anything down.
    expect(collectConnectedNodeIds(graphData, [])).toEqual(
      new Set([1, 2, 3, 4, 5, 6]),
    );
    expect(collectConnectedNodeIds(graphData)).toEqual(
      new Set([1, 2, 3, 4, 5, 6]),
    );
  });
});

describe("matchesConnectionTypeFilter", () => {
  it("lets everything through when nothing is selected", () => {
    expect(matchesConnectionTypeFilter([], "LINK")).toBe(true);
    expect(matchesConnectionTypeFilter(undefined, "LINK")).toBe(true);
  });

  it("matches a single id or any of several", () => {
    expect(matchesConnectionTypeFilter("LINK", "LINK")).toBe(true);
    expect(matchesConnectionTypeFilter("LINK", "COLLABORATES_WITH")).toBe(false);
    expect(matchesConnectionTypeFilter(["LINK", "COLLABORATES_WITH"], "COLLABORATES_WITH")).toBe(true);
    expect(matchesConnectionTypeFilter(["LINK"], "COLLABORATES_WITH")).toBe(false);
  });

  it("does not let an untyped edge through a specific type filter", () => {
    expect(matchesConnectionTypeFilter(["LINK"], undefined)).toBe(false);
    expect(matchesConnectionTypeFilter([], undefined)).toBe(true);
  });
});

describe("isCustomConnectionEdgeVisible", () => {
  const connected = new Set([1, 2, 3]);

  it("hides an edge whose type is not selected, even when both nodes stay visible", () => {
    expect(
      isCustomConnectionEdgeVisible(
        "COLLABORATES_WITH",
        1,
        2,
        false,
        connected,
        ["REFERS_TO"],
      ),
    ).toBe(false);
    expect(
      isCustomConnectionEdgeVisible(
        "REFERS_TO",
        1,
        2,
        false,
        connected,
        ["REFERS_TO"],
      ),
    ).toBe(true);
  });

  it("still hides a filtered-out type when every node is shown", () => {
    expect(
      isCustomConnectionEdgeVisible(
        "COLLABORATES_WITH",
        1,
        2,
        true,
        connected,
        ["REFERS_TO"],
      ),
    ).toBe(false);
    expect(
      isCustomConnectionEdgeVisible(
        "REFERS_TO",
        1,
        2,
        true,
        connected,
        ["REFERS_TO"],
      ),
    ).toBe(true);
  });

  it("shows every type when the filter is unrestricted", () => {
    expect(
      isCustomConnectionEdgeVisible(
        "COLLABORATES_WITH",
        1,
        2,
        true,
        connected,
        [],
      ),
    ).toBe(true);
  });
});

function edge(id: number, connectionType: string, source: number, target: number) {
  return {
    id,
    type: EdgeKind.CUSTOM_CONNECTION,
    connectionType,
    source,
    target,
    value: 1,
    weight: 1,
  };
}

describe("connection edge predicate", () => {
  const byCreator = (who: string) => (e: { properties?: Record<string, unknown> }) =>
    e.properties?.createdBy === who;
  const graphData = {
    nodes: [],
    edges: [
      { ...edge(1, "LINK", 1, 2), properties: { createdBy: "alice" } },
      { ...edge(2, "LINK", 3, 4), properties: { createdBy: "bob" } },
      edge(3, "LINK", 5, 6),
    ],
    edgesToSend: [],
  } as unknown as GraphData;

  it("only counts nodes of edges passing the predicate", () => {
    expect(collectConnectedNodeIds(graphData, [], byCreator("alice"))).toEqual(new Set([1, 2]));
    expect(collectConnectedNodeIds(graphData, [], null)).toEqual(new Set([1, 2, 3, 4, 5, 6]));
  });

  it("combines with the type filter", () => {
    expect(collectConnectedNodeIds(graphData, ["OTHER"], byCreator("alice"))).toEqual(new Set());
  });

  it("hides a line failing the predicate even when every node is shown", () => {
    const connected = new Set([1, 2]);
    const pred = byCreator("alice");
    expect(
      isCustomConnectionEdgeVisible("LINK", 1, 2, true, connected, [], pred, {
        properties: { createdBy: "bob" },
      }),
    ).toBe(false);
    expect(
      isCustomConnectionEdgeVisible("LINK", 1, 2, true, connected, [], pred, {
        properties: { createdBy: "alice" },
      }),
    ).toBe(true);
  });
});
