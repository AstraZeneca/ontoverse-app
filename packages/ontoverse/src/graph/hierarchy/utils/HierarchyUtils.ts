import { EdgeKind, Edge, BranchNodeByD3, NodeKind } from "@/model/GraphDataModel";
// EdgeKind members are domain-neutral semantic categories (see GraphDataModel).
import { ZoomStore, useZoomStore } from "@/model/store/zoomStore";
import { GRAPH_CONFIG } from "@/components/graphs/GraphConfig";
import {
  connectionTypeColor,
  connectionTypeWidthPx,
} from "@/components/graphs/connectionTypeStyles";
import { CONNECTION_SELECTED_COLOR } from "./connectionColors";
import { applyLabelVisibilityMode } from "@/components/graphs/labelVisibility";
import { useLabelVisibilityStore } from "@/model/store/labelVisibilityStore";

export const COLOR_LEVELS = [
  "black",
  "darkgrey", // Light Blue
  "#7FFFD4", // Aquamarine
  // "#ADFF2F", // Green Yellow
  "#FFFF00", // Green Yellow
  // "#FFB700", // Gold
  "#FF8500",  // Orange Red
  "#FF00FF",  // Orange Red
];

export function getCloneStrokeColor(d: BranchNodeByD3){
  // An endpoint of the selected connection takes the connection's own color, so
  // the line and the circles it joins read as one highlighted unit.
  return d.connectionEndpoint ? CONNECTION_SELECTED_COLOR
    : d.lastSelected ? '#8c0f61' 
    : d.selected ? '#00f'
    : 'black';//'none';
}
export function getCloneStrokeWidth(d: BranchNodeByD3) {
  const zoomLevel = (useZoomStore.getState() as ZoomStore).zoomLevel;
  if (d.connectionEndpoint) {
    // Roughly the weight of the connection line itself.
    const width = Math.max(
      GRAPH_CONFIG.nodeStrokeWidth,
      GRAPH_CONFIG.connectionEdgeWidthPx * 1.5,
    );
    return width / zoomLevel;
  }
  return d.selected ?  GRAPH_CONFIG.nodeStrokeWidth/zoomLevel : 0.5/zoomLevel;
}
// Adjusted radius; leaf nodes (items/clones) stay constant screen size while zooming.
export function getCloneRadius(d: BranchNodeByD3) {
  if (d.data.typeNumber === NodeKind.Collection) {
    return d.r;
  }

  const zoomLevel = (useZoomStore.getState() as ZoomStore).zoomLevel || 1;
  const screenR =
    0.25 * d.r +
    (d.selected ? GRAPH_CONFIG.nodeStrokeWidth * 0.5 : 0);
  return screenR / zoomLevel;
}

/** Apparent leaf-node radius in screen pixels (zoom-invariant). */
export function getLeafScreenRadiusPx(d: BranchNodeByD3): number {
  if (d.data.typeNumber === NodeKind.Collection) {
    const k = (useZoomStore.getState() as ZoomStore).zoomLevel || 1;
    return getCloneRadius(d) * k;
  }
  return (
    0.25 * d.r +
    (d.selected ? GRAPH_CONFIG.nodeStrokeWidth * 0.5 : 0)
  );
}

export function isNodeCircleLargeEnough(d: BranchNodeByD3, minSize = 2): boolean {
  if (d.data.typeNumber === NodeKind.Collection) {
    return getCloneRadius(d) > minSize;
  }
  return getLeafScreenRadiusPx(d) > minSize;
}

/** D3 pack root (depth 0) — layout container only, not drawn as a circle. */
export function isPackRootNode(d: BranchNodeByD3): boolean {
  return d.depth === 0;
}


// export function getNodeStrokeColor(d:BranchNodeByD3) {
//   return (d.data.typeNumber > 1 || d.data?.collectionLeaf)
//     ? d.data.color
//     : COLOR_LEVELS[d.data?.graphLevel || 0];
// }

/** Item/clone nodes — not collection/topic nodes (graphLevel alone is unreliable on leaf nodes). */
export function isItemNode(typeNumber: NodeKind): boolean {
  return typeNumber !== NodeKind.Collection;
}

export function getLabelFontSize(typeNumber: NodeKind, graphLevel: number, zoomLevel: number) {
  const fontSize = isItemNode(typeNumber) || graphLevel <= 0 ? 18
                 : graphLevel === 1 ? 32: 22;

  return `${fontSize / zoomLevel}px`;
};

export function getLabelFontWeigh(typeNumber: NodeKind, graphLevel: number) {
  return isItemNode(typeNumber) || graphLevel <= 0 ? 400 : 600;
};

export function getLabelStrokeColor(typeNumber: NodeKind, graphLevel: number) {
  if (isItemNode(typeNumber)) {
    return GRAPH_CONFIG.itemLabelStroke ?? "none";
  }
  if (graphLevel <= 0) {
    return "none";
  }

  return "#f3dfec";
};

export function applyNodeLabelDy(y: number): number {
  const dy = GRAPH_CONFIG.nodeLabelDY;
  if (dy === undefined || dy === null) return y;
  return y + dy;
}

export const getLabelStrokeWidth = (
  typeNumber: NodeKind,
  graphLevel: number,
  _graphMaxLevel: number,
  zoomLevel: number = 1,
) => {
  if (isItemNode(typeNumber)) {
    return (GRAPH_CONFIG.itemLabelStrokeWidth ?? 0.3) / zoomLevel;
  }
  const w =
    isNaN(graphLevel) || graphLevel < 0
      ? 0.3
      : graphLevel === 1
        ? 6
        : graphLevel === 2
          ? 4
          : graphLevel === 3
            ? 2
            : graphLevel === 4
              ? 1
              : 0.5;
  return w / zoomLevel;
};

export function getLabelDisplayValue(
  typeNumber: NodeKind,
  graphLevel: number,
  graphMaxLevel: number,
  zoomLevel: number,
) {
  const item = isItemNode(typeNumber);
  const range = item
    ? GRAPH_CONFIG.showItemNodeLabelAtZoomLevel
    : GRAPH_CONFIG.collectionZoom[graphLevel];

  // Depth beyond the configured levels -> keep hidden instead of crashing.
  if (!range) return 'none';

  const { min, max } = range;
  const zoomDisplay = (zoomLevel >= min && zoomLevel <= max) ? 'unset' : 'none';
  // Kind filter sits on top of zoom: "all" is this zoom result unchanged.
  return applyLabelVisibilityMode(
    item,
    useLabelVisibilityStore.getState().mode,
    zoomDisplay,
  );
};

export function getSubLabelDisplayValue(isItemNode:boolean, zoomLevel:number) {
  if (!GRAPH_CONFIG.showItemSubLabels) {
    return 'none';
  }
  // Sublabels are item titles; collections-only hides them. Items-only and all
  // keep the existing zoom range.
  if (useLabelVisibilityStore.getState().mode === 'collections') {
    return 'none';
  }

  return (zoomLevel >= GRAPH_CONFIG.showItemNodeSubLabelAtZoomLevel.min && zoomLevel <= GRAPH_CONFIG.showItemNodeSubLabelAtZoomLevel.max) ? 'unset' : 'none';
};

export function getLinkOpacity(edge:Edge) {
  switch(edge.type){
    case EdgeKind.CLONE_LINK:
    case EdgeKind.CUSTOM_CONNECTION:
      return 1;

    case EdgeKind.SIMILARITY_CROSS:
      return 0.2;
    case EdgeKind.SIMILARITY_WITHIN:
      return 0.4;
  }
  
  return 1;
};

export function getLinkColour (edge:Edge) {
  switch(edge.type){
    case EdgeKind.CLONE_LINK:
      return 'black';
    case EdgeKind.CUSTOM_CONNECTION:
      // Connection types are colour-coded, so a line says which kind of
      // connection it is before anything is selected or hovered.
      return (
        connectionTypeColor(edge.connectionType) ??
        GRAPH_CONFIG.connectionEdgeColor
      );

    case EdgeKind.SIMILARITY_CROSS:
      return 'lightgrey';
      case EdgeKind.SIMILARITY_WITHIN:
      return 'grey';
  }

  return 'black';
};

/** Stroke width (px, pre-zoom) for a connection line, per type when configured. */
export function getConnectionEdgeWidthPx(edge: Edge): number {
  return (
    connectionTypeWidthPx(edge.connectionType) ??
    GRAPH_CONFIG.connectionEdgeWidthPx
  );
}

export function getLinkDisplayValue (edge:Edge) {
  switch(edge.type){
    case EdgeKind.CLONE_LINK:
    case EdgeKind.CUSTOM_CONNECTION:
    case EdgeKind.SIMILARITY_CROSS:
    case EdgeKind.SIMILARITY_WITHIN:
      return 'unset';
  }

  return 'none';
}
