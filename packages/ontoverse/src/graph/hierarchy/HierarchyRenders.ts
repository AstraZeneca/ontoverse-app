import { SVGCircleElementSelection, SVGEdgesGroupSelection, useSvgElemsStore } from "@/model/store/svgElemsStore";
import { GRAPH_CONFIG } from "@/components/graphs/GraphConfig";
import {
  applyNodeLabelDy,
  getCloneRadius,
  isNodeCircleLargeEnough,
  getCloneStrokeColor,
  getCloneStrokeWidth,
  getLabelDisplayValue,
  getLabelFontSize,
  getLabelFontWeigh,
  getLabelStrokeColor,
  getLabelStrokeWidth,
  isPackRootNode,
} from "./utils/HierarchyUtils";
import { removeDirectEdgeLines, renderConnectedLines, renderPersistentGraphEdges } from "./utils/LineRenderHelper";
import { getEgdesDataConnectedToNode } from "./utils/LineUtils";
import { applyCollectionClickability, renderCloneNodesWithStroke } from "./utils/NodeRenderHelper";
import { getCloneNodesFromEdges, } from "./utils/NodeUtils";
import { BranchNodeByD3, Edge, NodeKind, TreeNode } from "@/model/GraphDataModel";
import { ZoomStore, useZoomStore } from "@/model/store/zoomStore";
import { getCurrentGraphRuntime, runInGraphRuntime } from "@/components/graphs/runtimeBridge";
import { syncMultiSelectFromModifierEvent } from "@/model/store/useSelection";

const isCollectionNode = (d: BranchNodeByD3) =>
  d.data.typeNumber === NodeKind.Collection;

const nodeCircleVisible = (d: BranchNodeByD3) =>
  !isPackRootNode(d) &&
  (GRAPH_CONFIG.showTopicCircles || !isCollectionNode(d)) &&
  isNodeCircleLargeEnough(d);

/***
 * NODES with LABELS in Front on the view
 * SVG layer order (back → front):
 *   1. hover/selection edges
 *   2. collection (topic) circles
 *   3. custom-connection edges
 *   4. leaf item/clone circles
 *   5. labels
 */
export const renderNodesWithLabels = (
  descendants: BranchNodeByD3[],
  graphMaxLevel: number,
  edgesData: Edge[],
  onNodeClick:  (targetNode:BranchNodeByD3) => void ,
) => {
  
  const _selectedNodesIds = [];
  console.log('graphMaxLevel', graphMaxLevel);

  const collectionDescendants = descendants.filter(
    (d) => isCollectionNode(d) && !isPackRootNode(d),
  );
  const leafDescendants = descendants.filter((d) => !isCollectionNode(d));

  /*** Hover / selection edges (below all node circles) */
  useSvgElemsStore.setState((state) => {
    const edgesSVGGroup = state.graphSVGGroup
      ?.append("g")
      .attr("class", "edges-group")
      .attr("stroke-linecap", "round");
    const edgesGroup = edgesSVGGroup as unknown as SVGEdgesGroupSelection;
    return {
      edgesSVGGroup: edgesGroup,
      allEdgeLines: edgesSVGGroup?.selectAll("line"),
    };
  });

  /*** Collection (topic) circles */
  const collectionNodesGroup = useSvgElemsStore
    .getState()
    .graphSVGGroup?.append("g")
    .attr("class", "collectionNodesGroup")
    .attr("fill", "currentColor")
    .attr("stroke-width", GRAPH_CONFIG.nodeStrokeWidth)
    .attr("stroke", "#fff");

  const collectionNodeGroups = collectionNodesGroup
    ?.selectAll("g")
    .data(collectionDescendants)
    .enter()
    .append("g")
    .attr("class", "collectionNodeCircleGroup")
    .attr("transform", (d) => `translate(${d.x},${d.y})`);

  const collectionNodesCirclesInBack = collectionNodeGroups?.append("circle")
    .attr("r", (d) => getCloneRadius(d))
    .attr("id", (d) => "c" + d.data.id)
    .attr("fill", "#fff")
    .attr("fill-opacity", 0.1)
    .attr("stroke", (d) => getCloneStrokeColor(d))
    .attr("stroke-width", (d) => getCloneStrokeWidth(d))
    .attr("stroke-opacity", 1)
    .attr("display", (d) => (nodeCircleVisible(d) ? "unset" : "none"));

  collectionNodeGroups?.append("title").text((d) => d.data.title);

  /*** Custom-connection edges — above collections, below leaf nodes */
  const connectionEdgesSVGGroup = useSvgElemsStore
    .getState()
    .graphSVGGroup?.append("g")
    .attr("class", "connection-edges-group")
    .attr("stroke-linecap", "round") as unknown as SVGEdgesGroupSelection;

  const persistentEdgeLines = renderPersistentGraphEdges(
    connectionEdgesSVGGroup,
    edgesData,
  );

  useSvgElemsStore.setState({
    collectionNodesCirclesInBack,
    connectionEdgesSVGGroup,
  });

  /*** Leaf item / clone circles (interactive, on top of custom-connection edges) */
  const leafNodesGroup = useSvgElemsStore
    .getState()
    .graphSVGGroup?.append("g")
    .attr("class", "leafNodesGroup")
    .attr("fill", "currentColor")
    .attr("stroke-width", GRAPH_CONFIG.nodeStrokeWidth)
    .attr("stroke", "#fff");

  useSvgElemsStore.setState({
    nodesCirclesWithLabelSVGGroup: leafNodesGroup
      ?.selectAll("g")
      .data(leafDescendants)
      .enter()
      .append("g")
      .attr("class", "nodeCircleGroup")
      .attr("transform", (d) => `translate(${d.x},${d.y})`),
  });

  useSvgElemsStore.setState((state) => ({
    nodesCirclesInFront: state.nodesCirclesWithLabelSVGGroup?.append("circle")
      .attr("r", (d) => getCloneRadius(d))
      .attr("id", (d) => "c" + d.data.id)
      .attr("fill", (d) => (GRAPH_CONFIG.fillItemsWithNodeColor && d.data.color) || "#FFF")
      .attr("fill-opacity", 1)
      .attr("stroke", (d) => getCloneStrokeColor(d))
      .attr("stroke-width", (d) => getCloneStrokeWidth(d))
      .attr("stroke-opacity", 1)
      .attr("display", (d) => (nodeCircleVisible(d) ? "unset" : "none")),
  }));

  if (persistentEdgeLines) {
    useSvgElemsStore.setState({ allEdgeLines: persistentEdgeLines });
  }

  // Node event handlers fire on user interaction, long after this init pass, so
  // no runtime is "active" then. Capture THIS graph's runtime now and re-enter it
  // in each handler so the global svg/zoom singletons reflect the graph the user
  // is actually interacting with (essential for multiple graphs on one page).
  const graphRuntime = getCurrentGraphRuntime();
  const inGraphRuntime = <T,>(fn: () => T): T =>
    graphRuntime ? runInGraphRuntime(graphRuntime, fn) : fn();

  // Collection circles sit behind leaves and used to ignore pointer events so
  // pan/zoom still worked on the empty interior. Treat a click (not a drag) as
  // selecting the collection; pan still bubbles to the SVG zoom behaviour.
  const CLICK_DRAG_THRESHOLD_PX = 6;
  let collectionPointerDown: { x: number; y: number } | null = null;
  collectionNodesCirclesInBack
    ?.on("mousedown", (event: MouseEvent) => {
      collectionPointerDown = { x: event.clientX, y: event.clientY };
    })
    .on("click", (event: MouseEvent, d) =>
      inGraphRuntime(() => {
        if (!GRAPH_CONFIG.clickableCollections) return;
        const start = collectionPointerDown;
        collectionPointerDown = null;
        if (
          start &&
          Math.hypot(event.clientX - start.x, event.clientY - start.y) >
            CLICK_DRAG_THRESHOLD_PX
        ) {
          return;
        }
        syncMultiSelectFromModifierEvent(event);
        onNodeClick(d);
      }),
    );

  /** MOUSE OVER (ENTER) — leaf nodes only */
  useSvgElemsStore.getState().nodesCirclesWithLabelSVGGroup
    .on('mouseenter', (e, targetNodeDatum) => inGraphRuntime(() => {


      const egdesDataConnectedToNode = getEgdesDataConnectedToNode(targetNodeDatum, edgesData);//All edges connected to the node
      const cloneNodes = getCloneNodesFromEdges(useSvgElemsStore.getState().nodesCirclesInFront as SVGCircleElementSelection , egdesDataConnectedToNode, targetNodeDatum);//LINKED CIRCLES

      const edgesSVGGroup = useSvgElemsStore.getState().edgesSVGGroup;
      if (edgesSVGGroup) {
        useSvgElemsStore.getState().allEdgeLines = renderConnectedLines(edgesSVGGroup as SVGEdgesGroupSelection, egdesDataConnectedToNode); // SVG's LINES of the LINK
      }
      renderCloneNodesWithStroke(targetNodeDatum, cloneNodes);


    //console.log('on HOVER >> targetNodeDatum.data.id', targetNodeDatum.data.id);
    //console.log('on HOVER >> cloneNodes.size()', cloneNodes.size(), 'cloneNodes', cloneNodes);
    //console.log('on HOVER >> egdesDataConnectedToNode', egdesDataConnectedToNode);


      /** MOUSE OUT (LEAVE) */
    })).on('mouseleave', (e) => inGraphRuntime(() => {
      useSvgElemsStore.getState().nodesCirclesInFront
        ?.attr('stroke', (d) => getCloneStrokeColor(d))
        .attr('stroke-width', d => getCloneStrokeWidth(d))

      // removeAllEdgeLinesExeptFromSelectedNodes( useSvgElemsStore.getState().edgesSVGGroup);
      const edgesSVGGroup = useSvgElemsStore.getState().edgesSVGGroup;
      if (edgesSVGGroup) removeDirectEdgeLines(edgesSVGGroup as SVGEdgesGroupSelection);

      /** MOUSE CLICK */
    })).on('click', (e: MouseEvent, d) => inGraphRuntime(() => { // on CLICK selects/deselects the node
    //console.log('HerrarchyRenders >> node click > d:', d);
      const edgesSVGGroup = useSvgElemsStore.getState().edgesSVGGroup;
      if (edgesSVGGroup) removeDirectEdgeLines(edgesSVGGroup as SVGEdgesGroupSelection);

      syncMultiSelectFromModifierEvent(e);
      onNodeClick(d);


      /*
      const filteredLinkData = edgesData.filter(linkD => linkD.source.data.id === currentTargetNodeD.data.id || linkD.target.data.id === currentTargetNodeD.data.id);
    //console.log({ nf: edgesData, f: filteredLinkData, _currentZoomLevel:xxxx });

      filteredLinkData.sort(sortEdges)
      // SVG's LINES of the LINK
       useSvgElemsStore.getState().edgeLines =  useSvgElemsStore.getState().edgesSVGGroup.selectAll('line')
        .data(filteredLinkData)
        .enter()
        .append('line')
        .attr('x1', d => d.source.x)
        .attr('y1', d => d.source.y)
        .attr('x2', d => d.target.x)
        .attr('y2', d => d.target.y)
        .attr('display', d => getLinkDisplayValue(d))//(d) => d.visible ? 'unset' : 'none') //set filtered links only
        .attr('stroke', d => getLinkColour(d)) //set filtered links only
        .attr("stroke-opacity", d => getLinkOpacity(d))
        .attr('stroke-width', GRAPH_CONFIG.edgeStrokeWidth / zoomLevel);
*/


      /*
            //LINKED CIRCLES 
            const connectedCircles = useSvgElemsStore.getState().nodesCirclesInFront.filter(nodeD => {
                const selectedLinkLinesWithTheNode =  useSvgElemsStore.getState().edgeLines.filter(selectedLinkD =>
                selectedLinkD.source.data.id === nodeD.data.id || selectedLinkD.target.data.id === nodeD.data.id)
              return selectedLinkLinesWithTheNode.size() > 0//Links pointing to the nodeD
            });
            
      
            const targetItemId = currentTargetNodeD.data.props.itemID;
          //console.log('on HOVER >> connectedCircles',connectedCircles, 'targetItemId',targetItemId);
            if (targetItemId) { //it's an item node, not a topic node
              connectedCircles
                .attr('r',  d => getCloneRadius(d))//might need to increase radiu by half of the stroke width
                .attr('stroke', d => (d.data.props.itemID === targetItemId) ? '#000' : getCloneStrokeColor(d))//show stroke only on clones and the target
                .attr('stroke-width',   d => (getCloneStrokeWidth(d) || 2) / xxxxxxx());//CIRCLE stroke on MOUSE ENTER 
            }
            */
      // onNodeClick(currentTargetNodeD);

      // console.log(' HierarchyRender => on Node Click => event', e, 'nodeD', d);
      // d3Select(e.srcElement)//e.path[0])//[circle, g, g, g.chart11, g.root-chart, svg, div#chartContainer,.../ /...div#root, body, html, document, Window]
      // .attr('stroke-opacity', 1)
      // .attr('stroke', '#00F') //CIRCLE stroke on CLICK (selected)

      // useSvgElemsStore.getState().nodesCirclesInFront
      //   .attr('stroke-opacity', 0)
      //   .attr('stroke',  '#999')
      //  useSvgElemsStore.getState().edgeLines.attr('stroke-width', GRAPH_CONFIG.strokeWidth/currentZoomTransform.k);
    }));

  /***
   * LABELS — separate layer on top of all node circles (incl. collection labels)
   */
  const nodesLabelsFrontGroup = useSvgElemsStore.getState().graphSVGGroup?.append('g')
    .attr('class', 'nodesLabelsFrontGroup')
    .style('pointer-events', 'none');

  const labelGroups = nodesLabelsFrontGroup?.selectAll('g')
    .data(descendants)
    .enter()
    .append('g')
    .attr('class', 'nodeLabelGroup')
    .style('pointer-events', 'none')
    .attr('transform', d => `translate(${d.x},${d.y})`);

  useSvgElemsStore.setState( (state) => ({
    nodesLabels: labelGroups?.append('text')
      .attr('y', d => (-d.data.titleInLines.length - 1) * 0.5)
      .text((d): string => {
        if (d.data.typeNumber === NodeKind.Collection) return d.data.title;
        return d.data.label || d.data.titleInLines[0] || "";
      })
    .style('display', d => isPackRootNode(d) ? 'none' : getLabelDisplayValue(d.data.typeNumber, d.data.graphLevel, graphMaxLevel, 1))
    .style('font-size', d => getLabelFontSize(d.data.typeNumber, d.data.graphLevel, 1))
    .style('font-weight', d => getLabelFontWeigh(d.data.typeNumber, d.data.graphLevel))
    .style('stroke', d => getLabelStrokeColor(d.data.typeNumber, d.data.graphLevel))
    .style('stroke-width', d => getLabelStrokeWidth(d.data.typeNumber, d.data.graphLevel, graphMaxLevel, 1))
    .style('stroke-linecap', d =>
      d.data.typeNumber !== NodeKind.Collection ? 'round' : 'butt',
    )
    .style('stroke-linejoin', d =>
      d.data.typeNumber !== NodeKind.Collection ? 'round' : 'miter',
    )
    .style('paint-order', 'stroke')
    .style('pointer-events', 'none')
    .attr('text-anchor', 'middle')
  }));
  
  /** tspan lines */
  useSvgElemsStore.setState( (state) => ({
    nodesSubLabels1: state.nodesLabels?.append('tspan')
      .text(d => d.data.typeNumber !== NodeKind.Collection ? d.data.titleInLines[0] : '')
      .attr('text-anchor', 'middle')
      .attr("x", 0)
      // .attr("y", d => (-d.data.titleInLines.length - 0) * 0.5)
      .attr("y", d => applyNodeLabelDy((-d.data.titleInLines.length - 0) * 0.5))
      .style('display', 'none'),
    nodesSubLabels2: state.nodesLabels?.append('tspan')
      .text(d => d.data.typeNumber !== NodeKind.Collection && d.data.titleInLines[1] ? d.data.titleInLines[1] : '')
      .attr('text-anchor', 'middle')
      .attr("x", 0)
      // .attr("y", d => (-d.data.titleInLines.length + 1) * 0.5)
      .attr("y", d => applyNodeLabelDy((-d.data.titleInLines.length + 1) * 0.5))
      .style('display', 'none'),
    nodesSubLabels3: state.nodesLabels?.append('tspan')
      .text(d => d.data.typeNumber !== NodeKind.Collection && d.data.titleInLines[2] ? d.data.titleInLines[2] : '')
      .attr('text-anchor', 'middle')
      .attr("x", 0)
      // .attr("y", d => (-d.data.titleInLines.length + 2) * 0.5)
      .attr("y", d => applyNodeLabelDy((-d.data.titleInLines.length + 2) * 0.5))
      .style('display', 'none'),
  }));


  //Sets the mouse over Tooltip
  useSvgElemsStore.getState().nodesCirclesWithLabelSVGGroup?.append("title").text((d) => d.data.title);

  applyCollectionClickability(GRAPH_CONFIG.clickableCollections);
}


