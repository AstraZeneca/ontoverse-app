import type { ConnectionEdgePredicate } from "@/components/graphs/connectionVisibility";
import type { SvgElemsStore } from "@/model/store/svgElemsStore";
import type { ZoomStore } from "@/model/store/zoomStore";

/**
 * Data-only slices of the (currently global) engine stores. A {@link
 * GraphRuntime} keeps one of each; the active-runtime bridge hydrates the live
 * global stores from these snapshots at the start of a synchronous render pass
 * and writes them back afterwards. See {@link ./runtimeBridge}.
 */
export type SvgElemsSnapshot = SvgElemsStore;

/** Zoom store data without its action (`setZoomLevel`). */
export type ZoomSnapshot = Omit<ZoomStore, "setZoomLevel">;

export interface ConnectionFilterSnapshot {
  showAll: boolean;
  /** Connection types the view is restricted to; empty means all of them. */
  connectionTypes: string[];
  /** App-supplied extra edge filter; null means none. */
  edgePredicate: ConnectionEdgePredicate | null;
  connectedNodeIds: Set<number>;
  visibleCollectionIds: Set<number>;
}

export function createEmptySvgElemsSnapshot(): SvgElemsSnapshot {
  return {
    svg: null,
    graphSVGGroup: null,
    graphBgSVGGroup: null,
    nodesCirclesWithLabelSVGGroup: null,
    nodesCirclesInFront: null,
    collectionNodesCirclesInBack: null,
    edgesSVGGroup: null,
    connectionEdgesSVGGroup: null,
    allEdgeLines: null,
    edgeLinesOnNodeSelect: null,
    edgeLinesOnNodeHover: null,
    nodesLabels: null,
    nodesSubLabels1: null,
    nodesSubLabels2: null,
    nodesSubLabels3: null,
  };
}

export function createInitialZoomSnapshot(): ZoomSnapshot {
  return {
    d3ZoomBehavior: null,
    zoomLevel: 1,
    x: 0,
    y: 0,
    k: 1,
    smallNodesShown: false,
  };
}

export function createInitialConnectionFilterSnapshot(): ConnectionFilterSnapshot {
  return {
    showAll: false,
    connectionTypes: [],
    edgePredicate: null,
    connectedNodeIds: new Set<number>(),
    visibleCollectionIds: new Set<number>(),
  };
}
