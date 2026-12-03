import type { ZoomVisibilityMarkerGroup } from "@ontoverse/core";
import type { MessageKey, TranslateFn } from "./types";

export const ZOOM_GROUP_MESSAGE_KEYS: Record<
  ZoomVisibilityMarkerGroup,
  MessageKey
> = {
  itemLabels: "zoomGroupItemLabels",
  itemSublabels: "zoomGroupItemSublabels",
  collectionLabels: "zoomGroupCollectionLabels",
  zoomLimits: "zoomGroupZoomLimits",
};

/** Map a core zoom-marker id onto a catalog string; fall back to the engine label. */
export function translateZoomMarkerLabel(
  marker: { id: string; label: string; level: number },
  t: TranslateFn,
  formatScale: (level: number) => string,
): string {
  const parts = marker.id.split("|");
  if (parts.length > 1) {
    return parts
      .map((id) => translateZoomMarkerLabel({ ...marker, id }, t, formatScale))
      .join("\n");
  }

  const id = marker.id;
  if (id.startsWith("leaf-item-labels")) return t("zoomMarkerItemLabels");
  if (id.startsWith("item-sub-labels")) return t("zoomMarkerItemSublabels");
  const topic = /^collection-L(\d+)/.exec(id);
  if (topic) return t("zoomMarkerTopicLevel", { level: topic[1] });
  if (id.startsWith("zoom-min")) return t("zoomMarkerMinZoom");
  if (id.startsWith("zoom-max")) return t("zoomMarkerMaxZoom");
  if (id.startsWith("custom-")) {
    return t("zoomMarkerCustom", { scale: formatScale(marker.level) });
  }
  return marker.label;
}
