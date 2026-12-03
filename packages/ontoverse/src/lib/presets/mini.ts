import type { Config } from "../config";

/** Tiny graphs (e.g. SOP KG): labels visible from near default zoom. */
const MAX_ZOOM = 60;
const COLLECTION_ZOOM_MIN = 0.2;

/** Smallest preset: tuned for tiny graphs (a few dozen nodes). */
export const ONTOVERSE_CONFIG_MINI: Config = {
  brand: {
    primary: "Ontoverse",
    suffixPrefix: "by",
    suffixLogo: "/ONTOVERSE.svg",
  },
  graph: {
    showContourLines: false,
    showTopicCircles: true,
    clickableCollections: false,
    showItemSubLabels: true,
    labelZoomPoint: 2,
    defaultZoom: 1,
    edgeStrokeWidth: 1.5,
    nodeStrokeWidth: 4,
    connectionEdgeWidthPx: 4,
    connectionEdgeColor: "#8c0f61",
    linkColor: "#EEE",
    cloudRadius: 120,
  },
  contourLines: {
    CONTOURS_KEY_GRADIENT_COLORS: [
      "#bcbf89", "#D7D49C",
      "#F4BB6D",
      "#e0b178",
      "#867368",
      "#B89E8E", "#cebbaf", "#e3d8d1",
      "#F9F5F2",
      "#F9F5F2",
    ],
    populateNeighborsStep: 5,
    contouringBandwidth: 10,
    contouringThresholds: 220,
  },
  zoom: {
    MIN_ZOOM: 0.25,
    MAX_ZOOM,
    COLLECTION_ZOOM_MIN,
    COLLECTION_ZOOM_MAX: 7,
    ZOOM_CONFIG: {
      collectionZoom: [
        null,
        { min: COLLECTION_ZOOM_MIN, max: 0.3 },
        { min: 0.35, max: 0.48 },
      ],
      showItemNodeLabelAtZoomLevel: { min: 0.48, max: MAX_ZOOM },
      showItemNodeSubLabelAtZoomLevel: { min: 0.48, max: MAX_ZOOM },
    },
  },
};
