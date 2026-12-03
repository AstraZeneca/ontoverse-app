/**
 * App-global, id-based shared selection.
 *
 * This model is deliberately free of any graph-local object (`BranchNodeByD3`,
 * D3 edges, SVG selections). It is shared across every graph and visual
 * component; each consumer resolves the ids to its own representation via a
 * per-graph {@link GraphSelectionIndex}. This is what makes cross-graph
 * selection possible (selecting in graph A reflects in graph B, maps, tree,
 * filter, and details).
 *
 * Invariant (v1): all graphs on a page are different representations of the
 * SAME dataset, so raw item/collection ids are directly comparable across
 * graphs. If different datasets per graph are ever needed, add a `datasetId`
 * to {@link EntityRef}/{@link SharedSelection} and scope the resolver by it.
 */

export enum SelectionSource {
  FILTER = "filter",
  GRAPH = "graph",
  TREE = "tree",
  MAP = "map",
}

/** Discriminated reference to a selectable entity. No graph-local objects. */
export type EntityRef =
  | { kind: "item"; itemId: number }
  | { kind: "collection"; collectionId: number }
  | {
      kind: "connection";
      connectionType: string;
      sourceId: number;
      targetId: number;
    };

/**
 * Canonical connection identity. `edgeId`/`clientEdgeId` (graph-local, ephemeral)
 * is intentionally NOT part of identity. Identity is the ordered pair + type.
 */
export interface ConnectionSelection {
  connectionType: string;
  sourceId: number;
  targetId: number;
}

export interface SharedSelection {
  /** Canonical item ids (props.itemID, fallback node id). */
  itemIds: number[];
  /**
   * Canonical collection ids. Highlight/details only (see AppShell
   * activeCollectionFilterId for list filtering). At most one entry: selecting
   * a collection always deselects the previous one, even in multi-select.
   */
  collectionIds: number[];
  /** At most one selected connection. */
  connection?: ConnectionSelection;
  /**
   * The most recent selection, id-based, with optional non-authoritative view
   * hints (the exact clone/graph the user clicked) for zoom/scroll behavior.
   */
  lastSelected?: EntityRef & {
    originGraphId?: string;
    originNodeId?: number;
  };
  selectionSource: SelectionSource;
}

export const createInitialSharedSelection = (): SharedSelection => ({
  itemIds: [],
  collectionIds: [],
  connection: undefined,
  lastSelected: undefined,
  selectionSource: SelectionSource.FILTER,
});

/** Stable string key for a connection, used to index/compare edges. */
export function connectionKey(c: ConnectionSelection): string {
  return `${c.connectionType}:${c.sourceId}->${c.targetId}`;
}

export function sameConnection(
  a: ConnectionSelection | undefined,
  b: ConnectionSelection | undefined,
): boolean {
  if (!a || !b) return false;
  return (
    a.connectionType === b.connectionType &&
    a.sourceId === b.sourceId &&
    a.targetId === b.targetId
  );
}

type OriginHint = { originGraphId?: string; originNodeId?: number };

export type SharedSelectionAction =
  | {
      type: "TOGGLE_ITEM";
      itemId: number;
      source?: SelectionSource;
      multiSelect?: boolean;
      origin?: OriginHint;
      /**
       * Always leave the item selected (used by navigation chips). Without this,
       * clicking an already-selected item would toggle it off.
       */
      forceSelect?: boolean;
    }
  | {
      type: "TOGGLE_COLLECTION";
      collectionId: number;
      source?: SelectionSource;
      multiSelect?: boolean;
      origin?: OriginHint;
      /** Always leave the collection selected (used by navigation chips). */
      forceSelect?: boolean;
    }
  | {
      type: "TOGGLE_CONNECTION";
      connection: ConnectionSelection;
      source?: SelectionSource;
      /** Keep the current item/collection selection (e.g. side-panel connection list). */
      preserveEntitySelection?: boolean;
    }
  | { type: "CLEAR" };

function without<T>(arr: T[], value: T): T[] {
  return arr.filter((v) => v !== value);
}

function withUnique<T>(arr: T[], value: T): T[] {
  return arr.includes(value) ? arr : [...arr, value];
}

/**
 * Pure, id-based selection reducer shared by every graph and visual component.
 * Single-select replaces; multi-select accumulates items (collections stay
 * exclusive). Toggling an already-selected entity removes it.
 */
export function sharedSelectionReducer(
  state: SharedSelection,
  action: SharedSelectionAction,
): SharedSelection {
  switch (action.type) {
    case "TOGGLE_ITEM": {
      const { itemId, multiSelect = false, origin, forceSelect } = action;
      const source = action.source ?? SelectionSource.GRAPH;
      const alreadySelected = state.itemIds.includes(itemId);

      if (alreadySelected && !forceSelect) {
        const itemIds = without(state.itemIds, itemId);
        const wasLast =
          state.lastSelected?.kind === "item" &&
          state.lastSelected.itemId === itemId;
        return {
          ...state,
          itemIds,
          connection: undefined,
          lastSelected: wasLast
            ? itemIds.length > 0
              ? { kind: "item", itemId: itemIds[itemIds.length - 1] }
              : undefined
            : state.lastSelected,
          selectionSource: source,
        };
      }

      return {
        ...state,
        itemIds: multiSelect ? withUnique(state.itemIds, itemId) : [itemId],
        collectionIds: multiSelect ? state.collectionIds : [],
        connection: undefined,
        lastSelected: { kind: "item", itemId, ...origin },
        selectionSource: source,
      };
    }

    case "TOGGLE_COLLECTION": {
      const { collectionId, multiSelect = false, origin, forceSelect } = action;
      const source = action.source ?? SelectionSource.GRAPH;
      const alreadySelected = state.collectionIds.includes(collectionId);

      if (alreadySelected && !forceSelect) {
        const collectionIds = without(state.collectionIds, collectionId);
        const wasLast =
          state.lastSelected?.kind === "collection" &&
          state.lastSelected.collectionId === collectionId;
        return {
          ...state,
          collectionIds,
          connection: undefined,
          lastSelected: wasLast
            ? collectionIds.length > 0
              ? {
                  kind: "collection",
                  collectionId: collectionIds[collectionIds.length - 1],
                }
              : undefined
            : state.lastSelected,
          selectionSource: source,
        };
      }

      return {
        ...state,
        // Collections are mutually exclusive: multi-select only accumulates
        // items, so a new collection always replaces the previous one.
        collectionIds: [collectionId],
        itemIds: multiSelect ? state.itemIds : [],
        connection: undefined,
        lastSelected: { kind: "collection", collectionId, ...origin },
        selectionSource: source,
      };
    }

    case "TOGGLE_CONNECTION": {
      const { connection, preserveEntitySelection } = action;
      const source = action.source ?? SelectionSource.GRAPH;

      if (sameConnection(state.connection, connection)) {
        return { ...state, connection: undefined };
      }

      const base = preserveEntitySelection
        ? state
        : { ...state, itemIds: [], collectionIds: [] };

      return {
        ...base,
        connection,
        lastSelected: { kind: "connection", ...connection },
        selectionSource: source,
      };
    }

    case "CLEAR":
      return createInitialSharedSelection();

    default:
      return state;
  }
}

/**
 * Per-graph resolver index. Built by each `GraphRuntime` when it ingests graph
 * data. Maps canonical ids to that graph's own local node/edge identifiers.
 * Purely id-based so it is testable without D3/DOM.
 */
export interface GraphSelectionIndex {
  /** itemId -> local clone node ids in THIS graph. */
  cloneNodeIdsByItemId: Map<number, number[]>;
  /** collectionId -> local node id in THIS graph. */
  nodeIdByCollectionId: Map<number, number>;
  /** connectionKey -> local edge id in THIS graph. */
  edgeIdByConnectionKey: Map<string, number>;
}

export function createEmptyGraphSelectionIndex(): GraphSelectionIndex {
  return {
    cloneNodeIdsByItemId: new Map(),
    nodeIdByCollectionId: new Map(),
    edgeIdByConnectionKey: new Map(),
  };
}

/** Minimal node/edge shapes needed to build a {@link GraphSelectionIndex} (no D3 dependency). */
export interface IndexableItemNode {
  /** This graph's local node id (a clone or item node id). */
  id: number;
  /** Canonical item id shared across graphs (props.itemID, fallback to id). */
  itemId?: number;
}
export interface IndexableCollectionNode {
  /** Canonical collection id (stable across graphs under the same-dataset invariant). */
  id: number;
}
export interface IndexableEdge {
  /** This graph's local edge id. */
  id: number;
  connectionType: string;
  sourceId: number;
  targetId: number;
}

/**
 * Build a per-graph resolver index from this graph's data. Pure and D3-free so
 * it is unit-testable. Callers map their `GraphData` (clone/item nodes,
 * collection nodes, edges) into the minimal shapes.
 */
export function buildGraphSelectionIndex(input: {
  itemNodes: IndexableItemNode[];
  collectionNodes: IndexableCollectionNode[];
  edges: IndexableEdge[];
}): GraphSelectionIndex {
  const index = createEmptyGraphSelectionIndex();

  for (const node of input.itemNodes) {
    const itemId = node.itemId ?? node.id;
    const existing = index.cloneNodeIdsByItemId.get(itemId);
    if (existing) existing.push(node.id);
    else index.cloneNodeIdsByItemId.set(itemId, [node.id]);
  }

  for (const node of input.collectionNodes) {
    index.nodeIdByCollectionId.set(node.id, node.id);
  }

  for (const edge of input.edges) {
    index.edgeIdByConnectionKey.set(
      connectionKey({
        connectionType: edge.connectionType,
        sourceId: edge.sourceId,
        targetId: edge.targetId,
      }),
      edge.id,
    );
  }

  return index;
}

/** Resolve the shared selection's item ids to THIS graph's local clone node ids. */
export function resolveSelectedCloneNodeIds(
  index: GraphSelectionIndex,
  selection: SharedSelection,
): number[] {
  const result: number[] = [];
  for (const itemId of selection.itemIds) {
    const clones = index.cloneNodeIdsByItemId.get(itemId);
    if (clones) result.push(...clones);
  }
  return result;
}

/** Resolve the shared selection's collection ids to THIS graph's local node ids. */
export function resolveSelectedCollectionNodeIds(
  index: GraphSelectionIndex,
  selection: SharedSelection,
): number[] {
  const result: number[] = [];
  for (const collectionId of selection.collectionIds) {
    const nodeId = index.nodeIdByCollectionId.get(collectionId);
    if (nodeId != null) result.push(nodeId);
  }
  return result;
}

/** Resolve the shared selection's connection to THIS graph's local edge id, if present. */
export function resolveSelectedEdgeId(
  index: GraphSelectionIndex,
  selection: SharedSelection,
): number | undefined {
  if (!selection.connection) return undefined;
  return index.edgeIdByConnectionKey.get(connectionKey(selection.connection));
}
