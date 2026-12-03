import type { BranchNodeByD3 } from "@/model/GraphDataModel";
import {
  useSvgElemsStore,
  type SVGCircleElementSelection,
} from "@/model/store/svgElemsStore";
import { useZoomStore, type ZoomStore } from "@/model/store/zoomStore";
import type { SelectedConnection } from "../renderSelection";
import { CONNECTION_SELECTED_COLOR } from "./connectionColors";

export const CONNECTION_ENDPOINT_GLOW_FILTER_ID = "connection-endpoint-glow";

/** Apparent blur radius of the glow, in screen pixels at any zoom level. */
const GLOW_RADIUS_PX = 7;

/**
 * Blur radius in layout units. The graph group is scaled by the zoom level, so
 * dividing keeps the glow the same size on screen — as stroke widths do.
 */
function glowStdDeviation(): number {
  const zoomLevel = (useZoomStore.getState() as ZoomStore).zoomLevel || 1;
  return GLOW_RADIUS_PX / zoomLevel;
}

/** The `<filter>` behind the halo on a selected connection's endpoint circles. */
function ensureGlowFilter(): void {
  const svg = useSvgElemsStore.getState().svg;
  if (!svg) return;

  let defs = svg.select<SVGDefsElement>("defs");
  if (defs.empty()) defs = svg.append("defs");

  const existing = defs.select(`#${CONNECTION_ENDPOINT_GLOW_FILTER_ID}`);
  if (!existing.empty()) return;

  defs
    .append("filter")
    .attr("id", CONNECTION_ENDPOINT_GLOW_FILTER_ID)
    // The halo spreads well beyond the circle's own box, which would otherwise
    // clip it to the filter region's default 110%.
    .attr("x", "-75%")
    .attr("y", "-75%")
    .attr("width", "250%")
    .attr("height", "250%")
    .append("feDropShadow")
    .attr("dx", 0)
    .attr("dy", 0)
    .attr("stdDeviation", glowStdDeviation())
    .attr("flood-color", CONNECTION_SELECTED_COLOR)
    .attr("flood-opacity", 0.85);
}

function updateGlowScale(): void {
  const svg = useSvgElemsStore.getState().svg;
  svg
    ?.select(`#${CONNECTION_ENDPOINT_GLOW_FILTER_ID} feDropShadow`)
    .attr("stdDeviation", glowStdDeviation());
}

/** `filter` attribute for a node circle: a glow only on connection endpoints. */
export function connectionEndpointFilter(d: BranchNodeByD3): string | null {
  return d.connectionEndpoint
    ? `url(#${CONNECTION_ENDPOINT_GLOW_FILTER_ID})`
    : null;
}

/**
 * Flag the circles at either end of the selected connection.
 *
 * The flag lives on the datum (like `selected`) rather than on the element so
 * that every later render pass — zoom, selection, settings — keeps the endpoint
 * styled without having to know about connections.
 */
export function markConnectionEndpointsInNodesDatum(
  circles: SVGCircleElementSelection,
  selectedConnection: SelectedConnection | undefined,
): void {
  const endpointIds = selectedConnection
    ? new Set([selectedConnection.sourceId, selectedConnection.targetId])
    : new Set<number>();

  if (endpointIds.size > 0) ensureGlowFilter();
  updateGlowScale();

  circles.each((d) => {
    d.connectionEndpoint = endpointIds.has(d.data.id);
  });
}
