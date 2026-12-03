import { EdgeKind, type BranchNodeByD3, type GraphData, NodeKind } from "@/model/GraphDataModel";

function endpointId(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (value && typeof value === "object" && "data" in value) {
    const id = (value as { data?: { id?: number } }).data?.id;
    return typeof id === "number" ? id : null;
  }
  return null;
}

/**
 * Which connection types the view is restricted to. A single id, several ids, or
 * nothing at all — nothing (and the empty list) means every type counts.
 */
export type ConnectionTypeFilter = string | readonly string[] | undefined;

/** What an {@link ConnectionEdgePredicate} gets to see of a custom connection. */
export interface ConnectionEdgeInfo {
  connectionType?: string;
  /** App-defined relationship properties (undefined for older or pending edges). */
  properties?: Record<string, unknown>;
  /** Created in this session and not yet reloaded from the server. */
  pending?: boolean;
}

/**
 * App-supplied extra filter on custom connections (e.g. by creator), applied
 * on top of the type filter. `null` means no extra filter.
 */
export type ConnectionEdgePredicate = (edge: ConnectionEdgeInfo) => boolean;

/** True when there is no predicate or the edge passes it. */
export function matchesConnectionEdgePredicate(
  predicate: ConnectionEdgePredicate | null | undefined,
  edge: ConnectionEdgeInfo,
): boolean {
  return !predicate || predicate(edge);
}

/**
 * True when an edge of `connectionType` belongs to the filtered view. An empty
 * filter means every type counts. An edge that does not know its own type only
 * counts in that unrestricted case — otherwise it would stay on screen when the
 * user had turned every named type off.
 */
export function matchesConnectionTypeFilter(
  filter: ConnectionTypeFilter,
  connectionType: string | undefined,
): boolean {
  if (!filter || filter.length === 0) return true;
  if (!connectionType) return false;
  return typeof filter === "string"
    ? filter === connectionType
    : filter.includes(connectionType);
}

/**
 * Whether a custom-connection line should be drawn given the current type
 * filter and the connected-only node set.
 *
 * Type membership is applied first, even when every node is shown: toggling a
 * type off must hide that type's lines, not only the nodes that have no other
 * remaining connection. Connected-only mode then also requires both ends to
 * still be in the connected set.
 */
export function isCustomConnectionEdgeVisible(
  connectionType: string | undefined,
  sourceId: number | null | undefined,
  targetId: number | null | undefined,
  showAll: boolean,
  connectedNodeIds: Set<number>,
  connectionTypes: ConnectionTypeFilter,
  edgePredicate?: ConnectionEdgePredicate | null,
  edge?: ConnectionEdgeInfo,
): boolean {
  if (!matchesConnectionTypeFilter(connectionTypes, connectionType)) {
    return false;
  }
  if (!matchesConnectionEdgePredicate(edgePredicate, edge ?? { connectionType })) {
    return false;
  }
  if (showAll) return true;
  return (
    sourceId != null &&
    targetId != null &&
    connectedNodeIds.has(sourceId) &&
    connectedNodeIds.has(targetId)
  );
}

/** Graph node ids that participate in at least one custom-connection edge. */
export function collectConnectedNodeIds(
  graphData: GraphData | null | undefined,
  connectionTypes?: ConnectionTypeFilter,
  edgePredicate?: ConnectionEdgePredicate | null,
): Set<number> {
  const ids = new Set<number>();
  if (!graphData) return ids;

  const addEdge = (source: unknown, target: unknown) => {
    const s = endpointId(source);
    const t = endpointId(target);
    if (s != null) ids.add(s);
    if (t != null) ids.add(t);
  };

  for (const e of graphData.edgesToSend ?? []) {
    if (
      e.type !== EdgeKind.CUSTOM_CONNECTION ||
      !matchesConnectionTypeFilter(connectionTypes, e.connectionType) ||
      !matchesConnectionEdgePredicate(edgePredicate, e)
    ) continue;
    addEdge(e.source, e.target);
  }
  for (const e of graphData.edges ?? []) {
    if (
      e.type !== EdgeKind.CUSTOM_CONNECTION ||
      !matchesConnectionTypeFilter(connectionTypes, e.connectionType) ||
      !matchesConnectionEdgePredicate(edgePredicate, e)
    ) continue;
    addEdge(e.source, e.target);
  }

  return ids;
}

/**
 * Collection nodes to keep visible under the connection filter: those with a
 * connected leaf descendant, plus those that are a connection endpoint
 * themselves (apps with connectable collections). Being connected propagates up
 * the tree so an endpoint collection is never hidden behind a filtered-out
 * ancestor.
 */
export function collectVisibleCollectionIds(
  descendants: BranchNodeByD3[],
  connectedNodeIds: Set<number>,
): Set<number> {
  const visible = new Set<number>();

  function visit(node: BranchNodeByD3): boolean {
    if (node.data.typeNumber !== NodeKind.Collection) {
      return connectedNodeIds.has(node.data.id);
    }

    let connected = connectedNodeIds.has(node.data.id);
    for (const child of (node.children ?? []) as BranchNodeByD3[]) {
      if (visit(child)) connected = true;
    }
    if (connected) visible.add(node.data.id);
    return connected;
  }

  for (const node of descendants) {
    if (node.depth === 0) visit(node);
  }

  return visible;
}

export function isNodeVisibleUnderConnectionFilter(
  d: BranchNodeByD3,
  showAll: boolean,
  connectedNodeIds: Set<number>,
  visibleCollectionIds: Set<number>,
): boolean {
  if (showAll) return true;
  if (d.data.typeNumber === NodeKind.Collection) {
    return visibleCollectionIds.has(d.data.id);
  }
  return connectedNodeIds.has(d.data.id);
}
