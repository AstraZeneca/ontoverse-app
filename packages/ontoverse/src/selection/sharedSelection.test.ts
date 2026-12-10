import { describe, it, expect } from "vitest";
import {
  createInitialSharedSelection,
  sharedSelectionReducer,
  SelectionSource,
  connectionKey,
  createEmptyGraphSelectionIndex,
  buildGraphSelectionIndex,
  resolveSelectedCloneNodeIds,
  resolveSelectedCollectionNodeIds,
  resolveSelectedEdgeId,
  type GraphSelectionIndex,
  type SharedSelection,
} from "./sharedSelection";

const init = () => createInitialSharedSelection();

describe("sharedSelectionReducer - items", () => {
  it("selects a single item and records lastSelected", () => {
    const s = sharedSelectionReducer(init(), {
      type: "TOGGLE_ITEM",
      itemId: 10,
      source: SelectionSource.GRAPH,
    });
    expect(s.itemIds).toEqual([10]);
    expect(s.lastSelected).toEqual({ kind: "item", itemId: 10 });
    expect(s.connection).toBeUndefined();
  });

  it("single-select replaces the previous item selection", () => {
    let s = sharedSelectionReducer(init(), { type: "TOGGLE_ITEM", itemId: 10 });
    s = sharedSelectionReducer(s, { type: "TOGGLE_ITEM", itemId: 20 });
    expect(s.itemIds).toEqual([20]);
  });

  it("multi-select accumulates unique item ids", () => {
    let s = sharedSelectionReducer(init(), { type: "TOGGLE_ITEM", itemId: 10, multiSelect: true });
    s = sharedSelectionReducer(s, { type: "TOGGLE_ITEM", itemId: 20, multiSelect: true });
    s = sharedSelectionReducer(s, { type: "TOGGLE_ITEM", itemId: 20, multiSelect: true }); // toggle off
    expect(s.itemIds).toEqual([10]);
  });

  it("deselecting the last-selected item moves lastSelected to the remaining one", () => {
    let s = sharedSelectionReducer(init(), { type: "TOGGLE_ITEM", itemId: 10, multiSelect: true });
    s = sharedSelectionReducer(s, { type: "TOGGLE_ITEM", itemId: 20, multiSelect: true });
    s = sharedSelectionReducer(s, { type: "TOGGLE_ITEM", itemId: 20, multiSelect: true });
    expect(s.lastSelected).toEqual({ kind: "item", itemId: 10 });
  });

  it("carries origin hints (view-only) on lastSelected", () => {
    const s = sharedSelectionReducer(init(), {
      type: "TOGGLE_ITEM",
      itemId: 10,
      origin: { originGraphId: "a", originNodeId: 999 },
    });
    expect(s.lastSelected).toMatchObject({
      kind: "item",
      itemId: 10,
      originGraphId: "a",
      originNodeId: 999,
    });
  });

  it("forceSelect with FILTER source keeps lastSelected so the map can zoom", () => {
    let s = sharedSelectionReducer(init(), { type: "TOGGLE_ITEM", itemId: 10 });
    s = sharedSelectionReducer(s, {
      type: "TOGGLE_CONNECTION",
      connection: { connectionType: "LINK", sourceId: 10, targetId: 20 },
      preserveEntitySelection: true,
    });
    s = sharedSelectionReducer(s, {
      type: "TOGGLE_ITEM",
      itemId: 20,
      forceSelect: true,
      source: SelectionSource.FILTER,
    });
    expect(s.itemIds).toEqual([20]);
    expect(s.connection).toBeUndefined();
    expect(s.lastSelected).toEqual({ kind: "item", itemId: 20 });
    expect(s.selectionSource).toBe(SelectionSource.FILTER);
  });

  it("forceSelect keeps an already-selected item and clears a connection", () => {
    let s = sharedSelectionReducer(init(), { type: "TOGGLE_ITEM", itemId: 10 });
    s = sharedSelectionReducer(s, {
      type: "TOGGLE_CONNECTION",
      connection: { connectionType: "LINK", sourceId: 10, targetId: 20 },
      preserveEntitySelection: true,
    });
    s = sharedSelectionReducer(s, { type: "TOGGLE_ITEM", itemId: 10, forceSelect: true });
    expect(s.itemIds).toEqual([10]);
    expect(s.connection).toBeUndefined();
    expect(s.lastSelected).toEqual({ kind: "item", itemId: 10 });
  });
});

describe("sharedSelectionReducer - collections", () => {
  it("selects a collection distinct from item selection", () => {
    let s = sharedSelectionReducer(init(), { type: "TOGGLE_ITEM", itemId: 10, multiSelect: true });
    s = sharedSelectionReducer(s, { type: "TOGGLE_COLLECTION", collectionId: 5, multiSelect: true });
    expect(s.itemIds).toEqual([10]);
    expect(s.collectionIds).toEqual([5]);
  });

  it("single-select collection clears items", () => {
    let s = sharedSelectionReducer(init(), { type: "TOGGLE_ITEM", itemId: 10 });
    s = sharedSelectionReducer(s, { type: "TOGGLE_COLLECTION", collectionId: 5 });
    expect(s.itemIds).toEqual([]);
    expect(s.collectionIds).toEqual([5]);
  });

  it("toggles a collection off", () => {
    let s = sharedSelectionReducer(init(), { type: "TOGGLE_COLLECTION", collectionId: 5 });
    s = sharedSelectionReducer(s, { type: "TOGGLE_COLLECTION", collectionId: 5 });
    expect(s.collectionIds).toEqual([]);
    expect(s.lastSelected).toBeUndefined();
  });

  it("replaces the previous collection, also in multi-select", () => {
    let s = sharedSelectionReducer(init(), { type: "TOGGLE_COLLECTION", collectionId: 5 });
    s = sharedSelectionReducer(s, { type: "TOGGLE_COLLECTION", collectionId: 6, multiSelect: true });
    expect(s.collectionIds).toEqual([6]);
    expect(s.lastSelected).toMatchObject({ kind: "collection", collectionId: 6 });
  });

  it("forceSelect keeps an already-selected collection and clears a connection", () => {
    let s = sharedSelectionReducer(init(), { type: "TOGGLE_COLLECTION", collectionId: 5 });
    s = sharedSelectionReducer(s, {
      type: "TOGGLE_CONNECTION",
      connection: { connectionType: "LINK", sourceId: 5, targetId: 20 },
      preserveEntitySelection: true,
    });
    s = sharedSelectionReducer(s, {
      type: "TOGGLE_COLLECTION",
      collectionId: 5,
      forceSelect: true,
    });
    expect(s.collectionIds).toEqual([5]);
    expect(s.connection).toBeUndefined();
    expect(s.lastSelected).toMatchObject({ kind: "collection", collectionId: 5 });
  });
});

describe("sharedSelectionReducer - connections", () => {
  const conn = { connectionType: "LINK", sourceId: 1, targetId: 2 };

  it("selects a connection using id-based identity (no edgeId)", () => {
    const s = sharedSelectionReducer(init(), { type: "TOGGLE_CONNECTION", connection: conn });
    expect(s.connection).toEqual(conn);
    expect(s.lastSelected).toEqual({ kind: "connection", ...conn });
    expect("edgeId" in (s.connection as object)).toBe(false);
  });

  it("toggles the same connection off", () => {
    let s = sharedSelectionReducer(init(), { type: "TOGGLE_CONNECTION", connection: conn });
    s = sharedSelectionReducer(s, { type: "TOGGLE_CONNECTION", connection: { ...conn } });
    expect(s.connection).toBeUndefined();
  });

  it("clears entity selection unless preserveEntitySelection", () => {
    let s = sharedSelectionReducer(init(), { type: "TOGGLE_ITEM", itemId: 10 });
    const cleared = sharedSelectionReducer(s, { type: "TOGGLE_CONNECTION", connection: conn });
    expect(cleared.itemIds).toEqual([]);

    const preserved = sharedSelectionReducer(s, {
      type: "TOGGLE_CONNECTION",
      connection: conn,
      preserveEntitySelection: true,
    });
    expect(preserved.itemIds).toEqual([10]);
  });

  it("distinguishes connections of different type between the same pair", () => {
    let s = sharedSelectionReducer(init(), {
      type: "TOGGLE_CONNECTION",
      connection: { connectionType: "LINK", sourceId: 1, targetId: 2 },
    });
    // A different type between same pair is NOT the same connection -> selects it.
    s = sharedSelectionReducer(s, {
      type: "TOGGLE_CONNECTION",
      connection: { connectionType: "CITES", sourceId: 1, targetId: 2 },
    });
    expect(s.connection?.connectionType).toBe("CITES");
  });
});

describe("sharedSelectionReducer - clear", () => {
  it("clears all selection state", () => {
    let s = sharedSelectionReducer(init(), { type: "TOGGLE_ITEM", itemId: 10, multiSelect: true });
    s = sharedSelectionReducer(s, { type: "TOGGLE_COLLECTION", collectionId: 5, multiSelect: true });
    s = sharedSelectionReducer(s, { type: "CLEAR" });
    expect(s).toEqual(createInitialSharedSelection());
  });
});

describe("connectionKey", () => {
  it("is stable and type+pair specific", () => {
    expect(connectionKey({ connectionType: "LINK", sourceId: 1, targetId: 2 })).toBe("LINK:1->2");
    expect(connectionKey({ connectionType: "LINK", sourceId: 2, targetId: 1 })).toBe("LINK:2->1");
  });
});

describe("cross-graph resolution (shared selection reflected per graph)", () => {
  // Same dataset (items 10, 20), but each graph has its OWN local clone node ids.
  const graphA: GraphSelectionIndex = {
    ...createEmptyGraphSelectionIndex(),
    cloneNodeIdsByItemId: new Map([
      [10, [100, 101]], // item 10 has two clones in graph A
      [20, [200]],
    ]),
    nodeIdByCollectionId: new Map([[5, 500]]),
    edgeIdByConnectionKey: new Map([["LINK:1->2", 900]]),
  };
  const graphB: GraphSelectionIndex = {
    ...createEmptyGraphSelectionIndex(),
    cloneNodeIdsByItemId: new Map([
      [10, [10010, 10011, 10012]], // same item, three different local clones in graph B
      [20, [20020]],
    ]),
    nodeIdByCollectionId: new Map([[5, 55500]]),
    edgeIdByConnectionKey: new Map([["LINK:1->2", 99900]]),
  };

  it("selecting a clone in graph A highlights ALL corresponding clones in graph B", () => {
    // User clicks a specific clone (node 101) of item 10 in graph A.
    const selection: SharedSelection = sharedSelectionReducer(init(), {
      type: "TOGGLE_ITEM",
      itemId: 10,
      origin: { originGraphId: "a", originNodeId: 101 },
    });

    // Graph A resolves to its own clones; graph B resolves the SAME item id to ITS clones.
    expect(resolveSelectedCloneNodeIds(graphA, selection)).toEqual([100, 101]);
    expect(resolveSelectedCloneNodeIds(graphB, selection)).toEqual([10010, 10011, 10012]);
  });

  it("resolves collections and connections per graph", () => {
    let selection = sharedSelectionReducer(init(), { type: "TOGGLE_COLLECTION", collectionId: 5 });
    expect(resolveSelectedCollectionNodeIds(graphA, selection)).toEqual([500]);
    expect(resolveSelectedCollectionNodeIds(graphB, selection)).toEqual([55500]);

    selection = sharedSelectionReducer(init(), {
      type: "TOGGLE_CONNECTION",
      connection: { connectionType: "LINK", sourceId: 1, targetId: 2 },
    });
    expect(resolveSelectedEdgeId(graphA, selection)).toBe(900);
    expect(resolveSelectedEdgeId(graphB, selection)).toBe(99900);
  });

  it("selection is independent of any single graph (survives graph unmount)", () => {
    const selection = sharedSelectionReducer(init(), { type: "TOGGLE_ITEM", itemId: 20 });
    // 'Unmount' graph A by dropping its index; selection + graph B resolution still work.
    expect(resolveSelectedCloneNodeIds(graphB, selection)).toEqual([20020]);
    expect(selection.itemIds).toEqual([20]);
  });
});

describe("buildGraphSelectionIndex", () => {
  it("groups clone node ids by canonical item id and indexes collections + edges", () => {
    const index = buildGraphSelectionIndex({
      itemNodes: [
        { id: 100, itemId: 10 },
        { id: 101, itemId: 10 }, // second clone of item 10
        { id: 200, itemId: 20 },
        { id: 300 }, // no itemId -> falls back to its own id
      ],
      collectionNodes: [{ id: 5 }, { id: 6 }],
      edges: [
        { id: 900, connectionType: "LINK", sourceId: 1, targetId: 2 },
        { id: 901, connectionType: "CITES", sourceId: 1, targetId: 2 },
      ],
    });

    expect(index.cloneNodeIdsByItemId.get(10)).toEqual([100, 101]);
    expect(index.cloneNodeIdsByItemId.get(20)).toEqual([200]);
    expect(index.cloneNodeIdsByItemId.get(300)).toEqual([300]);
    expect(index.nodeIdByCollectionId.get(5)).toBe(5);
    expect(index.edgeIdByConnectionKey.get(connectionKey({ connectionType: "LINK", sourceId: 1, targetId: 2 }))).toBe(900);
    expect(index.edgeIdByConnectionKey.get(connectionKey({ connectionType: "CITES", sourceId: 1, targetId: 2 }))).toBe(901);
  });

  it("produces an index usable by resolvers end to end", () => {
    const index = buildGraphSelectionIndex({
      itemNodes: [
        { id: 100, itemId: 10 },
        { id: 101, itemId: 10 },
      ],
      collectionNodes: [{ id: 5 }],
      edges: [{ id: 900, connectionType: "LINK", sourceId: 1, targetId: 2 }],
    });
    const selection = sharedSelectionReducer(init(), { type: "TOGGLE_ITEM", itemId: 10 });
    expect(resolveSelectedCloneNodeIds(index, selection)).toEqual([100, 101]);
  });
});
