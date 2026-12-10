import { create } from "zustand";
import {
  EdgeKind,
  onConnectionEvent,
  type ConnectionEventDetail,
} from "@ontoverse/core";

/** A directed connection in the same shape the graph data uses for its edges. */
export interface PendingConnectionEdge {
  id: number;
  type: EdgeKind;
  connectionType: string;
  source: number;
  target: number;
}

interface PendingConnectionsState {
  edges: PendingConnectionEdge[];
}

/**
 * Connections created since the graph data was last loaded.
 *
 * Creating a connection draws the new line straight onto the graph rather than
 * refetching, because a reload rebuilds the whole layout and throws away the
 * view the user was just zoomed to. That leaves `graphData` — which the details
 * panels read their connections out of — a step behind, so the new connection
 * is held here until the next load brings it back from the server.
 */
export const usePendingConnectionsStore = create<PendingConnectionsState>(() => ({
  edges: [],
}));

let pendingEdgeId = -1;

function makeEdge(
  connectionType: string,
  source: number,
  target: number,
): PendingConnectionEdge {
  return {
    id: pendingEdgeId--,
    type: EdgeKind.CUSTOM_CONNECTION,
    connectionType,
    source,
    target,
  };
}

function withoutDirected(
  edges: PendingConnectionEdge[],
  connectionType: string,
  source: number,
  target: number,
): PendingConnectionEdge[] {
  return edges.filter(
    (edge) =>
      edge.connectionType !== connectionType ||
      edge.source !== source ||
      edge.target !== target,
  );
}

function withoutPair(
  edges: PendingConnectionEdge[],
  connectionType: string,
  oneEnd: number,
  otherEnd: number,
): PendingConnectionEdge[] {
  return withoutDirected(
    withoutDirected(edges, connectionType, oneEnd, otherEnd),
    connectionType,
    otherEnd,
    oneEnd,
  );
}

/** Fold a connection mutation into the pending edges. Exported for testing. */
export function applyConnectionEvent(
  edges: PendingConnectionEdge[],
  detail: ConnectionEventDetail,
): PendingConnectionEdge[] {
  const { action, connectionType, sourceId, targetId } = detail;

  // A delete without a direction flag can have taken the reverse link with it;
  // dropping both is the safe way round, since the reload that follows a delete
  // puts back whatever survived.
  if (action === "deleted") {
    return withoutPair(edges, connectionType, sourceId, targetId);
  }

  let next = withoutDirected(edges, connectionType, sourceId, targetId);
  if (action === "updated" && detail.oldSourceId != null && detail.oldTargetId != null) {
    const removeType = detail.oldConnectionType ?? connectionType;
    next = withoutPair(next, removeType, detail.oldSourceId, detail.oldTargetId);
  }

  next = [...next, makeEdge(connectionType, sourceId, targetId)];
  if (detail.bidirectional) {
    next = [
      ...withoutDirected(next, connectionType, targetId, sourceId),
      makeEdge(connectionType, targetId, sourceId),
    ];
  }
  return next;
}

/** Drop everything: the graph data has just been reloaded and holds the truth. */
export function clearPendingConnections(): void {
  if (usePendingConnectionsStore.getState().edges.length === 0) return;
  usePendingConnectionsStore.setState({ edges: [] });
}

// Registered once, at module level rather than from a component, so a
// connection created while no details panel is mounted is still recorded.
onConnectionEvent((detail) => {
  usePendingConnectionsStore.setState((state) => ({
    edges: applyConnectionEvent(state.edges, detail),
  }));
});

/** Connections not yet reflected in `graphData`, for the connection readers. */
export function usePendingConnectionEdges(): PendingConnectionEdge[] {
  return usePendingConnectionsStore((state) => state.edges);
}
