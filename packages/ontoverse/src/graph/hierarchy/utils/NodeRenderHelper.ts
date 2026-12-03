import { getCloneRadius, getCloneStrokeColor, getCloneStrokeWidth, isNodeCircleLargeEnough, isPackRootNode } from "./HierarchyUtils";
import { BranchNodeByD3 } from "@/model/GraphDataModel";
import { SVGCircleElementSelection, useSvgElemsStore } from "@/model/store/svgElemsStore";
import { GRAPH_CONFIG } from "@/components/graphs/GraphConfig";
import { ZoomStore, useZoomStore } from "@/model/store/zoomStore";
import { applyConnectionFilterToDisplay } from "./connectionFilterVisibility";
import { connectionEndpointFilter } from "./connectionEndpointGlow";

function nodeEligibleForDisplay(d: BranchNodeByD3): boolean {
  return (
    !isPackRootNode(d) &&
    (GRAPH_CONFIG.showTopicCircles || d.data.typeNumber !== 1)
  );
}

function getNodeCircleBaseDisplay(d: BranchNodeByD3, zoomLevel: number): string {
  if (!nodeEligibleForDisplay(d)) return "none";
  if (zoomLevel < 4 && !isNodeCircleLargeEnough(d)) return "none";
  return "unset";
}

export const renderUpdatedNodeSizeAndStrokeAndVisibility = (nodesCirclesInFront:SVGCircleElementSelection) => {
  const { zoomLevel } = useZoomStore.getState() as ZoomStore;
  useZoomStore.setState({ smallNodesShown: zoomLevel >= 4 });

  nodesCirclesInFront
    .attr('r', d => getCloneRadius(d))
    .attr('stroke', d => getCloneStrokeColor(d))
    .attr('stroke-width', d => getCloneStrokeWidth(d))
    .attr('filter', d => connectionEndpointFilter(d))
    .attr('display', d => {
      const base = getNodeCircleBaseDisplay(d, zoomLevel);
      return applyConnectionFilterToDisplay(d, base);
    });
}

/** Enable or disable pointer hits on collection circles. Labels never capture
 *  clicks: they sit in a layer above every node, so an overlapping collection
 *  or item title would otherwise steal the hit from the circle underneath. */
export function applyCollectionClickability(enabled: boolean): void {
  const pointer = enabled ? "all" : "none";
  const cursor = enabled ? "pointer" : null;
  const { collectionNodesCirclesInBack, nodesLabels } = useSvgElemsStore.getState();
  collectionNodesCirclesInBack
    ?.style("pointer-events", pointer)
    .style("cursor", cursor);
  nodesLabels
    ?.style("pointer-events", "none")
    .style("cursor", null);
}




const itemIdFromDatum = (d: BranchNodeByD3): number | undefined =>
  (d.data.props as { itemID?: number }).itemID;

export const renderCloneNodesWithStroke = (targetNodeDatum:BranchNodeByD3, cloneNodes:SVGCircleElementSelection) => {
  const targetItemId = itemIdFromDatum(targetNodeDatum) as number;
  cloneNodes
    .attr('r',  d => getCloneRadius(d))
    .attr('stroke', d => (itemIdFromDatum(d) === targetItemId) ? '#000' : getCloneStrokeColor(d))//show stroke only on clones and the target
    .attr('stroke-width',   d => getCloneStrokeWidth(d))//CIRCLE stroke on MOUSE ENTER 
}
