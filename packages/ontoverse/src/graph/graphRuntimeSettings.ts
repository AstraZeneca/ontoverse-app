import { GRAPH_CONFIG } from "@/components/graphs/GraphConfig";
import {
  type ZoomVisibilityMarkerGroup,
  ZOOM_MARKER_GROUP_ORDER,
} from "@/components/graphs/zoomLandmarks";
import { refreshHierarchyZoomDependantRendering } from "@/components/graphs/GraphGridLayout";
import { forEachGraphRuntime } from "@/components/graphs/GraphRuntime";
import { renderUpdatedNodeSizeAndStrokeAndVisibility, applyCollectionClickability } from "@/components/graphs/hierarchy/utils/NodeRenderHelper";
import { refreshPersistentEdgeSelection } from "@/components/graphs/hierarchy/utils/LineRenderHelper";
import { useSvgElemsStore } from "@/model/store/svgElemsStore";
import { useZoomStore } from "@/model/store/zoomStore";
import type { SelectedConnection } from "./hierarchy/renderSelection";
import type { ZoomLevelRange } from "@/lib/config";

export type { ZoomLevelRange } from "@/lib/config";

/** Live-tweakable graph settings (subset of static config + GRAPH_CONFIG). */
export type GraphRuntimeSettings = {
  showContourLines: boolean;
  showTopicCircles: boolean;
  clickableCollections: boolean;
  showItemSubLabels: boolean;
  minZoom: number;
  maxZoom: number;
  showItemNodeLabelAtZoomLevel: ZoomLevelRange;
  showItemNodeSubLabelAtZoomLevel: ZoomLevelRange;
  /** Per-depth-level collection/topic label zoom ranges. Index 0 = root (null). */
  collectionZoom: (ZoomLevelRange | null)[];
  edgeStrokeWidth: number;
  nodeStrokeWidth: number;
  connectionEdgeWidthPx: number;
  connectionEdgeColor: string;
  /** Which marker groups appear in the ZoomWidget. */
  zoomWidgetGroups: Record<ZoomVisibilityMarkerGroup, boolean>;
  /** Merge markers that share the same zoom level into one button. */
  zoomWidgetDeduplicateByLevel: boolean;
  /** Extra zoom levels always shown in the ZoomWidget (navigation only). */
  zoomWidgetCustomPoints: number[];
};

export const DEFAULT_ZOOM_WIDGET_GROUPS = Object.fromEntries(
  ZOOM_MARKER_GROUP_ORDER.map((group) => [group, true]),
) as Record<ZoomVisibilityMarkerGroup, boolean>;

export const RUNTIME_SETTINGS_STORAGE_KEY = "ontoverse-graph-runtime-settings-v1";

/** Maps pre-rename localStorage keys to current {@link ZoomVisibilityMarkerGroup} ids. */
const LEGACY_ZOOM_WIDGET_GROUP_IDS: Record<string, ZoomVisibilityMarkerGroup> = {
  leaf: "itemLabels",
  "sub-label": "itemSublabels",
  collection: "collectionLabels",
  zoom: "zoomLimits",
};

function normalizeZoomWidgetGroups(
  raw: Partial<Record<string, boolean>> | undefined,
  defaults: Record<ZoomVisibilityMarkerGroup, boolean>,
): Record<ZoomVisibilityMarkerGroup, boolean> {
  const groups = { ...defaults };
  if (!raw) return groups;

  for (const [key, enabled] of Object.entries(raw)) {
    if (typeof enabled !== "boolean") continue;
    const group = (key in groups ? key : LEGACY_ZOOM_WIDGET_GROUP_IDS[key]) as
      | ZoomVisibilityMarkerGroup
      | undefined;
    if (group) groups[group] = enabled;
  }

  return groups;
}

/** Deep-clone the collectionZoom per-level array (preserves null root slot). */
function cloneCollectionZoom(
  src: (ZoomLevelRange | null)[] | undefined,
): (ZoomLevelRange | null)[] {
  if (!src || src.length === 0) return [null];
  return src.map((range) => (range ? { min: range.min, max: range.max } : null));
}

let lastSelectedConnection: SelectedConnection | undefined;

export function setRuntimeRefreshConnectionSelection(
  connection:
    | { connectionType?: string; sourceId: number; targetId: number }
    | undefined,
): void {
  // Persistent-edge selection is matched by the ordered id pair only; the
  // graph-local edgeId is not part of the app-global connection identity.
  lastSelectedConnection = connection
    ? {
        edgeId: -1,
        connectionType: connection.connectionType,
        sourceId: connection.sourceId,
        targetId: connection.targetId,
      }
    : undefined;
}

/** Live defaults derived from the currently-initialized GRAPH_CONFIG (set via `<OntoverseApp config=...>`). */
export function createDefaultGraphRuntimeSettings(): GraphRuntimeSettings {
  return {
    showContourLines: GRAPH_CONFIG.showContourLines,
    showTopicCircles: GRAPH_CONFIG.showTopicCircles,
    clickableCollections: GRAPH_CONFIG.clickableCollections,
    showItemSubLabels: GRAPH_CONFIG.showItemSubLabels,
    minZoom: GRAPH_CONFIG.minZoom,
    maxZoom: GRAPH_CONFIG.maxZoom,
    showItemNodeLabelAtZoomLevel: {
      ...GRAPH_CONFIG.showItemNodeLabelAtZoomLevel,
    },
    showItemNodeSubLabelAtZoomLevel: {
      ...GRAPH_CONFIG.showItemNodeSubLabelAtZoomLevel,
    },
    collectionZoom: cloneCollectionZoom(GRAPH_CONFIG.collectionZoom),
    edgeStrokeWidth: GRAPH_CONFIG.edgeStrokeWidth,
    nodeStrokeWidth: GRAPH_CONFIG.nodeStrokeWidth,
    connectionEdgeWidthPx: GRAPH_CONFIG.connectionEdgeWidthPx,
    connectionEdgeColor: GRAPH_CONFIG.connectionEdgeColor,
    zoomWidgetGroups: { ...DEFAULT_ZOOM_WIDGET_GROUPS },
    zoomWidgetDeduplicateByLevel: true,
    zoomWidgetCustomPoints: [],
  };
}

/** Merge persisted JSON with current defaults (handles older localStorage shapes). */
export function normalizeGraphRuntimeSettings(
  raw: Partial<GraphRuntimeSettings> & { showGroupingConnections?: boolean },
): GraphRuntimeSettings {
  const defaults = createDefaultGraphRuntimeSettings();
  const showItemSubLabels =
    raw.showItemSubLabels ??
    raw.showGroupingConnections ??
    defaults.showItemSubLabels;
  return {
    ...defaults,
    ...raw,
    showItemSubLabels,
    showItemNodeLabelAtZoomLevel: {
      ...defaults.showItemNodeLabelAtZoomLevel,
      ...raw.showItemNodeLabelAtZoomLevel,
    },
    showItemNodeSubLabelAtZoomLevel: {
      ...defaults.showItemNodeSubLabelAtZoomLevel,
      ...raw.showItemNodeSubLabelAtZoomLevel,
    },
    collectionZoom: raw.collectionZoom
      ? cloneCollectionZoom(raw.collectionZoom)
      : defaults.collectionZoom,
    zoomWidgetGroups: normalizeZoomWidgetGroups(raw.zoomWidgetGroups, defaults.zoomWidgetGroups),
    zoomWidgetCustomPoints: raw.zoomWidgetCustomPoints ?? defaults.zoomWidgetCustomPoints,
    zoomWidgetDeduplicateByLevel:
      raw.zoomWidgetDeduplicateByLevel ?? defaults.zoomWidgetDeduplicateByLevel,
  };
}

export function readPersistedGraphRuntimeSettings(): GraphRuntimeSettings | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(RUNTIME_SETTINGS_STORAGE_KEY);
    if (!raw) return null;
    return normalizeGraphRuntimeSettings(JSON.parse(raw) as Partial<GraphRuntimeSettings>);
  } catch {
    return null;
  }
}

export function persistGraphRuntimeSettings(settings: GraphRuntimeSettings): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      RUNTIME_SETTINGS_STORAGE_KEY,
      JSON.stringify(settings),
    );
  } catch {
    /* quota / private mode */
  }
}

export function clearPersistedGraphRuntimeSettings(): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(RUNTIME_SETTINGS_STORAGE_KEY);
}

/** Apply settings to mutable GRAPH_CONFIG and refresh the live graph. */
export function applyGraphRuntimeSettings(settings: GraphRuntimeSettings): void {
  // Build the flat config patch once, then apply it to BOTH the live global
  // GRAPH_CONFIG and every graph runtime's captured `config` snapshot. Writing
  // only the global is not enough: `refreshHierarchyZoomDependantRendering`
  // (below) re-renders each graph inside `runInGraphRuntime`, whose
  // `activateGraphRuntime` overwrites GRAPH_CONFIG with that runtime's stale
  // `config` snapshot — silently reverting settings (e.g. label-visibility
  // zoom ranges) that are read purely from GRAPH_CONFIG during the pass.
  const configPatch = {
    showContourLines: settings.showContourLines,
    showTopicCircles: settings.showTopicCircles,
    clickableCollections: settings.clickableCollections,
    showItemSubLabels: settings.showItemSubLabels,
    minZoom: settings.minZoom,
    maxZoom: settings.maxZoom,
    showItemNodeLabelAtZoomLevel: { ...settings.showItemNodeLabelAtZoomLevel },
    showItemNodeSubLabelAtZoomLevel: {
      ...settings.showItemNodeSubLabelAtZoomLevel,
    },
    collectionZoom: cloneCollectionZoom(settings.collectionZoom),
    edgeStrokeWidth: settings.edgeStrokeWidth,
    nodeStrokeWidth: settings.nodeStrokeWidth,
    connectionEdgeWidthPx: settings.connectionEdgeWidthPx,
    connectionEdgeColor: settings.connectionEdgeColor,
  };
  Object.assign(GRAPH_CONFIG, configPatch);
  forEachGraphRuntime((runtime) => {
    if (runtime.config) {
      // Fresh clones so no two runtimes share the same nested range objects.
      Object.assign(runtime.config, {
        ...configPatch,
        showItemNodeLabelAtZoomLevel: {
          ...settings.showItemNodeLabelAtZoomLevel,
        },
        showItemNodeSubLabelAtZoomLevel: {
          ...settings.showItemNodeSubLabelAtZoomLevel,
        },
        collectionZoom: cloneCollectionZoom(settings.collectionZoom),
      });
    }
  });

  const svgRefs = useSvgElemsStore.getState();
  svgRefs.graphBgSVGGroup?.style(
    "display",
    settings.showContourLines ? null : "none",
  );

  const zoomBehavior = useZoomStore.getState().d3ZoomBehavior;
  if (zoomBehavior) {
    zoomBehavior.scaleExtent([settings.minZoom, settings.maxZoom]);
  }

  if (svgRefs.nodesCirclesInFront) {
    renderUpdatedNodeSizeAndStrokeAndVisibility(svgRefs.nodesCirclesInFront);
  }
  if (svgRefs.collectionNodesCirclesInBack) {
    renderUpdatedNodeSizeAndStrokeAndVisibility(
      svgRefs.collectionNodesCirclesInBack,
    );
  }
  applyCollectionClickability(settings.clickableCollections);

  refreshPersistentEdgeSelection(lastSelectedConnection);
  refreshHierarchyZoomDependantRendering();
}

export function formatGraphRuntimeConfigSnippet(
  settings: GraphRuntimeSettings,
): string {
  const label = settings.showItemNodeLabelAtZoomLevel;
  const subLabel = settings.showItemNodeSubLabelAtZoomLevel;

  const collectionZoomLines = settings.collectionZoom
    .map((range) =>
      range
        ? `      { min: ${range.min}, max: ${range.max} },`
        : `      null,`,
    )
    .join("\n");

  return `graph: {
  showContourLines: ${settings.showContourLines},
  showTopicCircles: ${settings.showTopicCircles},
  clickableCollections: ${settings.clickableCollections},
  showItemSubLabels: ${settings.showItemSubLabels},
  edgeStrokeWidth: ${settings.edgeStrokeWidth},
  nodeStrokeWidth: ${settings.nodeStrokeWidth},
  connectionEdgeWidthPx: ${settings.connectionEdgeWidthPx},
  connectionEdgeColor: "${settings.connectionEdgeColor}",
},
zoom: {
  MIN_ZOOM: ${settings.minZoom},
  MAX_ZOOM: ${settings.maxZoom},
  ZOOM_CONFIG: {
    collectionZoom: [
${collectionZoomLines}
    ],
    showItemNodeLabelAtZoomLevel: { min: ${label.min}, max: ${label.max} },
    showItemNodeSubLabelAtZoomLevel: { min: ${subLabel.min}, max: ${subLabel.max} },
  },
},`;
}
