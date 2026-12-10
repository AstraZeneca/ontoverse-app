import type { Config, ZoomLevelRange } from "@/lib/config";
import { setConnectionTypeStyles } from "./connectionTypeStyles";

/** Flattened shape read by D3/imperative rendering code (mutable singleton). */
export type GraphConfigState = {
  showContourLines: boolean;
  showTopicCircles: boolean;
  clickableCollections: boolean;
  showItemSubLabels: boolean;
  fillItemsWithNodeColor: boolean;
  minZoom: number;
  maxZoom: number;
  showItemNodeLabelAtZoomLevel: ZoomLevelRange;
  showItemNodeSubLabelAtZoomLevel: ZoomLevelRange;
  collectionZoom: (ZoomLevelRange | null)[];
  nodeLabelDY?: number;
  labelZoomPoint: number;
  defaultZoom: number;
  edgeStrokeWidth: number;
  connectionEdgeWidthPx: number;
  connectionEdgeColor: string;
  nodeStrokeWidth: number;
  linkColor: string;
  cloudRadius: number;
  itemLabelStroke?: string;
  itemLabelStrokeWidth?: number;
  contouringBandwidth: number;
  contouringThresholds: number;
  populateNeighborsStep: number;
  CONTOURS_KEY_GRADIENT_COLORS: string[];
};

function flattenConfig(config: Config): GraphConfigState {
  return {
    ...config.zoom.ZOOM_CONFIG,
    showContourLines: config.graph.showContourLines,
    showTopicCircles: config.graph.showTopicCircles,
    clickableCollections: config.graph.clickableCollections,
    showItemSubLabels: config.graph.showItemSubLabels,
    fillItemsWithNodeColor: config.graph.fillItemsWithNodeColor ?? false,
    labelZoomPoint: config.graph.labelZoomPoint,
    defaultZoom: config.graph.defaultZoom,
    minZoom: config.zoom.MIN_ZOOM,
    maxZoom: config.zoom.MAX_ZOOM,
    edgeStrokeWidth: config.graph.edgeStrokeWidth,
    connectionEdgeWidthPx: config.graph.connectionEdgeWidthPx,
    connectionEdgeColor: config.graph.connectionEdgeColor,
    nodeStrokeWidth: config.graph.nodeStrokeWidth,
    linkColor: config.graph.linkColor,
    cloudRadius: config.graph.cloudRadius,
    itemLabelStroke: config.graph.itemLabelStroke,
    itemLabelStrokeWidth: config.graph.itemLabelStrokeWidth,
    contouringBandwidth: config.contourLines.contouringBandwidth,
    contouringThresholds: config.contourLines.contouringThresholds,
    populateNeighborsStep: config.contourLines.populateNeighborsStep,
    CONTOURS_KEY_GRADIENT_COLORS: config.contourLines.CONTOURS_KEY_GRADIENT_COLORS,
  };
}

/** Safe placeholder used before `initGraphConfig()` is called by `<OntoverseApp config=...>`. */
const PLACEHOLDER_STATE: GraphConfigState = {
  showContourLines: false,
  showTopicCircles: false,
  clickableCollections: false,
  showItemSubLabels: true,
  fillItemsWithNodeColor: false,
  minZoom: 0.25,
  maxZoom: 60,
  showItemNodeLabelAtZoomLevel: { min: 0, max: 0 },
  showItemNodeSubLabelAtZoomLevel: { min: 0, max: 0 },
  collectionZoom: [null],
  labelZoomPoint: 2,
  defaultZoom: 1,
  edgeStrokeWidth: 1.5,
  connectionEdgeWidthPx: 4,
  connectionEdgeColor: "#8c0f61",
  nodeStrokeWidth: 4,
  linkColor: "#EEE",
  cloudRadius: 120,
  contouringBandwidth: 30,
  contouringThresholds: 220,
  populateNeighborsStep: 10,
  CONTOURS_KEY_GRADIENT_COLORS: ["#F9F5F2"],
};

/**
 * Mutable runtime graph config, read directly by D3/imperative rendering
 * code. Populated by `initGraphConfig()` (called from `<OntoverseApp>`) and
 * subsequently updated in place by `applyGraphRuntimeSettings()`.
 */
export const GRAPH_CONFIG: GraphConfigState = { ...PLACEHOLDER_STATE };

/** (Re)initialize the mutable GRAPH_CONFIG singleton from a resolved app Config. */
export function initGraphConfig(config: Config): void {
  Object.assign(GRAPH_CONFIG, flattenConfig(config));
  // Per-type edge colours/widths live in their own registry: they are keyed by
  // connection type rather than being a single app-wide value.
  setConnectionTypeStyles(config.connections);
}
