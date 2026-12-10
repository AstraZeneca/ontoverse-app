import {
  BranchNodeByD3,
  EdgeKind,
  GraphNodeType,
  NodeKind,
  TreeNode,
} from "@/model/GraphDataModel";
import { AppGraphData, AppItemProps } from "@/lib/items/app-types";

/**
 * Framework-free data layer for the generic geo map (`LeafMap`). These helpers
 * are domain-neutral: they collect items under a named topic, index/resolve
 * markers by id, and derive drawable custom-connection pairs. Projecting items
 * to real lat/lng coordinates is app-specific and lives in the host app (the
 * `resolveMarkers` prop passed to `<LeafMap>`).
 */

/** Neo4j integers and string ids are normalised to a finite number for map math. */
export function normalizeItemId(value: unknown, fallback: number): number {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }
  if (
    value &&
    typeof value === "object" &&
    "low" in value &&
    typeof (value as { low: unknown }).low === "number"
  ) {
    return (value as { low: number }).low;
  }
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (/^\d+$/.test(trimmed)) {
      const parsed = Number.parseInt(trimmed, 10);
      if (Number.isFinite(parsed)) return parsed;
    }
  }
  return fallback;
}

function normalizeTopicTitle(title: string): string {
  return title
    .trim()
    .toLowerCase()
    .replace(/^\d+\.\s*/, "");
}

function titleMatchesTopic(nodeTitle: string, want: string): boolean {
  const a = normalizeTopicTitle(nodeTitle);
  const b = normalizeTopicTitle(want);
  return a === b || a.includes(b) || b.includes(a);
}

/**
 * A point placed on the geo map. `lat`/`lng` are supplied by the host app's
 * projection; `city`/`hospital` are optional free-form caption lines shown in
 * the marker popup.
 */
export type GeoMapMarker = {
  lat: number;
  lng: number;
  id: number;
  itemID: number;
  title: string;
  label: string;
  city?: string;
  hospital?: string;
};

export type GeoMapDirectedConnection = {
  sourceId: number;
  targetId: number;
};

export type GeoMapMarkerIndex = {
  byNodeId: Map<number, GeoMapMarker>;
  byItemId: Map<number, GeoMapMarker>;
};

export function buildGeoMarkerIndex(
  markers: GeoMapMarker[],
): GeoMapMarkerIndex {
  const byNodeId = new Map<number, GeoMapMarker>();
  const byItemId = new Map<number, GeoMapMarker>();
  for (const marker of markers) {
    byNodeId.set(marker.id, marker);
    if (!byItemId.has(marker.itemID)) {
      byItemId.set(marker.itemID, marker);
    }
  }
  return { byNodeId, byItemId };
}

/** Map a graph node id to the marker shown on the map (handles clone vs item id). */
export function resolveGeoMarker(
  nodeId: number,
  index: GeoMapMarkerIndex,
  graphData: AppGraphData | null,
): GeoMapMarker | undefined {
  const direct = index.byNodeId.get(nodeId);
  if (direct) return direct;

  if (!graphData) return undefined;
  const node = findItemTypeById(graphData, nodeId);
  if (!node) return undefined;
  const itemID = normalizeItemId(node.props?.itemID, node.id);
  return index.byItemId.get(itemID);
}

function resolveGeoMapConnectionPair(
  sourceId: number,
  targetId: number,
  graphData: AppGraphData | null,
  index: GeoMapMarkerIndex,
): GeoMapDirectedConnection | null {
  const source = resolveGeoMarker(sourceId, index, graphData);
  const target = resolveGeoMarker(targetId, index, graphData);
  if (!source || !target) return null;
  return { sourceId: source.id, targetId: target.id };
}

/** Custom-connection edges that can be drawn between current map markers. */
export function collectGeoMapConnections(
  graphData: AppGraphData | null,
  markers: GeoMapMarker[],
): GeoMapDirectedConnection[] {
  if (!graphData || markers.length === 0) return [];

  const index = buildGeoMarkerIndex(markers);
  const rawPairs: Array<{ sourceId: number; targetId: number }> = [];
  const seenRaw = new Set<string>();

  const addRaw = (sourceId: number, targetId: number) => {
    if (!Number.isFinite(sourceId) || !Number.isFinite(targetId)) return;
    const key = `${sourceId}->${targetId}`;
    if (seenRaw.has(key)) return;
    seenRaw.add(key);
    rawPairs.push({ sourceId, targetId });
  };

  for (const e of graphData.edgesToSend ?? []) {
    if (e.type !== EdgeKind.CUSTOM_CONNECTION) continue;
    const ends = getNumericEdgeEndpoints(e);
    if (ends) addRaw(ends.source, ends.target);
  }

  for (const e of graphData.edges ?? []) {
    if (e.type !== EdgeKind.CUSTOM_CONNECTION) continue;
    if (typeof e.source === "number" || typeof e.target === "number") continue;
    addRaw(e.source?.data?.id, e.target?.data?.id);
  }

  const out: GeoMapDirectedConnection[] = [];
  const seenResolved = new Set<string>();
  for (const { sourceId, targetId } of rawPairs) {
    const resolved = resolveGeoMapConnectionPair(
      sourceId,
      targetId,
      graphData,
      index,
    );
    if (!resolved) continue;
    const key = `${resolved.sourceId}->${resolved.targetId}`;
    if (seenResolved.has(key)) continue;
    seenResolved.add(key);
    out.push(resolved);
  }
  return out;
}

function findTreeNodeById(root: TreeNode | undefined | null, id: number): TreeNode | null {
  if (!root) return null;
  const q: TreeNode[] = [root];
  while (q.length) {
    const n = q.shift()!;
    if (n.id === id) return n;
    for (const c of n.children ?? []) {
      q.push(c as TreeNode);
    }
  }
  return null;
}

function findTopicByTitle(
  root: BranchNodeByD3,
  title: string,
): BranchNodeByD3 | null {
  const queue: BranchNodeByD3[] = [root];
  while (queue.length) {
    const n = queue.shift()!;
    if (
      n.data.typeNumber === NodeKind.Collection &&
      n.data.title &&
      titleMatchesTopic(n.data.title, title)
    ) {
      return n;
    }
    n.children?.forEach((c) => queue.push(c));
  }
  return null;
}

function findTreeTopicByTitle(
  root: TreeNode,
  title: string,
): TreeNode | null {
  const queue: TreeNode[] = [root];
  while (queue.length) {
    const n = queue.shift()!;
    if (
      n.typeNumber === NodeKind.Collection &&
      n.title &&
      titleMatchesTopic(n.title, title)
    ) {
      return n;
    }
    n.children?.forEach((c) => {
      if ((c as TreeNode).typeNumber === NodeKind.Collection) {
        queue.push(c as TreeNode);
      }
    });
  }
  return null;
}

function collectTopicIdsInSubtree(topic: TreeNode): Set<number> {
  const ids = new Set<number>();
  const walk = (n: TreeNode) => {
    ids.add(n.id);
    n.children?.forEach((c) => {
      const ch = c as TreeNode;
      if (ch.typeNumber === NodeKind.Collection) {
        walk(ch);
      }
    });
  };
  walk(topic);
  return ids;
}

function collectTopicIdsViaParentOf(
  rootTopicId: number,
  edges: Array<{ type: string; source: number; target: number }>,
): Set<number> {
  const childrenByParent = new Map<number, number[]>();
  for (const e of edges) {
    if (e.type !== EdgeKind.HIERARCHY) continue;
    const p = Number(e.source);
    const c = Number(e.target);
    if (!Number.isFinite(p) || !Number.isFinite(c)) continue;
    if (!childrenByParent.has(p)) childrenByParent.set(p, []);
    childrenByParent.get(p)!.push(c);
  }
  const ids = new Set<number>([rootTopicId]);
  const stack = [rootTopicId];
  while (stack.length) {
    const cur = stack.pop()!;
    for (const ch of childrenByParent.get(cur) ?? []) {
      if (!ids.has(ch)) {
        ids.add(ch);
        stack.push(ch);
      }
    }
  }
  return ids;
}

function isLayoutNode(n: unknown): n is BranchNodeByD3 {
  return (
    typeof n === "object" &&
    n !== null &&
    "data" in n &&
    typeof (n as BranchNodeByD3).data?.id === "number"
  );
}

function findCollectionByTopicTitle(
  collections: AppGraphData["collectionNodes"],
  topicTitle: string,
) {
  const normalized = normalizeTopicTitle(topicTitle);
  const matches = (collections ?? []).filter(
    (t) =>
      t.typeNumber === NodeKind.Collection &&
      t.title &&
      titleMatchesTopic(String(t.title), topicTitle),
  );
  if (!matches.length) return undefined;

  const exact = matches.find(
    (t) => normalizeTopicTitle(String(t.title)) === normalized,
  );
  if (exact) return exact;

  // Prefer the deepest / most specific collection.
  return [...matches].sort(
    (a, b) =>
      (b.graphLevel - a.graphLevel) ||
      String(a.title).length - String(b.title).length,
  )[0];
}

function resolveTopicIds(graphData: AppGraphData, topicTitle: string): Set<number> {
  const fromFlat = findCollectionByTopicTitle(
    graphData.collectionNodes,
    topicTitle,
  );

  let topicId: number | null = fromFlat?.id ?? null;
  if (topicId === null && graphData.treeNode) {
    const fromTree = findTreeTopicByTitle(graphData.treeNode, topicTitle);
    if (fromTree) topicId = fromTree.id;
  }

  if (topicId === null) return new Set();

  if (graphData.treeNode) {
    const subtree = findTreeNodeById(graphData.treeNode, topicId);
    if (subtree) {
      return collectTopicIdsInSubtree(subtree);
    }
  }

  const edgeList = graphData.edgesToSend ?? [];
  if (edgeList.length > 0) {
    return collectTopicIdsViaParentOf(topicId, edgeList);
  }

  return new Set([topicId]);
}

function findItemTypeById(
  graphData: AppGraphData,
  id: number,
): GraphNodeType<AppItemProps> | null {
  return (
    graphData.itemNodes?.find((p) => p.id === id) ??
    graphData.cloneNodes?.find((p) => p.id === id) ??
    null
  );
}

function getNumericEdgeEndpoints(e: {
  source: unknown;
  target: unknown;
}): { source: number; target: number } | null {
  const s =
    typeof e.source === "number"
      ? e.source
      : typeof e.source === "object" &&
          e.source !== null &&
          "id" in e.source &&
          typeof (e.source as { id: unknown }).id === "number"
        ? (e.source as { id: number }).id
        : NaN;
  const t =
    typeof e.target === "number"
      ? e.target
      : typeof e.target === "object" &&
          e.target !== null &&
          "id" in e.target &&
          typeof (e.target as { id: unknown }).id === "number"
        ? (e.target as { id: number }).id
        : NaN;
  if (!Number.isFinite(s) || !Number.isFinite(t)) return null;
  return { source: s, target: t };
}

/** Minimal D3 node so app projection can run before the pack layout is ready. */
function stubBranchFromItem(
  p: GraphNodeType<AppItemProps>,
  slot: number,
  gridCols: number,
): BranchNodeByD3 {
  const row = Math.floor(slot / gridCols);
  const col = slot % gridCols;
  return {
    x: col,
    y: row,
    data: p as BranchNodeByD3["data"],
    depth: 0,
    height: 0,
    parent: null as unknown as BranchNodeByD3,
    children: [],
    r: 1,
    value: 1,
    lastSelected: false,
    selected: false,
  } as unknown as BranchNodeByD3;
}

/**
 * Items for a named topic using numeric membership edges (`edgesToSend`) plus
 * layout nodes from the store. Works as soon as `graphData` is loaded; stubs use
 * graph node metadata if the pack layout is not available yet.
 */
export function collectTopicItemsFromGraph(
  graphData: AppGraphData | null,
  topicTitle: string,
  richNodes: BranchNodeByD3[] = [],
): BranchNodeByD3[] {
  if (!graphData) return [];

  const topicIds = resolveTopicIds(graphData, topicTitle);
  if (topicIds.size === 0) return [];

  const nodeById = new Map<number, BranchNodeByD3>();
  for (const n of richNodes) {
    nodeById.set(n.data.id, n);
  }

  const items: BranchNodeByD3[] = [];
  const seenItem = new Set<number>();
  let stubSlot = 0;
  const gridCols = 24;

  const addItemForSourceId = (sourceId: number) => {
    const layout = nodeById.get(sourceId);
    if (layout) {
      const typ = layout.data.typeNumber;
      if (typ !== NodeKind.Item && typ !== NodeKind.Clone) return;
      const itemID = normalizeItemId(
        (layout.data.props as AppItemProps | undefined)?.itemID,
        layout.data.id,
      );
      if (seenItem.has(itemID)) return;
      seenItem.add(itemID);
      items.push(layout);
      return;
    }

    const p = findItemTypeById(graphData, sourceId);
    if (!p) return;
    if (p.typeNumber !== NodeKind.Item && p.typeNumber !== NodeKind.Clone) {
      return;
    }
    const itemID = normalizeItemId(p.props?.itemID, p.id);
    if (seenItem.has(itemID)) return;
    seenItem.add(itemID);
    items.push(stubBranchFromItem(p, stubSlot, gridCols));
    stubSlot += 1;
  };

  const numericList = graphData.edgesToSend ?? [];
  for (const e of numericList) {
    if (e.type !== EdgeKind.MEMBERSHIP) continue;
    const ends = getNumericEdgeEndpoints(e);
    if (!ends) continue;
    if (!topicIds.has(ends.target)) continue;
    addItemForSourceId(ends.source);
  }

  if (items.length === 0 && graphData.edges?.length) {
    for (const e of graphData.edges) {
      if (e.type !== EdgeKind.MEMBERSHIP) continue;
      if (!isLayoutNode(e.source) || !isLayoutNode(e.target)) continue;
      if (!topicIds.has(e.target.data.id)) continue;
      addItemForSourceId(e.source.data.id);
    }
  }

  return items;
}

function collectItemNodesUnder(node: BranchNodeByD3, out: BranchNodeByD3[]) {
  if (
    node.data.typeNumber === NodeKind.Item ||
    node.data.typeNumber === NodeKind.Clone
  ) {
    out.push(node);
    return;
  }
  node.children?.forEach((c) => collectItemNodesUnder(c, out));
}

/** Items under the given topic in the hierarchy, one entry per unique itemID. */
export function collectTopicItems(
  allNodes: BranchNodeByD3[],
  topicTitle: string,
): BranchNodeByD3[] {
  const root = allNodes.find((n) => n.parent == null || n.depth === 0);
  if (!root) return [];

  const topic = findTopicByTitle(root, topicTitle);
  if (!topic) return [];

  const out: BranchNodeByD3[] = [];
  collectItemNodesUnder(topic, out);

  const seen = new Set<number>();
  return out.filter((p) => {
    const itemID = normalizeItemId((p.data.props as AppItemProps | undefined)?.itemID, p.data.id);
    if (seen.has(itemID)) return false;
    seen.add(itemID);
    return true;
  });
}
