import {
  EdgeKind,
  NodeKind,
  type BranchNodeByD3,
  type GraphNodeType,
  type OntoverseGraphData,
} from "@ontoverse/core";

type EdgeLike = {
  id?: number;
  type?: unknown;
  connectionType?: string;
  source?: unknown;
  target?: unknown;
};

export interface ItemConnection {
  edgeId: number;
  connectionType: string;
  sourceId: number;
  targetId: number;
  otherNodeId: number;
  /** `both` when the graph holds the connection in both directions. */
  direction: "outgoing" | "incoming" | "both";
}

function endpointId(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (value && typeof value === "object" && "data" in value) {
    const id = (value as { data?: { id?: number } }).data?.id;
    return typeof id === "number" ? id : null;
  }
  return null;
}

/** Graph node ids for a canonical item, including all clone occurrences. */
export function collectItemNodeIds(
  node: GraphNodeType,
  richNodes: BranchNodeByD3<unknown, unknown>[],
): Set<number> {
  // A collection is never cloned and carries no itemID, so it is exactly one
  // node. Returning early also avoids matching an item whose (domain) itemID
  // happens to equal this collection's (Neo4j) node id.
  if (node.typeNumber === NodeKind.Collection) return new Set<number>([node.id]);

  const props = node.props as { itemID?: number } | undefined;
  const itemId = props?.itemID ?? node.id;
  const ids = new Set<number>([node.id]);

  for (const candidate of richNodes) {
    if (candidate.data.typeNumber === NodeKind.Collection) continue;
    const candidateProps = candidate.data.props as
      | { itemID?: number }
      | undefined;
    if ((candidateProps?.itemID ?? candidate.data.id) === itemId) {
      ids.add(candidate.data.id);
    }
  }
  return ids;
}

/**
 * Collect all configured custom connections touching an item or any of its
 * clones. Duplicate serialized/D3 copies of the same edge are collapsed, and so
 * are the two directed edges of a mutual connection: they are one connection to
 * the same neighbour, listed once as `both` (matching the single double-arrow
 * line the graph draws for them).
 */
export function collectItemConnections(
  node: GraphNodeType,
  graphData: OntoverseGraphData | null | undefined,
  richNodes: BranchNodeByD3<unknown, unknown>[],
  fallbackConnectionType = "",
  /** Connections made since the graph data was loaded (see `pendingConnections`). */
  extraEdges: EdgeLike[] = [],
): ItemConnection[] {
  if (!graphData) return [];
  const nodeIds = collectItemNodeIds(node, richNodes);
  const result: ItemConnection[] = [];
  const seen = new Set<string>();
  const byPair = new Map<string, ItemConnection>();
  const graph = graphData as unknown as {
    edges?: EdgeLike[];
    edgesToSend?: EdgeLike[];
  };

  for (const edge of [
    ...(graph.edgesToSend ?? []),
    ...(graph.edges ?? []),
    ...extraEdges,
  ]) {
    if (edge.type !== EdgeKind.CUSTOM_CONNECTION) continue;
    const sourceId = endpointId(edge.source);
    const targetId = endpointId(edge.target);
    if (sourceId == null || targetId == null) continue;
    if (!nodeIds.has(sourceId) && !nodeIds.has(targetId)) continue;

    const connectionType = edge.connectionType ?? fallbackConnectionType;
    const key = `${connectionType}:${sourceId}->${targetId}`;
    if (seen.has(key)) continue;
    seen.add(key);

    const outgoing = nodeIds.has(sourceId);
    const pairKey = `${connectionType}:${Math.min(sourceId, targetId)}-${Math.max(sourceId, targetId)}`;
    const reverse = byPair.get(pairKey);
    if (reverse) {
      reverse.direction = "both";
      // Read the connection out from this item, whichever direction was seen
      // first, so the row and the selection it makes both start here.
      if (outgoing) {
        reverse.sourceId = sourceId;
        reverse.targetId = targetId;
      }
      continue;
    }

    const connection: ItemConnection = {
      edgeId: Number(edge.id ?? 0),
      connectionType,
      sourceId,
      targetId,
      otherNodeId: outgoing ? targetId : sourceId,
      direction: outgoing ? "outgoing" : "incoming",
    };
    byPair.set(pairKey, connection);
    result.push(connection);
  }

  return result;
}
