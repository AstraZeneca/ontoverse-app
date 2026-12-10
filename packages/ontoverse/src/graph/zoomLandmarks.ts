import { GRAPH_CONFIG } from "@/components/graphs/GraphConfig";
import type { GraphRuntimeSettings, ZoomLevelRange } from "./graphRuntimeSettings";

const ZOOM_MARKER_GROUP_ENTRIES = [
  { id: "itemLabels", label: "Item labels" },
  { id: "itemSublabels", label: "Item sub-labels" },
  { id: "collectionLabels", label: "Collection labels" },
  { id: "zoomLimits", label: "Zoom limits" },
] as const satisfies readonly { id: string; label: string }[];

export type ZoomVisibilityMarkerGroup =
  (typeof ZOOM_MARKER_GROUP_ENTRIES)[number]["id"];

/** Stable group id constants — use instead of repeating string literals. */
const ZOOM_MARKER_GROUP = Object.fromEntries(
  ZOOM_MARKER_GROUP_ENTRIES.map(({ id }) => [id, id]),
) as { [K in ZoomVisibilityMarkerGroup]: K };

export const ZOOM_MARKER_GROUP_LABELS = Object.fromEntries(
  ZOOM_MARKER_GROUP_ENTRIES.map(({ id, label }) => [id, label]),
) as Record<ZoomVisibilityMarkerGroup, string>;

export const ZOOM_MARKER_GROUP_ORDER: ZoomVisibilityMarkerGroup[] =
  ZOOM_MARKER_GROUP_ENTRIES.map(({ id }) => id);

export type ZoomVisibilityMarker = {
  id: string;
  level: number;
  label: string;
  group: ZoomVisibilityMarkerGroup;
  /** True when this visibility rule is active at the given zoom. */
  isVisibleAt: (zoomLevel: number) => boolean;
};

type CollectionZoomLevels = (null | ZoomLevelRange)[];

function inRange(z: number, range: ZoomLevelRange): boolean {
  return z >= range.min && z <= range.max;
}

function pushRangeMarkers(
  markers: ZoomVisibilityMarker[],
  range: ZoomLevelRange,
  idPrefix: string,
  labelPrefix: string,
  group: ZoomVisibilityMarkerGroup,
): void {
  const isVisibleAt = (z: number) => inRange(z, range);

  markers.push({
    id: `${idPrefix}-min`,
    level: range.min,
    label: `${labelPrefix} · on ≥${formatZoomScale(range.min)}`,
    group,
    isVisibleAt,
  });

  if (range.max !== range.min) {
    markers.push({
      id: `${idPrefix}-max`,
      level: range.max,
      label: `${labelPrefix} · off >${formatZoomScale(range.max)}`,
      group,
      isVisibleAt,
    });
  }
}

function collectCollectionZoomMarkers(
  markers: ZoomVisibilityMarker[],
  collectionZoom: CollectionZoomLevels,
): void {
  for (let graphLevel = 1; graphLevel < collectionZoom.length; graphLevel++) {
    const range = collectionZoom[graphLevel];
    if (!range) continue;

    pushRangeMarkers(
      markers,
      range,
      `collection-L${graphLevel}`,
      `Topic L${graphLevel} labels`,
      ZOOM_MARKER_GROUP.collectionLabels,
    );
  }
}

/**
 * All zoom thresholds from config that toggle label / link visibility in the pack view.
 * Reads runtime-tweakable ranges from settings and collectionZoom from live GRAPH_CONFIG.
 */
export function getZoomVisibilityMarkers(
  settings: GraphRuntimeSettings,
): ZoomVisibilityMarker[] {
  const markers: ZoomVisibilityMarker[] = [];

  pushRangeMarkers(
    markers,
    settings.showItemNodeLabelAtZoomLevel,
    "leaf-item-labels",
    "Item labels (author / year)",
    ZOOM_MARKER_GROUP.itemLabels,
  );

  if (settings.showItemSubLabels) {
    pushRangeMarkers(
      markers,
      settings.showItemNodeSubLabelAtZoomLevel,
      "item-sub-labels",
      "Item sub-labels (title lines)",
      ZOOM_MARKER_GROUP.itemSublabels,
    );
  }

  collectCollectionZoomMarkers(
    markers,
    GRAPH_CONFIG.collectionZoom,
  );

  pushRangeMarkers(
    markers,
    { min: settings.minZoom, max: settings.minZoom },
    "zoom-min",
    "Min zoom limit",
    ZOOM_MARKER_GROUP.zoomLimits,
  );
  pushRangeMarkers(
    markers,
    { min: settings.maxZoom, max: settings.maxZoom },
    "zoom-max",
    "Max zoom limit",
    ZOOM_MARKER_GROUP.zoomLimits,
  );

  return markers.sort(
    (a, b) => a.level - b.level || a.label.localeCompare(b.label),
  );
}

function levelKey(level: number): number {
  return Math.round(level * 1000) / 1000;
}

function dedupeMarkersByLevel(
  markers: ZoomVisibilityMarker[],
): ZoomVisibilityMarker[] {
  const byLevel = new Map<number, ZoomVisibilityMarker[]>();
  for (const marker of markers) {
    const key = levelKey(marker.level);
    const bucket = byLevel.get(key);
    if (bucket) bucket.push(marker);
    else byLevel.set(key, [marker]);
  }

  return Array.from(byLevel.values()).map((group) => {
    if (group.length === 1) return group[0];
    const level = group[0].level;
    return {
      id: group.map((m) => m.id).join("|"),
      level,
      label: group.map((m) => m.label).join("\n"),
      group: group[0].group,
      isVisibleAt: (z: number) => group.some((m) => m.isVisibleAt(z)),
    };
  });
}

/** Markers for ZoomWidget after applying settings filters and custom points. */
export function getZoomWidgetMarkers(
  settings: GraphRuntimeSettings,
): ZoomVisibilityMarker[] {
  let markers = getZoomVisibilityMarkers(settings).filter(
    (m) => settings.zoomWidgetGroups[m.group],
  );

  for (const level of settings.zoomWidgetCustomPoints) {
    if (!Number.isFinite(level)) continue;
    markers.push({
      id: `custom-${levelKey(level)}`,
      level,
      label: `Custom navigation · ${formatZoomScale(level)}`,
      group: ZOOM_MARKER_GROUP.zoomLimits,
      isVisibleAt: () => false,
    });
  }

  if (settings.zoomWidgetDeduplicateByLevel) {
    markers = dedupeMarkersByLevel(markers);
  }

  return markers.sort(
    (a, b) => a.level - b.level || a.label.localeCompare(b.label),
  );
}

/** Numeric zoom scale for URLs and parsing (no × suffix). */
export function formatZoomScaleValue(k: number): string {
  if (k >= 100) return String(Math.round(k));
  if (Math.floor(k) < 10) return k.toFixed(2);
  return k.toFixed(1);
}

export function formatZoomScale(k: number): string {
  return `${formatZoomScaleValue(k)}×`;
}
