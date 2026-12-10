import { EdgeKind, type OntoverseGraphData } from "@ontoverse/core";

type EdgeLike = {
  type?: unknown;
  connectionType?: string;
  source?: unknown;
  target?: unknown;
  properties?: Record<string, unknown>;
};

function endpointId(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (value && typeof value === "object" && "data" in value) {
    const id = (value as { data?: { id?: number } }).data?.id;
    return typeof id === "number" ? id : null;
  }
  return null;
}

function allEdges(
  graphData: OntoverseGraphData | null | undefined,
  extraEdges: EdgeLike[] = [],
): EdgeLike[] {
  if (!graphData) return [...extraEdges];
  const g = graphData as unknown as {
    edges?: EdgeLike[];
    edgesToSend?: EdgeLike[];
  };
  return [...(g.edgesToSend ?? []), ...(g.edges ?? []), ...extraEdges];
}

/** True when the graph carries at least one user-created (custom) connection. */
export function graphHasAnyConnection(
  graphData: OntoverseGraphData | null | undefined,
  connectionType?: string,
): boolean {
  return allEdges(graphData).some(
    (e) =>
      e.type === EdgeKind.CUSTOM_CONNECTION &&
      (!connectionType || e.connectionType === connectionType),
  );
}

/**
 * How many connections of each type the graph holds, keyed by connection type.
 *
 * Counts connections rather than edges: the two directed edges of a mutual
 * connection are one connection between the pair (and one line on the graph),
 * as are the serialized and D3 copies of the same edge. `extraEdges` covers
 * connections made since the graph data was loaded (see `pendingConnections`),
 * and `fallbackConnectionType` catches edges stored before the type was carried
 * on them, which would otherwise count towards no type at all.
 */
export function countConnectionsByType(
  graphData: OntoverseGraphData | null | undefined,
  extraEdges: EdgeLike[] = [],
  fallbackConnectionType = "",
): Record<string, number> {
  const counts: Record<string, number> = {};
  const counted = new Set<string>();

  for (const edge of allEdges(graphData, extraEdges)) {
    if (edge.type !== EdgeKind.CUSTOM_CONNECTION) continue;
    const sourceId = endpointId(edge.source);
    const targetId = endpointId(edge.target);
    if (sourceId == null || targetId == null) continue;

    const connectionType = edge.connectionType ?? fallbackConnectionType;
    const pairKey = `${connectionType}:${Math.min(sourceId, targetId)}-${Math.max(sourceId, targetId)}`;
    if (counted.has(pairKey)) continue;
    counted.add(pairKey);
    counts[connectionType] = (counts[connectionType] ?? 0) + 1;
  }

  return counts;
}

/**
 * True when a directed custom connection exists from `sourceId` to `targetId`.
 *
 * `extraEdges` covers connections made since the graph data was loaded (see
 * `pendingConnections`), which are on screen but not yet in `graphData`.
 */
export function graphHasConnectionEdge(
  graphData: OntoverseGraphData | null | undefined,
  sourceId: number,
  targetId: number,
  connectionType?: string,
  extraEdges: EdgeLike[] = [],
): boolean {
  return allEdges(graphData, extraEdges).some(
    (e) =>
      e.type === EdgeKind.CUSTOM_CONNECTION &&
      (!connectionType || e.connectionType === connectionType) &&
      endpointId(e.source) === sourceId &&
      endpointId(e.target) === targetId,
  );
}

/**
 * App-defined properties of the directed custom connection `sourceId` ->
 * `targetId`, or undefined when the edge is not in the loaded graph data yet
 * (e.g. created since the last load) or carries none.
 */
export function findConnectionEdgeProperties(
  graphData: OntoverseGraphData | null | undefined,
  sourceId: number,
  targetId: number,
  connectionType?: string,
): Record<string, unknown> | undefined {
  return allEdges(graphData).find(
    (e) =>
      e.type === EdgeKind.CUSTOM_CONNECTION &&
      (!connectionType || e.connectionType === connectionType) &&
      endpointId(e.source) === sourceId &&
      endpointId(e.target) === targetId &&
      e.properties !== undefined,
  )?.properties;
}
