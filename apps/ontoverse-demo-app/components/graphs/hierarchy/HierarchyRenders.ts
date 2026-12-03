import { SVGCircleElementSelection, SVGEdgesGroupSelection, useSvgElemsStore } from "@/model/store/svgElemsStore";
import { GRAPH_CONFIG } from "@/components/graphs/GraphConfig";
import {
  getCloneRadius,
  getCloneStrokeColor,
  getCloneStrokeWidth,
  getLabelDisplayValue,
  getLabelFontSize,
  getLabelFontWeigh,
  getLabelStrokeColor,
  getLabelStrokeWidth,
} from "./utils/HierarchyUtils";
import { removeAllEdgeLines, removeDirectEdgeLines, renderConnectedLines } from "./utils/LineRenderHelper";
import { getEgdesDataConnectedToNode } from "./utils/LineUtils";
import { renderCloneNodesWithStroke } from "./utils/NodeRenderHelper";
import { getCloneNodesFromEdges, } from "./utils/NodeUtils";
import { BranchNodeByD3, Edge, NodeKind, TreeNode } from "@/model/GraphDataModel";
import { ZoomStore, useZoomStore } from "@/model/store/zoomStore";

export const SHOW_TOPIC_CIRCLES = false;

/** Visible labels with transparent hit-target nodes. */
export const renderNodesWithLabels = (
  descendants: BranchNodeByD3[],
  graphMaxLevel: number,
  edgesData: Edge[],
  onNodeClick:  (targetNode:BranchNodeByD3) => void ,
) => {
  
  const _selectedNodesIds = [];
  console.log('graphMaxLevel', graphMaxLevel);
  
  /***
   * LINK
   */
  useSvgElemsStore.setState(state => {
    const edgesSVGGroup = state.graphSVGGroup?.append('g')
      .attr('class', 'edges-group')
      .attr('stroke-linecap', 'round') // link stroke linecap
      // .attr('stroke-opacity', 0.6) // link stroke opacity
      // .attr('stroke-width', '')
      // .style('display', 'unset')
    return {
      edgesSVGGroup: edgesSVGGroup as unknown as SVGEdgesGroupSelection,
      allEdgeLines: edgesSVGGroup?.selectAll('line')
    };
  });



  /***
   * NODES
   */

  const nodesInFrontGroup = useSvgElemsStore.getState().graphSVGGroup?.append('g')//the group for all the nodes (circles)
    .attr('class', 'nodesInFrontGroup')
    .attr('fill', 'currentColor') // node stroke fill (if not using a group color encoding)
    .attr('stroke-width', GRAPH_CONFIG.nodeStrokeWidth) // node stroke width, in pixels
    .attr('stroke', '#fff') // node stroke color

  useSvgElemsStore.setState({
    nodesCirclesWithLabelSVGGroup: nodesInFrontGroup?.selectAll('g')
    .attr('class', 'nodesCirclesWithLabelSVGGroup')
    .data(descendants)
    .enter().append('g') //to group a circle with a label
    .attr('transform', d => `translate(${d.x},${d.y})`)
    // .call(drag(simulation));
  });



  useSvgElemsStore.setState( (state) => ({
    nodesCirclesInFront: state.nodesCirclesWithLabelSVGGroup?.append('circle')
      .attr('r', d => getCloneRadius(d))
      .attr('id', (d) => 'c' + d.data.id)
      .attr("fill", d => d.data.typeNumber !== 1 ? "#FFF" : "#fff")
      .attr("fill-opacity", d => d.data.typeNumber !== 1 ? 1 : 0.1)
      .attr('stroke', d => getCloneStrokeColor(d))
      .attr('stroke-width', d => getCloneStrokeWidth(d))//d.selected ? getCloneStrokeWidth(d) : 0)
      // .attr("stroke-width", d => getLabelStrokeWidth(d.data?.graphLevel, graphMaxLevel))
      .attr("stroke-opacity", 1)
      .attr('display', d => (SHOW_TOPIC_CIRCLES || d.data.typeNumber !== 1) && getCloneRadius(d)>2? 'unset' : 'none')
  }));

  useSvgElemsStore.getState().nodesCirclesWithLabelSVGGroup?.filter(d => d.data.typeNumber > 1)// exclude collection nodes
    .on('mouseenter', (e, targetNodeDatum) => {


      const egdesDataConnectedToNode = getEgdesDataConnectedToNode(targetNodeDatum, edgesData);//All edges connected to the node
      const cloneNodes = getCloneNodesFromEdges(useSvgElemsStore.getState().nodesCirclesInFront as SVGCircleElementSelection , egdesDataConnectedToNode, targetNodeDatum);//LINKED CIRCLES

      useSvgElemsStore.getState().allEdgeLines = renderConnectedLines(useSvgElemsStore.getState().edgesSVGGroup as SVGEdgesGroupSelection, egdesDataConnectedToNode); // SVG's LINES of the LINK
      renderCloneNodesWithStroke(targetNodeDatum, cloneNodes);


    }).on('mouseleave', (e) => {
      useSvgElemsStore.getState().nodesCirclesInFront
        ?.attr('stroke', (d) => getCloneStrokeColor(d))
        .attr('stroke-width', d => getCloneStrokeWidth(d))

      removeDirectEdgeLines( useSvgElemsStore.getState().edgesSVGGroup as SVGEdgesGroupSelection);

    }).on('click', (e, d) => {
      removeAllEdgeLines( useSvgElemsStore.getState().edgesSVGGroup as SVGEdgesGroupSelection);
      onNodeClick(d);
    });

  useSvgElemsStore.setState( (state) => ({
    nodesLabels: state.nodesCirclesWithLabelSVGGroup?.append('text')
      .attr('y', d => (-d.data.titleInLines.length - 1) * 0.5)
      .text((d):string => {
        // console.log({g:d.data.typeNumber === NodeKind.Collection, l:d.data.label, t:d.data.title, d:d}); 
        return d.data.typeNumber !== NodeKind.Collection ? d.data.label : d.data.title;
      })
    .style('display', d => getLabelDisplayValue(d.data.graphLevel, graphMaxLevel, 1))
    .style('font-size', d => getLabelFontSize(d.data.graphLevel, 1))
    .style('font-weight', d => getLabelFontWeigh(d.data.graphLevel))//400)
    .style('stroke', d => getLabelStrokeColor(d.data.graphLevel))
    .style('stroke-width', d => getLabelStrokeWidth(d.data.graphLevel, graphMaxLevel, 1))//'1px')
    .style('stroke-linecap', 'butt')
    .style('stroke-linejoin', 'miter')
    .style('paint-order', 'stroke')
    // .style('pointer-events', 'none')
    .attr('text-anchor', 'middle')
  }));
  
  /** tspan lines */
  useSvgElemsStore.setState( (state) => ({
    nodesSubLabels1: state.nodesLabels?.append('tspan')
      .text(d => d.data.typeNumber !== NodeKind.Collection ? d.data.titleInLines[0] : '')//.substring(0, 40)
      // .text(d => !d.grouping ? d.title : '')//.substring(0, 40)
      .attr('text-anchor', 'middle')
      .attr("x", 0)
      .attr("y", d => (-d.data.titleInLines.length - 0) * 0.5)
      .style('display', 'none'),
    nodesSubLabels2: state.nodesLabels?.append('tspan')
      .text(d => d.data.typeNumber !== NodeKind.Collection && d.data.titleInLines[1] ? d.data.titleInLines[1] : '')//.substring(0, 40)
      // .text(d => !d.grouping ? d.title : '')//.substring(0, 40)
      .attr('text-anchor', 'middle')
      .attr("x", 0)
      .attr("y", d => (-d.data.titleInLines.length + 1) * 0.5)
      .style('display', 'none'),
    nodesSubLabels3: state.nodesLabels?.append('tspan')
      .text(d => d.data.typeNumber !== NodeKind.Collection && d.data.titleInLines[2] ? d.data.titleInLines[2] : '')//.substring(0, 40)
      // .text(d => !d.grouping ? d.title : '')//.substring(0, 40)
      .attr('text-anchor', 'middle')
      .attr("x", 0)
      .attr("y", d => (-d.data.titleInLines.length + 2) * 0.5)
      .style('display', 'none'),
  }));


  //Sets the mouse over Tooltip
  useSvgElemsStore.getState().nodesCirclesWithLabelSVGGroup?.append('title').text(d => d.data.title);

}


