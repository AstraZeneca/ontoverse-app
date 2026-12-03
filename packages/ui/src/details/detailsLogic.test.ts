import { describe, expect, it } from "vitest";
import {
  EdgeKind,
  NodeKind,
  type BranchNodeByD3,
  type GraphNodeType,
  type OntoverseGraphData,
} from "@ontoverse/core";
import { resolveDetailDefinition, type DetailDefinition } from "./registry";
import { collectDisplayProps, humanizeKey } from "./displayProps";
import {
  countConnectionsByType,
  graphHasAnyConnection,
  graphHasConnectionEdge,
} from "./graphConnections";
import { DEFAULT_ITEM_DETAIL_DEFINITION } from "./GenericDetailsBody";
import { collectItemConnections } from "./itemConnections";
import { applyConnectionEvent } from "./pendingConnections";
import { collectCollectionDetailFields } from "./collectionDetails";

function def(kind: string, priority: number, matches: boolean): DetailDefinition {
  return {
    kind,
    displayName: kind,
    priority,
    matches: () => matches,
    renderBody: () => null,
  };
}

const anyNode = {} as GraphNodeType;

describe("resolveDetailDefinition", () => {
  it("picks the highest-priority matching definition", () => {
    const defs = [def("low", 10, true), def("high", 30, true), def("no", 99, false)];
    expect(resolveDetailDefinition(defs, anyNode)?.kind).toBe("high");
  });

  it("falls back to the last definition when nothing matches", () => {
    const defs = [def("a", 10, false), def("fallback", 0, false)];
    expect(resolveDetailDefinition(defs, anyNode)?.kind).toBe("fallback");
  });

  it("uses the shared generic definition when no app definition matches", () => {
    const defs = [
      def("person", 30, false),
      def("paper", 20, false),
      DEFAULT_ITEM_DETAIL_DEFINITION,
    ];
    expect(resolveDetailDefinition(defs, anyNode)?.kind).toBe("generic");
  });
});

describe("humanizeKey", () => {
  it.each([
    ["fullName", "Full Name"],
    ["pubmed_id", "Pubmed id"],
    ["all-authors", "All authors"],
    ["doi", "Doi"],
  ])("humanizes %s -> %s", (input, expected) => {
    expect(humanizeKey(input)).toBe(expected);
  });
});

describe("collectDisplayProps", () => {
  it("keeps scalars/arrays, drops empties, excludes keys, humanizes labels", () => {
    const fields = collectDisplayProps(
      {
        journal: "Nature",
        year: 2020,
        authors: ["Ada", "Alan"],
        empty: "",
        missing: null,
        nested: { a: 1 },
        secret: "hidden",
      },
      { excludeKeys: ["secret"] },
    );
    expect(fields).toEqual([
      { label: "Journal", value: "Nature" },
      { label: "Year", value: "2020" },
      { label: "Authors", value: "Ada, Alan" },
    ]);
  });

  it("returns [] for non-objects", () => {
    expect(collectDisplayProps(null)).toEqual([]);
    expect(collectDisplayProps("x")).toEqual([]);
  });
});

describe("graph connection helpers", () => {
  const graph = {
    edges: [{ type: EdgeKind.MEMBERSHIP, source: { data: { id: 1 } }, target: { data: { id: 2 } } }],
    edgesToSend: [
      {
        type: EdgeKind.CUSTOM_CONNECTION,
        connectionType: "LINK",
        source: 5,
        target: 7,
      },
    ],
  } as unknown as OntoverseGraphData;

  it("detects any custom connection", () => {
    expect(graphHasAnyConnection(graph)).toBe(true);
    expect(graphHasAnyConnection(null)).toBe(false);
    expect(
      graphHasAnyConnection({ edges: [], edgesToSend: [] } as unknown as OntoverseGraphData),
    ).toBe(false);
  });

  it("detects a specific directed connection (numeric or node endpoints)", () => {
    expect(graphHasConnectionEdge(graph, 5, 7)).toBe(true);
    expect(graphHasConnectionEdge(graph, 5, 7, "LINK")).toBe(true);
    expect(graphHasConnectionEdge(graph, 5, 7, "OTHER")).toBe(false);
    expect(graphHasConnectionEdge(graph, 7, 5)).toBe(false);
    expect(graphHasConnectionEdge(graph, 1, 2)).toBe(false); // membership, not custom
  });
});

describe("countConnectionsByType", () => {
  const graph = {
    edgesToSend: [
      custom("LINK", 1, 2),
      custom("LINK", 3, 4),
      // Mutual: two directed edges, but one connection between the pair.
      custom("COLLABORATES_WITH", 5, 6),
      custom("COLLABORATES_WITH", 6, 5),
    ],
    // D3 copies of edges already counted above.
    edges: [
      { ...custom("LINK", 1, 2), source: { data: { id: 1 } }, target: { data: { id: 2 } } },
      { type: EdgeKind.MEMBERSHIP, source: 1, target: 9 },
    ],
  } as unknown as OntoverseGraphData;

  it("counts connections per type, collapsing mutual pairs and copies", () => {
    expect(countConnectionsByType(graph)).toEqual({
      LINK: 2,
      COLLABORATES_WITH: 1,
    });
  });

  it("includes connections not yet in the graph data", () => {
    expect(
      countConnectionsByType(graph, [custom("INTRODUCED_BY", 8, 9)]),
    ).toMatchObject({ INTRODUCED_BY: 1 });
  });

  it("attributes untyped edges to the fallback type", () => {
    const untyped = {
      edgesToSend: [{ type: EdgeKind.CUSTOM_CONNECTION, source: 1, target: 2 }],
    } as unknown as OntoverseGraphData;
    expect(countConnectionsByType(untyped, [], "LINK")).toEqual({ LINK: 1 });
  });

  it("has no counts for a graph without connections", () => {
    expect(countConnectionsByType(null)).toEqual({});
  });

  function custom(connectionType: string, source: number, target: number) {
    return { type: EdgeKind.CUSTOM_CONNECTION, connectionType, source, target };
  }
});

describe("collectItemConnections", () => {
  const selected = {
    id: 1,
    typeNumber: NodeKind.Item,
    props: { itemID: 42 },
  } as GraphNodeType;
  const richNodes = [
    { data: selected },
    {
      data: {
        id: 2,
        typeNumber: NodeKind.Clone,
        props: { itemID: 42 },
      },
    },
    {
      data: { id: 7, typeNumber: NodeKind.Item, props: { itemID: 7 } },
    },
  ] as BranchNodeByD3<unknown, unknown>[];
  const graph = {
    edgesToSend: [
      {
        id: 10,
        type: EdgeKind.CUSTOM_CONNECTION,
        connectionType: "LINK",
        source: 2,
        target: 7,
      },
      {
        id: 11,
        type: EdgeKind.CUSTOM_CONNECTION,
        connectionType: "INTRODUCED_BY",
        source: 7,
        target: 1,
      },
    ],
    // Duplicate D3 copies must not produce duplicate list rows.
    edges: [
      {
        id: 10,
        type: EdgeKind.CUSTOM_CONNECTION,
        connectionType: "LINK",
        source: { data: { id: 2 } },
        target: { data: { id: 7 } },
      },
    ],
  } as unknown as OntoverseGraphData;

  it("collects typed incoming/outgoing clone edges and deduplicates them", () => {
    expect(collectItemConnections(selected, graph, richNodes)).toEqual([
      expect.objectContaining({
        connectionType: "LINK",
        direction: "outgoing",
        otherNodeId: 7,
      }),
      expect.objectContaining({
        connectionType: "INTRODUCED_BY",
        direction: "incoming",
        otherNodeId: 7,
      }),
    ]);
  });

  it("lists a mutual connection once, read out from the selected item", () => {
    const mutualGraph = {
      edgesToSend: [
        {
          id: 20,
          type: EdgeKind.CUSTOM_CONNECTION,
          connectionType: "LINK",
          source: 7,
          target: 1,
        },
        {
          id: 21,
          type: EdgeKind.CUSTOM_CONNECTION,
          connectionType: "LINK",
          source: 1,
          target: 7,
        },
      ],
    } as unknown as OntoverseGraphData;

    expect(collectItemConnections(selected, mutualGraph, richNodes)).toEqual([
      expect.objectContaining({
        connectionType: "LINK",
        direction: "both",
        sourceId: 1,
        targetId: 7,
        otherNodeId: 7,
      }),
    ]);
  });

  it("lists a connection made since the graph data was loaded", () => {
    const justCreated = applyConnectionEvent([], {
      action: "created",
      connectionType: "LINK",
      sourceId: 1,
      targetId: 9,
      bidirectional: true,
    });

    expect(
      collectItemConnections(selected, graph, richNodes, "", justCreated),
    ).toContainEqual(
      expect.objectContaining({
        connectionType: "LINK",
        direction: "both",
        otherNodeId: 9,
      }),
    );
  });

  it("collects connections where a collection is the endpoint", () => {
    const collectionNode = {
      id: 500,
      typeNumber: NodeKind.Collection,
      props: { collectionID: "COL:PP:Berlin" },
    } as unknown as GraphNodeType;
    const collectionGraph = {
      edgesToSend: [
        {
          id: 12,
          type: EdgeKind.CUSTOM_CONNECTION,
          connectionType: "LINK",
          source: 1,
          target: 500,
        },
      ],
    } as unknown as OntoverseGraphData;

    expect(
      collectItemConnections(collectionNode, collectionGraph, richNodes),
    ).toEqual([
      expect.objectContaining({
        connectionType: "LINK",
        direction: "incoming",
        otherNodeId: 1,
      }),
    ]);
  });

  it("does not treat an item whose itemID matches a collection node id as a clone", () => {
    const collectionNode = {
      id: 42,
      typeNumber: NodeKind.Collection,
      props: {},
    } as unknown as GraphNodeType;
    // richNodes has item/clone nodes carrying itemID 42; none of them belong to
    // this collection, so its edges must not be attributed to the collection.
    expect(collectItemConnections(collectionNode, graph, richNodes)).toEqual([]);
  });
});

describe("collectCollectionDetailFields", () => {
  function branch(
    data: Partial<GraphNodeType> & { id: number },
    extras: {
      parent?: BranchNodeByD3<unknown, unknown>;
      children?: BranchNodeByD3<unknown, unknown>[];
    } = {},
  ): BranchNodeByD3<unknown, unknown> {
    return {
      data: {
        typeNumber: NodeKind.Collection,
        graphLevel: -1,
        title: "",
        label: "",
        props: {},
        ...data,
      },
      parent: extras.parent,
      children: extras.children ?? [],
    } as unknown as BranchNodeByD3<unknown, unknown>;
  }

  it("lists collection props, parent, level, nested collections, and members", () => {
    const parent = branch({ id: 1, title: "Europe", graphLevel: 0 });
    const memberA = branch({
      id: 11,
      typeNumber: NodeKind.Item,
      title: "Pia",
      props: { itemID: 11 },
    });
    const memberB = branch({
      id: 12,
      typeNumber: NodeKind.Item,
      title: "Thorsten",
      props: { itemID: 12 },
    });
    const nested = branch({ id: 3, title: "Radiology", graphLevel: 2 }, {
      children: [memberB],
    });
    const collection = branch(
      {
        id: 2,
        title: "Central Library Branch",
        graphLevel: 1,
        props: { collectionID: "clb", collectionName: "Central Library Branch" },
      },
      { parent, children: [nested, memberA] },
    );

    expect(collectCollectionDetailFields(collection)).toEqual([
      { label: "Collection ID", value: "clb" },
      { label: "Parent", value: "Europe" },
      { label: "Level", value: "1" },
      { label: "Nested collections", value: "1" },
      { label: "Members", value: "2" },
    ]);
  });

  it("omits empty structural fields and the title prop", () => {
    const collection = branch({
      id: 9,
      title: "Empty",
      graphLevel: -1,
      props: { collectionName: "Empty" },
    });
    expect(collectCollectionDetailFields(collection)).toEqual([]);
  });
});
