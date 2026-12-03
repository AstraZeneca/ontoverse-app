import type { Edge } from "@/model/GraphDataModel";

/** Identifies one directed connection: its type plus its ordered endpoints. */
export function directedConnectionKey(
  connectionType: string | undefined,
  sourceId: number,
  targetId: number,
): string {
  return `${connectionType ?? ""}:${sourceId}->${targetId}`;
}

/**
 * Stable identity for a drawn connection line. Reciprocal edges share one key so
 * the pair keeps a single element across re-renders whichever way round it is
 * stored.
 */
export function connectionRenderKey(edge: Edge): string {
  const sourceId = edge.source.data.id;
  const targetId = edge.target.data.id;
  if (!edge.bidirectional) {
    return directedConnectionKey(edge.connectionType, sourceId, targetId);
  }
  return directedConnectionKey(
    edge.connectionType,
    Math.min(sourceId, targetId),
    Math.max(sourceId, targetId),
  );
}

/**
 * Reduce connections to one edge per line to draw.
 *
 * A mutual connection is stored as two directed edges, which would otherwise be
 * drawn as two lines lying on top of each other with opposing arrows. Here the
 * pair collapses into the first of the two, flagged {@link Edge.bidirectional}
 * so it is drawn once with an arrow at both ends. Exact duplicates of the same
 * directed edge are dropped as well.
 */
export function collapseBidirectionalConnections(edges: Edge[]): Edge[] {
  const byKey = new Map<string, Edge>();
  for (const edge of edges) {
    const key = directedConnectionKey(
      edge.connectionType,
      edge.source.data.id,
      edge.target.data.id,
    );
    if (!byKey.has(key)) byKey.set(key, edge);
  }

  const drawn: Edge[] = [];
  const covered = new Set<string>();

  for (const [key, edge] of byKey) {
    if (covered.has(key)) continue;
    const reverseKey = directedConnectionKey(
      edge.connectionType,
      edge.target.data.id,
      edge.source.data.id,
    );
    // Assigned rather than only set, so an edge that loses its twin (the
    // reverse was deleted) goes back to a single arrow on the next render.
    edge.bidirectional = byKey.has(reverseKey);
    if (edge.bidirectional) covered.add(reverseKey);
    drawn.push(edge);
  }

  return drawn;
}
