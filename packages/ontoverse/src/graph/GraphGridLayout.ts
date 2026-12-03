import {
  Selection,
  ZoomBehavior,
  ZoomTransform,
  drag,
  select,
  zoom,
  zoomTransform,
} from "d3";
import { GRAPH_CONFIG } from "./GraphConfig";
import {
  BranchNodeByD3,
  GraphData,
  NodeKind,
  RichGraphData,
  TreeNode,
} from "@/model/GraphDataModel";
import { HierarchyGraph } from "./hierarchy/HierarchyGraph";
import { Point, renderContoursByDencity } from "./contourLines/contourLines";
import { SelectionSource as RenderSelectionSource } from "./hierarchy/renderSelection";
import { SelectionSource, type SharedSelection } from "@/lib/state/sharedSelection";
import { setCurrentSharedSelection } from "@/lib/state/appSelection";
import { getItemId } from "@/model/nodeIdentity";
import { ZoomStore, useZoomStore } from "@/model/store/zoomStore";
import { AppBranchNode, useRichDataStore } from "@/lib/items/app-types";
import {
  SVGGraphBGGroupSelection,
  useSvgElemsStore,
} from "@/model/store/svgElemsStore";
import {
  BBox,
  getPositionsBoundingBox,
  zoomToRectangle,
  zoomToTopic,
  zoomToTopics,
  zoomWithTransform,
} from "./hierarchy/utils/zoomUtils";
import { hideLongerTextOnCollision } from "./hierarchy/utils/LabelsUtils";
import { debounce } from "@/lib/utils/debounce";
import { setPersistentEdgeClickHandler } from "./hierarchy/utils/persistentEdgeInteraction";
import type { Edge } from "@/model/GraphDataModel";
import { applyGraphRuntimeSettings } from "./graphRuntimeSettings";
import { useGraphRuntimeSettingsStore } from "@/model/store/graphRuntimeSettingsStore";
import { useConnectionFilterStore } from "@/model/store/connectionFilterStore";
import { useLabelVisibilityStore } from "@/model/store/labelVisibilityStore";
import type { LabelVisibilityMode } from "./labelVisibility";
import type { ConnectionEdgePredicate } from "./connectionVisibility";
import {
  GraphRuntime,
  forEachGraphRuntime,
  registerGraphRuntime,
} from "./GraphRuntime";
import {
  clearPrimaryGraphRuntime,
  getActiveRuntime,
  runInGraphRuntime,
  setPrimaryGraphRuntime,
} from "./runtimeBridge";
import { createEmptySvgElemsSnapshot } from "./runtimeState";
// import { debounce } from "@/lib/utils/miscUtils";

/** Background behind the graph. */
export const GRAPH_BACKGROUND_COLOR = "rgb(0,56,101)";

type SVGCallFunction = (
  selection: Selection<SVGSVGElement, unknown, HTMLElement, any>,
  ...args: any[]
) => void;

export type NodeClickEvent = (
  lastSelectedNodeData: any,
  nodesSelectionIds: []
) => void;

/**
 * Per-graph D3 engine state (svg / root group / zoom behavior / hierarchy /
 * zoom transforms) now lives on the {@link GraphRuntime} instance and is reached
 * through the active-runtime bridge (see runtimeBridge.ts). Every engine pass and
 * D3 event handler runs inside `runInGraphRuntime(runtime, ...)`.
 */

const getAllNodesList = (tree: BranchNodeByD3): BranchNodeByD3[] => {
  if (tree === null) {
    return [];
  }

  const { children, ...node } = tree;
  const flattenNodes: BranchNodeByD3[] = [node as BranchNodeByD3];

  children?.forEach((treeBranch) => {
    if ((treeBranch as unknown as TreeNode).collectionLeaf) {
      flattenNodes.push(treeBranch as BranchNodeByD3);
    } else {
      flattenNodes.push(...getAllNodesList(treeBranch));
    }
  });
  return flattenNodes;
};

export const initGraph = (
  runtime: GraphRuntime,
  graphData: GraphData | null,
  onNodeClick: (targetNode: BranchNodeByD3) => void,
  onConnectionClick: (edge: Edge) => void,
  debouncedUrlQueryUpdate: (event: any) => void
) => {
  setPersistentEdgeClickHandler(onConnectionClick);
  const containerDiv = document.getElementById(runtime.containerId);

  if (!graphData || !graphData.nodes?.length || !containerDiv) {
    if (!containerDiv) return console.error("containerDiv should be existant!");
    return;
  }

  // Keep the registry pointing at the live instance (a memoized runtime may have
  // been evicted by a prior remount cleanup) and mark it the interactive/visible
  // graph for decoupled UI (zoom widget, filter toggles).
  registerGraphRuntime(runtime);
  setPrimaryGraphRuntime(runtime);

  runInGraphRuntime(runtime, () => {
    // Idempotent (re)build: drop any svg still in this container so a re-init
    // (StrictMode remount, graphData change) never stacks a second graph even if
    // the snapshot ref desynced from the DOM during interleaved multi-graph passes.
    containerDiv.querySelectorAll("svg").forEach((el) => el.remove());

    const viewportWidth = containerDiv.clientWidth;
    const viewportHeight = containerDiv.clientHeight;

    /** Creates the <svg> element where this graph is drawn. */
    const svg = select("#" + runtime.containerId)
      .append("svg")
      .attr("width", viewportWidth)
      .attr("height", viewportHeight)
      .attr("viewBox", [0, 0, viewportWidth, viewportHeight])
      .attr("preserveAspectRatio", "xMinYMin meet")
      .style("background", GRAPH_BACKGROUND_COLOR) as Selection<
      SVGSVGElement,
      unknown,
      HTMLElement,
      any
    >;

    useSvgElemsStore.setState({ svg });

    /**
     * Per-graph zoom & panning behavior. Created up front (before the initial
     * zoom-to-fit) so zoomToRectangle/zoomWithTransform below can use it.
     */
    const d3ZoomBehavior = zoom<SVGSVGElement, unknown>();
    useZoomStore.setState({ d3ZoomBehavior });
    svg.call(d3ZoomBehavior);

    /** The root group encompassing the graph, to which zoom is applied. */
    const rootSVGGroup = svg.append("g").attr("class", "root-chart");
    useSvgElemsStore.setState({
      graphBgSVGGroup: rootSVGGroup
        .append("g")
        .attr("class", "contour-lines")
        .style("display", GRAPH_CONFIG.showContourLines ? null : "none"),
    });

    const hierarchyGraph = new HierarchyGraph(
      graphData,
      onNodeClick,
      rootSVGGroup
    );
    runtime.hierarchy = hierarchyGraph;

    const rootNode = hierarchyGraph.getRootNode();
    const allNodeList = rootNode.descendants() as unknown as BranchNodeByD3[];

    useConnectionFilterStore
      .getState()
      .updateFromPackGraph(graphData, allNodeList);

    useRichDataStore.getState().setRichData(allNodeList as AppBranchNode[]);

    // Build this graph's id-based selection resolver from the packed data.
    runtime.rebuildSelectionIndex(graphData);

    const positionsBBox: BBox = getPositionsBoundingBox(
      allNodeList.map(({ x, y }) => ({ x, y }))
    );
    const { x, y, k } = useZoomStore.getState();

    if (isNaN(x) || isNaN(y) || isNaN(k) || (x === 0 && y === 0 && k === 0)) {
      zoomToRectangle(positionsBBox);
    } else {
      zoomWithTransform(x, y, k);
    }

    /** Render contours. */
    if (GRAPH_CONFIG.showContourLines) {
      setTimeout(() => {
        runInGraphRuntime(runtime, () => {
          const points: Point[] = allNodeList.map((node) => ({
            x: Math.round(node.x - positionsBBox.x0),
            y: Math.round(node.y - positionsBBox.y0),
            z: (node.data.graphLevel || 0.5) * 10,
            r: node.r,
            isTopic: node.data.collectionLeaf,
          }));
          renderContoursByDencity(
            points,
            useSvgElemsStore.getState()
              .graphBgSVGGroup as SVGGraphBGGroupSelection,
            positionsBBox.x0,
            positionsBBox.y0,
          );
        });
      }, 5000);
    }

    // Captured per graph via the closures below (was module-level state).
    let currentZoomTransform: { k?: number } = {};
    let startZoomTransform: { x?: number; y?: number; k?: number } = {};

    const debouncedCollisionCheck = debounce(() => {
      runInGraphRuntime(runtime, () => {
        hideLongerTextOnCollision();
      });
    }, 1000);

    function handleZoomUpdate(e: any) {
      runInGraphRuntime(runtime, () => {
        currentZoomTransform = e.transform;
        const { k } = currentZoomTransform;
        if (k !== undefined) {
          rootSVGGroup.attr(
            "transform",
            (currentZoomTransform as ZoomTransform).toString()
          );
          useZoomStore.setState({ zoomLevel: k });
          runtime.hierarchy?.updateOnZoomChange(k);
        }
        if (e.sourceEvent?.type === "mousemove") {
          debouncedCollisionCheck();
        }
      });
      debouncedUrlQueryUpdate(e);
    }

    function handleZoomStart(e: any) {
      const { x, y, k } = e.transform as ZoomTransform;
      startZoomTransform = { x, y, k };
    }

    function handleZoomEnd(e: any) {
      runInGraphRuntime(runtime, () => {
        const currentZoomLevel = e.transform.k;
        if (startZoomTransform.k !== currentZoomLevel) {
          useZoomStore.setState({ zoomLevel: currentZoomLevel });
          rootSVGGroup.attr("transform", e.transform.toString());
          runtime.hierarchy?.updateOnZoomChange(currentZoomLevel);
        }
      });
      debouncedUrlQueryUpdate(e);
    }

    (d3ZoomBehavior as unknown as ZoomBehavior<Element, unknown>)
      .scaleExtent([GRAPH_CONFIG.minZoom, GRAPH_CONFIG.maxZoom])
      .on("zoom", handleZoomUpdate)
      .on("start", handleZoomStart)
      .on("end", handleZoomEnd);

    applyGraphRuntimeSettings(useGraphRuntimeSettingsStore.getState().settings);
  });
};

/**
 * Apply an app-global selection to every live graph. Each graph renders it in
 * its own runtime context, which is what reflects a selection made in one graph
 * across all other graphs/views.
 */
/**
 * Apply the app-global {@link SharedSelection} to every mounted graph.
 *
 * Each graph resolves the id-based selection to ITS OWN local D3 nodes/edges
 * (via canonical item ids / node ids), so selecting in one graph highlights the
 * same entities in every other graph (cross-graph shared selection). Selection
 * is app-global; only zoom/render is per-graph.
 */
export const markSelectionOnAllGraphs = (shared: SharedSelection) => {
  setCurrentSharedSelection(shared);
  forEachGraphRuntime((runtime) => {
    runInGraphRuntime(runtime, () => {
      const hierarchy = runtime.hierarchy;
      if (!hierarchy) return;
      const descendants = hierarchy
        .getRootNode()
        .descendants() as unknown as BranchNodeByD3[];

      const selectedItemIds = new Set(shared.itemIds);
      const clonesSelection = descendants.filter(
        (d) =>
          d.data.typeNumber !== NodeKind.Collection &&
          selectedItemIds.has(getItemId(d)),
      );

      let lastSelectedNodeData: BranchNodeByD3 | undefined;
      let lastSelectedNodeClones: BranchNodeByD3[] = [];
      const last = shared.lastSelected;
      if (last?.kind === "item") {
        lastSelectedNodeClones = descendants.filter(
          (d) =>
            d.data.typeNumber !== NodeKind.Collection &&
            getItemId(d) === last.itemId,
        );
        // Prefer the exact clone the user clicked (origin graph) for focus.
        const originClone =
          last.originGraphId === runtime.graphId && last.originNodeId != null
            ? descendants.find((d) => d.data.id === last.originNodeId)
            : undefined;
        lastSelectedNodeData = originClone ?? lastSelectedNodeClones[0];
      }

      const selectedConnection = shared.connection
        ? {
            edgeId: -1,
            connectionType: shared.connection.connectionType,
            sourceId: shared.connection.sourceId,
            targetId: shared.connection.targetId,
          }
        : undefined;

      // List rows and connection-detail chips dispatch FILTER so the camera
      // moves to the selection. Graph clicks stay GRAPH (already in view).
      const fromFilter = shared.selectionSource === SelectionSource.FILTER;

      hierarchy.setSelection({
        lastSelectedNodeData,
        lastSelectedNodeClones,
        clonesSelection,
        selectedConnection,
        selectionSource: fromFilter
          ? RenderSelectionSource.FILTER_PANEL
          : RenderSelectionSource.GRAPH,
      });

      // Connection zoom wins over item zoom: selecting a link from the details
      // list should frame both endpoints, not stay on the current item.
      if (fromFilter && clonesSelection.length > 0 && !shared.connection) {
        zoomToRectangle(
          getPositionsBoundingBox(clonesSelection.map(({ x, y }) => ({ x, y }))),
        );
      }

      if (last?.kind === "collection") {
        const collNode = descendants.find((d) => d.data.id === last.collectionId);
        if (collNode) zoomToTopic(collNode);
      }

      const connection = shared.connection;
      if (connection) {
        const endpoints = descendants.filter(
          (d) =>
            d.data.id === connection.sourceId ||
            d.data.id === connection.targetId,
        );
        if (endpoints.length === 1) zoomToTopic(endpoints[0]);
        else if (endpoints.length > 1) zoomToTopics(endpoints);
      }
    });
  });
};

export const navigateToNodes = (nodes: BranchNodeByD3[]) => {
  if (nodes.length === 0) return;
  const runtime = getActiveRuntime();
  const run = () =>
    zoomToRectangle(
      getPositionsBoundingBox(nodes.map(({ x, y }) => ({ x, y })))
    );
  if (runtime) runInGraphRuntime(runtime, run);
  else run();
};

/**
 * Toggle "show all" (vs "show connected only") across every graph.
 *
 * `showAll` lives both in the global store (read by React components like the
 * filter panel/toggle) and in each graph runtime's connectionFilter snapshot
 * (hydrated into the global store during every engine pass). Updating only the
 * global store is lost the moment the next `runInGraphRuntime` pass re-hydrates
 * from the stale runtime snapshot, so we must write the runtime snapshots too
 * before rendering.
 */
export function setShowAllOnAllGraphs(next: boolean): void {
  useConnectionFilterStore.getState().setShowAll(next);
  forEachGraphRuntime((runtime) => {
    runtime.connectionFilter = { ...runtime.connectionFilter, showAll: next };
  });
  refreshHierarchyZoomDependantRendering();
}

/**
 * Restrict pack-graph labels to items, collections, or both. The mode lives in
 * a global store (not a per-graph snapshot), so writing it once and refreshing
 * every graph is enough.
 */
export function setLabelVisibilityOnAllGraphs(mode: LabelVisibilityMode): void {
  useLabelVisibilityStore.getState().setMode(mode);
  refreshHierarchyZoomDependantRendering();
}

/**
 * Recompute "connected only" visibility for a set of configured custom edge
 * types. An empty list means every type counts towards being connected.
 */
export function setConnectionFilterTypesOnAllGraphs(
  connectionTypes: string[],
): void {
  forEachGraphRuntime((runtime) => {
    runInGraphRuntime(runtime, () => {
      const descendants =
        (runtime.hierarchy
          ?.getRootNode()
          .descendants() as unknown as BranchNodeByD3[] | undefined) ?? [];
      useConnectionFilterStore
        .getState()
        .updateFromPackGraph(runtime.graphData, descendants, connectionTypes);
    });
  });
  // Also update the global snapshot when no graph is mounted yet.
  if (!getActiveRuntime()) {
    useConnectionFilterStore.setState({ connectionTypes });
  }
  refreshHierarchyZoomDependantRendering();
}

/**
 * Set (or clear with `null`) an app-supplied extra filter on custom
 * connections, e.g. "created by one of these users", on every graph. Combines
 * with the type filter: an edge must pass both to count as a connection.
 * Written into each runtime's snapshot (like `showAll`) so the next engine pass
 * does not re-hydrate the old predicate.
 */
export function setConnectionEdgePredicateOnAllGraphs(
  edgePredicate: ConnectionEdgePredicate | null,
): void {
  forEachGraphRuntime((runtime) => {
    runInGraphRuntime(runtime, () => {
      const store = useConnectionFilterStore.getState();
      useConnectionFilterStore.setState({ edgePredicate });
      const descendants =
        (runtime.hierarchy
          ?.getRootNode()
          .descendants() as unknown as BranchNodeByD3[] | undefined) ?? [];
      store.updateFromPackGraph(runtime.graphData, descendants);
    });
  });
  if (!getActiveRuntime()) {
    useConnectionFilterStore.setState({ edgePredicate });
  }
  refreshHierarchyZoomDependantRendering();
}

/** Re-apply zoom-dependent rendering (edge stroke width, labels, etc.) on every graph. */
export function refreshHierarchyZoomDependantRendering(): void {
  forEachGraphRuntime((runtime) => {
    runInGraphRuntime(runtime, () => {
      const k = useZoomStore.getState().zoomLevel;
      runtime.hierarchy?.updateOnZoomChange(k);
    });
  });
}

/** Re-apply collection filter outline on the topic circle across every graph. */
export function refreshCollectionFilterHighlight(): void {
  forEachGraphRuntime((runtime) => {
    runInGraphRuntime(runtime, () => {
      runtime.hierarchy?.refreshCollectionFilterHighlight();
    });
  });
}

/** Remove a single graph's SVG and reset its engine state (keeps the runtime registered). */
export const destroyGraph = (runtime: GraphRuntime) => {
  setPersistentEdgeClickHandler(undefined);
  // Remove this graph's svg from the DOM (via the snapshot ref, plus any orphan
  // svg left in the container after an interleaved multi-graph race).
  runtime.svgElems.svg?.remove();
  const container = document.getElementById(runtime.containerId);
  container?.querySelectorAll("svg").forEach((el) => el.remove());
  // Reset per-graph state directly. We intentionally do NOT round-trip through the
  // global capture path: captureIntoGraphRuntime now refuses to clobber a live
  // runtime with an empty global, so an explicit reset is the correct way to clear.
  runtime.svgElems = createEmptySvgElemsSnapshot();
  runtime.hierarchy = null;
  // If the globals currently mirror this (now torn-down) runtime, blank them so a
  // decoupled read (zoom widget, etc.) can't touch removed selections.
  if (getActiveRuntime() === runtime) {
    useSvgElemsStore.setState(createEmptySvgElemsSnapshot(), true);
  }
  clearPrimaryGraphRuntime(runtime);
};
