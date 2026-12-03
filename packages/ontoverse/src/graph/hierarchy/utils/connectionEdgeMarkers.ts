import type { Selection } from "d3";
import { GRAPH_CONFIG } from "@/components/graphs/GraphConfig";
import { useSvgElemsStore } from "@/model/store/svgElemsStore";
import { CONNECTION_SELECTED_COLOR } from "./connectionColors";

export const CONNECTION_ARROW_MARKER_ID = "connection-arrow";
export const CONNECTION_ARROW_SELECTED_MARKER_ID = "connection-arrow-selected";
export const CONNECTION_ARROW_BACK_MARKER_ID = "connection-arrow-back";
export const CONNECTION_ARROW_BACK_SELECTED_MARKER_ID =
  "connection-arrow-back-selected";

type DefsSelection = Selection<SVGDefsElement, unknown, HTMLElement, any>;

/**
 * `pointsBack` mirrors the arrow inside the marker box for use as a
 * `marker-start`: `orient="auto"` turns every marker to face along the line, so
 * the head at the start of a line has to be drawn the other way round to point
 * away from it.
 */
function appendArrowMarker(
  defs: DefsSelection,
  id: string,
  fill: string,
  pointsBack = false,
): void {
  if (!defs.select(`#${id}`).empty()) return;

  defs
    .append("marker")
    .attr("id", id)
    .attr("viewBox", "0 -5 10 10")
    // The reference point sits just inside the tip either way, so the arrow
    // lands on the line's endpoint rather than overshooting it.
    .attr("refX", pointsBack ? 1 : 9)
    .attr("refY", 0)
    .attr("markerWidth", 4)
    .attr("markerHeight", 4)
    .attr("orient", "auto")
    .attr("markerUnits", "strokeWidth")
    .append("path")
    .attr("d", pointsBack ? "M10,-5L0,0L10,5" : "M0,-5L10,0L0,5")
    .attr("fill", fill);
}

/** Marker id for a colour-coded arrowhead (one pair of markers per colour). */
function colorMarkerId(color: string, pointsBack: boolean): string {
  const slug = color.replace(/[^a-zA-Z0-9]/g, "").toLowerCase();
  return `connection-arrow-${slug}${pointsBack ? "-back" : ""}`;
}

/**
 * Add the arrowhead pair for one connection colour, if it is not there yet.
 * A `<marker>` carries its own fill, so a line can only have an arrowhead in its
 * own colour if that colour has its own marker.
 */
function ensureColorMarkers(color: string): void {
  const defs = ensureDefs();
  if (!defs) return;
  appendArrowMarker(defs, colorMarkerId(color, false), color);
  appendArrowMarker(defs, colorMarkerId(color, true), color, true);
}

function ensureDefs(): DefsSelection | null {
  const svg = useSvgElemsStore.getState().svg;
  if (!svg) return null;

  let defs = svg.select<SVGDefsElement>("defs");
  if (defs.empty()) {
    defs = svg.append("defs");
  }
  return defs;
}

/** SVG `<marker>` defs for directed connection lines. */
export function ensureConnectionEdgeMarkers(): void {
  const defs = ensureDefs();
  if (!defs) return;

  appendArrowMarker(defs, CONNECTION_ARROW_MARKER_ID, GRAPH_CONFIG.connectionEdgeColor);
  appendArrowMarker(
    defs,
    CONNECTION_ARROW_SELECTED_MARKER_ID,
    CONNECTION_SELECTED_COLOR,
  );
  appendArrowMarker(
    defs,
    CONNECTION_ARROW_BACK_MARKER_ID,
    GRAPH_CONFIG.connectionEdgeColor,
    true,
  );
  appendArrowMarker(
    defs,
    CONNECTION_ARROW_BACK_SELECTED_MARKER_ID,
    CONNECTION_SELECTED_COLOR,
    true,
  );
}

/** Arrowhead at the end of a connection line, in the line's own colour. */
export function connectionArrowMarkerUrl(
  selected: boolean,
  color?: string,
): string {
  if (selected) return `url(#${CONNECTION_ARROW_SELECTED_MARKER_ID})`;
  if (!color) return `url(#${CONNECTION_ARROW_MARKER_ID})`;
  ensureColorMarkers(color);
  return `url(#${colorMarkerId(color, false)})`;
}

/** Arrowhead at the start of a line, drawn only when the connection is mutual. */
export function connectionBackArrowMarkerUrl(
  selected: boolean,
  bidirectional: boolean,
  color?: string,
): string | null {
  if (!bidirectional) return null;
  if (selected) return `url(#${CONNECTION_ARROW_BACK_SELECTED_MARKER_ID})`;
  if (!color) return `url(#${CONNECTION_ARROW_BACK_MARKER_ID})`;
  ensureColorMarkers(color);
  return `url(#${colorMarkerId(color, true)})`;
}
