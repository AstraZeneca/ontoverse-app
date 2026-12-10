import { select } from "d3";
import { Edge } from "@/model/GraphDataModel";
import {
  getConnectionEdgeWidthPx,
  getLinkColour,
  getLinkDisplayValue,
  getLinkOpacity,
} from "./HierarchyUtils";
import { ZoomStore, useZoomStore } from "@/model/store/zoomStore";
import type { SelectedConnection } from "../renderSelection";
import {
  SVGEdgesGroupSelection,
  SVGLineElementSelection,
} from "@/model/store/svgElemsStore";
import {
  ensureConnectionEdgeMarkers,
  connectionArrowMarkerUrl,
  connectionBackArrowMarkerUrl,
} from "./connectionEdgeMarkers";
import { connectionLineEndpoints } from "./connectionLineGeometry";
import { CONNECTION_SELECTED_COLOR } from "./connectionColors";

let connectionClickHandler: ((edge: Edge) => void) | undefined;

export { CONNECTION_SELECTED_COLOR };

export function setPersistentEdgeClickHandler(
  handler: ((edge: Edge) => void) | undefined,
): void {
  connectionClickHandler = handler;
}

function matchesEndpoints(edge: Edge, selected: SelectedConnection): boolean {
  const sourceId = edge.source.data.id;
  const targetId = edge.target.data.id;
  if (sourceId === selected.sourceId && targetId === selected.targetId) {
    return true;
  }
  // A mutual connection is drawn as a single line, so it answers to a selection
  // of either of the two directed edges behind it.
  return (
    !!edge.bidirectional &&
    sourceId === selected.targetId &&
    targetId === selected.sourceId
  );
}

function isSelectedEdge(
  edge: Edge,
  selected: SelectedConnection | undefined,
): boolean {
  if (!selected) return false;
  if (!matchesEndpoints(edge, selected)) return false;
  // Match by type when both sides know it; otherwise fall back to the id pair
  // (edges materialised before connectionType was preserved still highlight).
  if (!selected.connectionType || !edge.connectionType) return true;
  return edge.connectionType === selected.connectionType;
}

export function bindPersistentEdgeElement(
  line: SVGLineElementSelection,
  edge: Edge,
): void {
  ensureConnectionEdgeMarkers();
  const k = (useZoomStore.getState() as ZoomStore).zoomLevel;
  const strokeW = getConnectionEdgeWidthPx(edge) / k;
  const lineW = Math.max(strokeW, 7.5 / k);
  const ends = connectionLineEndpoints(edge);
  const color = getLinkColour(edge);

  line
    .datum(edge)
    .attr("class", "persistent-graph-edge")
    .attr("x1", ends.x1)
    .attr("y1", ends.y1)
    .attr("x2", ends.x2)
    .attr("y2", ends.y2)
    .attr("display", getLinkDisplayValue(edge))
    .attr("stroke", color)
    .attr("stroke-opacity", getLinkOpacity(edge))
    .attr("stroke-width", lineW)
    .attr("stroke-linecap", "round")
    .attr("marker-end", connectionArrowMarkerUrl(false, color))
    .attr(
      "marker-start",
      connectionBackArrowMarkerUrl(false, !!edge.bidirectional, color),
    )
    .style("cursor", "pointer")
    .style("pointer-events", "stroke")
    .on("click", (event, d) => {
      event.stopPropagation();
      connectionClickHandler?.(d);
    });
}

export function updatePersistentEdgeAppearance(
  group: SVGEdgesGroupSelection,
  selectedConnection: SelectedConnection | undefined,
): void {
  const k = (useZoomStore.getState() as ZoomStore).zoomLevel;
  const lineWidth = (d: Edge) => Math.max(getConnectionEdgeWidthPx(d) / k, 7.5 / k);
  const selectedColor = CONNECTION_SELECTED_COLOR;

  group
    .selectAll<SVGLineElement, Edge>(".persistent-graph-edge")
    .each(function (d) {
      // Leaf circles keep a constant screen size, so where a line meets them
      // moves with the zoom level.
      const ends = connectionLineEndpoints(d);
      select(this)
        .attr("x1", ends.x1)
        .attr("y1", ends.y1)
        .attr("x2", ends.x2)
        .attr("y2", ends.y2);
    })
    .attr("stroke-width", (d) =>
      isSelectedEdge(d, selectedConnection) ? lineWidth(d) * 1.35 : lineWidth(d),
    )
    .attr("stroke", (d) =>
      isSelectedEdge(d, selectedConnection) ? selectedColor : getLinkColour(d),
    )
    .attr("stroke-opacity", (d) =>
      isSelectedEdge(d, selectedConnection) ? 1 : getLinkOpacity(d),
    )
    .attr("marker-end", (d) =>
      connectionArrowMarkerUrl(
        isSelectedEdge(d, selectedConnection),
        getLinkColour(d),
      ),
    )
    .attr("marker-start", (d) =>
      connectionBackArrowMarkerUrl(
        isSelectedEdge(d, selectedConnection),
        !!d.bidirectional,
        getLinkColour(d),
      ),
    );
}

/** The line already drawn between this edge's two nodes, either way round. */
function findConnectionLine(
  group: SVGEdgesGroupSelection,
  edge: Edge,
): SVGLineElement | null {
  const oneEnd = edge.source.data.id;
  const otherEnd = edge.target.data.id;
  let match: SVGLineElement | null = null;

  group
    .selectAll<SVGLineElement, Edge>(".persistent-graph-edge")
    .each(function (drawn) {
      if (match || drawn?.source?.data?.id == null || drawn?.target?.data?.id == null) {
        return;
      }
      if (
        edge.connectionType &&
        drawn.connectionType &&
        drawn.connectionType !== edge.connectionType
      ) {
        return;
      }
      const sourceId = drawn.source.data.id;
      const targetId = drawn.target.data.id;
      if (
        (sourceId === oneEnd && targetId === otherEnd) ||
        (sourceId === otherEnd && targetId === oneEnd)
      ) {
        match = this;
      }
    });

  return match;
}

/**
 * Draw a newly created connection, or fold it into the line already there.
 *
 * Connecting two nodes that are already connected the other way round makes the
 * pair mutual: the existing line grows a second arrowhead instead of a new line
 * being stacked on top of it.
 */
export function appendOrMergeConnectionEdge(
  group: SVGEdgesGroupSelection,
  edge: Edge,
): void {
  const existing = findConnectionLine(group, edge);
  if (!existing) {
    bindPersistentEdgeElement(group.append("line"), edge);
    return;
  }

  const line = select<SVGLineElement, Edge>(existing);
  const drawn = line.datum();
  const opposite = drawn.source.data.id !== edge.source.data.id;
  drawn.bidirectional = drawn.bidirectional || opposite || !!edge.bidirectional;
  bindPersistentEdgeElement(line, drawn);
}
