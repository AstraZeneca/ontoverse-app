import { select } from "d3";
import { BranchNodeByD3, Edge, EdgeKind } from "@/model/GraphDataModel";
import { getLinkColour, getLinkDisplayValue, getLinkOpacity } from "./HierarchyUtils";
import { GRAPH_CONFIG } from "@/components/graphs/GraphConfig";
import { ZoomStore, useZoomStore } from "@/model/store/zoomStore";
import { generateAllNodesConnections, generateTargetNodesConnections } from "./LineUtils";
import { SVGEdgesGroupSelection, SVGLineElementSelection, useSvgElemsStore } from "@/model/store/svgElemsStore";
import {
  bindPersistentEdgeElement,
  updatePersistentEdgeAppearance,
} from "./persistentEdgeInteraction";
import { markConnectionEndpointsInNodesDatum } from "./connectionEndpointGlow";
import {
  collapseBidirectionalConnections,
  connectionRenderKey,
} from "./bidirectionalConnections";
import { renderUpdatedNodeSizeAndStrokeAndVisibility } from "./NodeRenderHelper";
import type { SelectedConnection } from "../renderSelection";

/** User-created custom-connection links: drawn at all times (unlike hover-only similarity edges). */
export const renderPersistentGraphEdges = (
  linkSVGGroup: SVGEdgesGroupSelection,
  allEdges: Edge[],
): SVGLineElementSelection | null => {
  const data = collapseBidirectionalConnections(
    allEdges.filter((e) => e.type === EdgeKind.CUSTOM_CONNECTION),
  );
  if (!data.length) {
    return null;
  }

  const lines = linkSVGGroup
    .selectAll<SVGLineElement, Edge>(".persistent-graph-edge")
    .data(data, (d) => connectionRenderKey(d))
    .join("line") as unknown as SVGLineElementSelection;

  lines.each(function (d) {
    bindPersistentEdgeElement(
      select<SVGLineElement, Edge>(this as SVGLineElement),
      d,
    );
  });

  return lines;
};

export function refreshPersistentEdgeSelection(
  selectedConnection: SelectedConnection | undefined,
): void {
  highlightConnectionEndpoints(selectedConnection);

  const group =
    useSvgElemsStore.getState().connectionEdgesSVGGroup ??
    useSvgElemsStore.getState().edgesSVGGroup;
  if (!group) return;
  updatePersistentEdgeAppearance(group, selectedConnection);
}

/**
 * Make the circles at either end of the selected connection glow in its color.
 *
 * Both circle layers are covered because either end can be a leaf node or a
 * collection. Re-rendering them here keeps the highlight correct regardless of
 * the order a caller runs the node and edge passes in.
 */
function highlightConnectionEndpoints(
  selectedConnection: SelectedConnection | undefined,
): void {
  const { nodesCirclesInFront, collectionNodesCirclesInBack } =
    useSvgElemsStore.getState();

  for (const circles of [nodesCirclesInFront, collectionNodesCirclesInBack]) {
    if (!circles) continue;
    markConnectionEndpointsInNodesDatum(circles, selectedConnection);
    renderUpdatedNodeSizeAndStrokeAndVisibility(circles);
  }
}

export const removeAllEdgeLines = (linkSVGGroup: SVGEdgesGroupSelection) => {
  linkSVGGroup.selectAll('line').remove();
}

export const removeDirectEdgeLines = (linkSVGGroup: SVGEdgesGroupSelection) => {
  linkSVGGroup.selectAll('.directly-connected-line').remove();
}

export const removeSelectionEdgeLines = (linkSVGGroup: SVGEdgesGroupSelection) => {
  linkSVGGroup.selectAll('.selection-line').remove();
}

export const renderConnectedLines = (linkSVGGroup: SVGEdgesGroupSelection, directlyConnectedEgdesData:Edge[]): SVGLineElementSelection => {
  const currentZoomLevel = (useZoomStore.getState() as ZoomStore).zoomLevel;
  // Custom-connection edges are always drawn in the front layer; skip duplicates on hover.
  const hoverEdges = directlyConnectedEgdesData.filter(
    (e) => e.type !== EdgeKind.CUSTOM_CONNECTION,
  );

  return linkSVGGroup.selectAll('.directly-connected-line')
    .data(hoverEdges)
    .enter()
    .append('line')
    .attr('class', 'directly-connected-line')
    .attr('x1', d => d.source.x)
    .attr('y1', d => d.source.y)
    .attr('x2', d => d.target.x)
    .attr('y2', d => d.target.y)
    .attr('display', d => getLinkDisplayValue(d))
    .attr('stroke', d => getLinkColour(d))
    .attr("stroke-opacity", d => getLinkOpacity(d))
    .attr('stroke-width', GRAPH_CONFIG.edgeStrokeWidth / currentZoomLevel)
    .style('pointer-events', 'none');
}

export const renderLinesBetweenTargetAndClones = (linkSVGGroup: SVGEdgesGroupSelection, target:BranchNodeByD3, clonesSelection: BranchNodeByD3[], includeCloneCloneConnections:boolean):SVGLineElementSelection => {
  const currentZoomLevel = (useZoomStore.getState() as ZoomStore).zoomLevel;
  const allClonesEgdesData = includeCloneCloneConnections 
    ? generateAllNodesConnections(clonesSelection, EdgeKind.CLONE_LINK)
    : generateTargetNodesConnections(target, clonesSelection, EdgeKind.CLONE_LINK);
    
//console.log('renderLinesBetweenClones >>> clonesSelection', clonesSelection);
//console.log('renderLinesBetweenClones >>> linkSVGGroup', linkSVGGroup);
//console.log('renderLinesBetweenClones >>> allClonesEgdesData', allClonesEgdesData);
  
  return linkSVGGroup.selectAll('.selection-line')
    .data(allClonesEgdesData)
    .enter()
    .append('line')
    .attr('class', 'selection-line')
    .attr('x1', d => d.source.x)
    .attr('y1', d => d.source.y)
    .attr('x2', d => d.target.x)
    .attr('y2', d => d.target.y)
    .attr('display', d => getLinkDisplayValue(d))
    .attr('stroke', d => getLinkColour(d))
    .attr("stroke-opacity", d => getLinkOpacity(d))
    .attr('stroke-width', GRAPH_CONFIG.edgeStrokeWidth / currentZoomLevel);
}

export const udpateSelectionLinesAppearence = (linkSVGGroup: SVGEdgesGroupSelection, zoomLevel?:number) => {
  const currentZoomLevel = zoomLevel || (useZoomStore.getState() as ZoomStore).zoomLevel;

  linkSVGGroup.selectAll('.selection-line')
    .attr('display', d => getLinkDisplayValue(d as Edge))
    .attr('stroke', d => getLinkColour(d as Edge))
    .attr("stroke-opacity", d => getLinkOpacity(d as Edge))
    .attr('stroke-width', GRAPH_CONFIG.edgeStrokeWidth / currentZoomLevel);
}

