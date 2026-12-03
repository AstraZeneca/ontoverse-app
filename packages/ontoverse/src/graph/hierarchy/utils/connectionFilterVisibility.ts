import type { BranchNodeByD3, Edge } from "@/model/GraphDataModel";
import { useConnectionFilterStore } from "@/model/store/connectionFilterStore";
import { isNodeVisibleUnderConnectionFilter, isCustomConnectionEdgeVisible } from "@/components/graphs/connectionVisibility";
import { useSvgElemsStore } from "@/model/store/svgElemsStore";

export function passesConnectionFilter(d: BranchNodeByD3): boolean {
  const { showAll, connectedNodeIds, visibleCollectionIds } =
    useConnectionFilterStore.getState();
  return isNodeVisibleUnderConnectionFilter(
    d,
    showAll,
    connectedNodeIds,
    visibleCollectionIds,
  );
}

export function applyConnectionFilterToDisplay(
  d: BranchNodeByD3,
  baseDisplay: string,
): string {
  if (useConnectionFilterStore.getState().showAll) {
    return baseDisplay;
  }
  if (baseDisplay === "none") return "none";
  if (!passesConnectionFilter(d)) return "none";
  return baseDisplay;
}

export function refreshEdgeConnectionFilter(): void {
  const { showAll, connectedNodeIds, connectionTypes, edgePredicate } =
    useConnectionFilterStore.getState();
  const group = useSvgElemsStore.getState().connectionEdgesSVGGroup;
  if (!group) return;

  group.selectAll<SVGLineElement, Edge>(".persistent-graph-edge").attr("display", (d) => {
    const visible = isCustomConnectionEdgeVisible(
      d.connectionType,
      d.source?.data?.id,
      d.target?.data?.id,
      showAll,
      connectedNodeIds,
      connectionTypes,
      edgePredicate,
      d,
    );
    return visible ? "unset" : "none";
  });
}

/** Re-apply custom-connection edge visibility after filter toggle (node/label refresh uses zoom pipeline). */
export function refreshConnectionFilterVisibility(): void {
  refreshEdgeConnectionFilter();
}
