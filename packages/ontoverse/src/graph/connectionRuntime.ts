import { BranchNodeByD3, Edge, EdgeKind } from "@/model/GraphDataModel";
import { useRichDataStore } from "@/lib/items/app-types";
import { useSvgElemsStore } from "@/model/store/svgElemsStore";
import { refreshHierarchyZoomDependantRendering } from "@/components/graphs/GraphGridLayout";
import {
  getPositionsBoundingBox,
  zoomToRectangle,
} from "@/components/graphs/hierarchy/utils/zoomUtils";
import { appendOrMergeConnectionEdge } from "@/components/graphs/hierarchy/utils/persistentEdgeInteraction";
import {
  collectVisibleCollectionIds,
  matchesConnectionTypeFilter,
  matchesConnectionEdgePredicate,
} from "@/components/graphs/connectionVisibility";
import { useConnectionFilterStore } from "@/model/store/connectionFilterStore";
import { runInCurrentGraphRuntime } from "@/components/graphs/runtimeBridge";

let clientEdgeId = -1;

/**
 * After a successful write, append the connection edge SVG (no full graph
 * re-init) and zoom to both nodes.
 *
 * Runs inside the current graph runtime so the SVG-group reads target the live
 * graph and the connectivity-filter update (connectedNodeIds/visibleCollectionIds)
 * is captured into the runtime snapshot. Otherwise the subsequent zoom + refresh
 * passes re-hydrate the global stores from the runtime's stale snapshot and drop
 * the new edge/nodes until a full reload.
 */
export function appendConnectionAndZoom(
  sourceId: number,
  targetId: number,
  bidirectional: boolean,
  connectionType?: string,
): boolean {
  return runInCurrentGraphRuntime(() => {
    const nodes = useRichDataStore.getState().nodes;
    const source = nodes.find((n) => n.data.id === sourceId);
    const target = nodes.find((n) => n.data.id === targetId);
    const group =
      useSvgElemsStore.getState().connectionEdgesSVGGroup ??
      useSvgElemsStore.getState().edgesSVGGroup;

    if (!source || !target || !group) {
      return false;
    }

    // One line per connected pair: a bidirectional connection is the same line
    // with an arrow at each end, not a second line laid over the first.
    appendOrMergeConnectionEdge(group, {
      id: clientEdgeId--,
      type: EdgeKind.CUSTOM_CONNECTION,
      connectionType,
      source,
      target,
      value: 1,
      weight: 1,
      bidirectional,
      pending: true,
    });

    const filterState = useConnectionFilterStore.getState();
    if (
      matchesConnectionTypeFilter(filterState.connectionTypes, connectionType) &&
      matchesConnectionEdgePredicate(filterState.edgePredicate, {
        connectionType,
        pending: true,
      })
    ) {
      const connectedNodeIds = new Set(filterState.connectedNodeIds);
      connectedNodeIds.add(sourceId);
      connectedNodeIds.add(targetId);
      useConnectionFilterStore.setState({
        connectedNodeIds,
        visibleCollectionIds: collectVisibleCollectionIds(
          nodes as BranchNodeByD3[],
          connectedNodeIds,
        ),
      });
    }

    zoomToRectangle(
      getPositionsBoundingBox([
        { x: source.x, y: source.y },
        { x: target.x, y: target.y },
      ]),
      () => {
        refreshHierarchyZoomDependantRendering();
      },
    );

    return true;
  });
}
