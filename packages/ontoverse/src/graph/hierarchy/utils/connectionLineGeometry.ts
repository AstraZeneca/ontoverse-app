import { GRAPH_CONFIG } from "@/components/graphs/GraphConfig";
import { NodeKind, type BranchNodeByD3, type Edge } from "@/model/GraphDataModel";
import { getCloneRadius } from "./HierarchyUtils";

export interface LineEndpoints {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

/**
 * Radius of the circle actually drawn for a node, or 0 when none is drawn —
 * collection circles are optional (`showTopicCircles`), and a line should meet
 * whatever the user can see, not an invisible outline.
 */
function drawnRadius(node: BranchNodeByD3): number {
  if (node.data.typeNumber === NodeKind.Collection && !GRAPH_CONFIG.showTopicCircles) {
    return 0;
  }
  return getCloneRadius(node);
}

/**
 * Endpoints for a connection line, pulled back from each node's centre to its
 * circle edge. Collection circles are large, so a centre-anchored line would run
 * deep inside the circle and bury its arrowhead; ending on the outline keeps the
 * direction of the connection readable.
 *
 * Leaf radii shrink with zoom, so these must be recomputed whenever the zoom
 * level changes (see `updatePersistentEdgeAppearance`).
 */
export function connectionLineEndpoints(edge: Edge): LineEndpoints {
  const { source, target } = edge;
  const centres = { x1: source.x, y1: source.y, x2: target.x, y2: target.y };

  const dx = target.x - source.x;
  const dy = target.y - source.y;
  const distance = Math.hypot(dx, dy);
  if (distance === 0) return centres;

  const fromInset = drawnRadius(source);
  const toInset = drawnRadius(target);
  // Nested endpoints (a node connected to a collection it sits inside) leave no
  // gap between the two outlines; trimming there would reverse the line.
  if (fromInset + toInset > distance * 0.9) return centres;

  const ux = dx / distance;
  const uy = dy / distance;
  return {
    x1: source.x + ux * fromInset,
    y1: source.y + uy * fromInset,
    x2: target.x - ux * toInset,
    y2: target.y - uy * toInset,
  };
}
