
import { BranchNodeByD3, Edge, EdgeKind } from "@/model/GraphDataModel";
import { NodesSelection } from "../renderSelection";
import { SVGCircleElementSelection } from "@/model/store/svgElemsStore";


export const getCloneNodesFromEdges = (
  allNodesCirclesInFront: SVGCircleElementSelection,
  allEgdesDataConnectedToNode: Edge[],
  targetNodeDatum: BranchNodeByD3,
) : SVGCircleElementSelection => {
  const cloneEdgesData = allEgdesDataConnectedToNode.filter((edgeD)=> edgeD.type === EdgeKind.CLONE_LINK);
  
  if (cloneEdgesData.length === 0){
    return allNodesCirclesInFront.filter(node => targetNodeDatum.data.id ===(node as BranchNodeByD3).data.id);
  }

  return allNodesCirclesInFront.filter(node => {
    const nodeData = (node as BranchNodeByD3).data;
    return cloneEdgesData.some((cloneConnectedEdge) => {
      return cloneConnectedEdge.source.data.id === nodeData.id || cloneConnectedEdge.target.data.id === nodeData.id;
    });
  });
}

export const markSelectionInNodesDatum = (nodesCirclesInFront:SVGCircleElementSelection, {lastSelectedNodeData, clonesSelection }:NodesSelection) => {
  const selectedIds = new Set(clonesSelection.map((clone) => clone.data.id));
  nodesCirclesInFront.each((d) =>  {
    d.lastSelected = !!lastSelectedNodeData
      && lastSelectedNodeData.data.id === d.data.id;
    d.selected = d.lastSelected || selectedIds.has(d.data.id);
  });
}

/** Highlight the collection(s) selected as a side-panel filter (topic circle outline). */
export const markCollectionFilterInNodesDatum = (
  collectionCircles: SVGCircleElementSelection,
  selectedCollectionNodeIds: number[],
) => {
  const selected = new Set(selectedCollectionNodeIds);
  collectionCircles.each((d) => {
    const isFiltered = selected.has(d.data.id);
    d.lastSelected = isFiltered;
    d.selected = isFiltered;
  });
};

      