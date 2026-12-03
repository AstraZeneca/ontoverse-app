import type { Config } from "../config";

const MAX_ZOOM = 60;
const COLLECTION_ZOOM_MIN = 0.2;
const COLLECTION_ZOOM_MAX = 20;

/** Medium preset: tuned for medium-to-large graphs (thousands of nodes). */
export const ONTOVERSE_CONFIG_MEDIUM: Config = {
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
      "#F9F5F2",
    ],
    populateNeighborsStep: 10,
    contouringBandwidth: 30,
    contouringThresholds: 220,
  },
  zoom: {
    MIN_ZOOM: 0.25,
    MAX_ZOOM,
    COLLECTION_ZOOM_MIN,
    COLLECTION_ZOOM_MAX,
    ZOOM_CONFIG: {
      collectionZoom: [
        null,
        { min: COLLECTION_ZOOM_MIN, max: 7 },
        { min: 2.5, max: COLLECTION_ZOOM_MAX },
      ],
      showItemNodeLabelAtZoomLevel: { min: 0.48, max: MAX_ZOOM },
      showItemNodeSubLabelAtZoomLevel: { min: MAX_ZOOM + 1, max: MAX_ZOOM },
    },
  },
};
