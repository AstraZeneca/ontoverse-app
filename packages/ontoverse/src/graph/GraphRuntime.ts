import type { GraphConfigState } from "./GraphConfig";
import type { GraphData, EdgeFromServer } from "@/model/GraphDataModel";
import type { HierarchyGraph } from "./hierarchy/HierarchyGraph";
import type { GraphRuntimeSettings } from "./graphRuntimeSettings";
import {
  createEmptySvgElemsSnapshot,
  createInitialConnectionFilterSnapshot,
  createInitialZoomSnapshot,
  type ConnectionFilterSnapshot,
  type SvgElemsSnapshot,
  type ZoomSnapshot,
} from "./runtimeState";
import {
  buildGraphSelectionIndex,
  createEmptyGraphSelectionIndex,
  type GraphSelectionIndex,
} from "@/lib/state/sharedSelection";

/** Per-graph runtime: SVG/zoom, HierarchyGraph, config, settings, and selection index. */
export class GraphRuntime {
  readonly graphId: string;

  /** DOM container id for this graph's <svg> (per-instance; replaces the single "chartContainer"). */
  readonly containerId: string;

  config: GraphConfigState | null = null;
  runtimeSettings: GraphRuntimeSettings | null = null;

  /** D3 selections for this graph (mirrors the legacy global `useSvgElemsStore`). */
  svgElems: SvgElemsSnapshot = createEmptySvgElemsSnapshot();
  /** Zoom transform/behavior for this graph (mirrors the legacy global `useZoomStore`). */
  zoomState: ZoomSnapshot = createInitialZoomSnapshot();
  /** Connection-filter state for this graph (mirrors the global `useConnectionFilterStore`). */
  connectionFilter: ConnectionFilterSnapshot = createInitialConnectionFilterSnapshot();

  hierarchy: HierarchyGraph | null = null;
  graphData: GraphData | null = null;

  /** Ephemeral, per-graph id for client-appended (not-yet-persisted) edges. */
  private clientEdgeId = -1;

  /** id-based resolver: maps app-global selection ids to THIS graph's local ids. */
  selectionIndex: GraphSelectionIndex = createEmptyGraphSelectionIndex();

  constructor(graphId: string) {
    this.graphId = graphId;
    // React's useId() yields ids with ':' (e.g. ":rk:") which are invalid in a
    // DOM id / CSS selector, so sanitize before building the container id.
    const safeId = graphId.replace(/[^a-zA-Z0-9_-]/g, "-");
    this.containerId = `ontoverse-chart-${safeId}`;
  }

  nextClientEdgeId(): number {
    return this.clientEdgeId--;
  }

  /** Rebuild the id-based selection index from this graph's data. */
  rebuildSelectionIndex(graphData: GraphData | null | undefined): void {
    this.graphData = graphData ?? null;
    if (!graphData) {
      this.selectionIndex = createEmptyGraphSelectionIndex();
      return;
    }

    const rawEdges = (graphData.edgesToSend ??
      (graphData.edges as unknown as EdgeFromServer[]) ??
      []) as EdgeFromServer[];

    this.selectionIndex = buildGraphSelectionIndex({
      itemNodes: (graphData.cloneNodes ?? []).map((n) => ({
        id: n.id,
        itemId: (n.props as { itemID?: number } | undefined)?.itemID,
      })),
      collectionNodes: (graphData.collectionNodes ?? []).map((n) => ({
        id: n.id,
      })),
      edges: rawEdges
        .map((e) => ({
          id: Number(e.id),
          connectionType: e.connectionType ?? String(e.type),
          sourceId: Number(e.source),
          targetId: Number(e.target),
        }))
        .filter(
          (e) => Number.isFinite(e.sourceId) && Number.isFinite(e.targetId),
        ),
    });
  }

  /** Release D3/DOM references (called when the graph unmounts). */
  teardown(): void {
    if (this.svgElems.svg) {
      this.svgElems.svg.remove();
    }
    this.svgElems = createEmptySvgElemsSnapshot();
    this.zoomState = createInitialZoomSnapshot();
    this.connectionFilter = createInitialConnectionFilterSnapshot();
    this.hierarchy = null;
    this.graphData = null;
    this.clientEdgeId = -1;
    this.selectionIndex = createEmptyGraphSelectionIndex();
  }
}

/**
 * App-level registry of live graph runtimes, keyed by graphId. This is an
 * intentional app-level singleton (it holds the SET of per-graph instances);
 * the per-graph mutable state lives inside each {@link GraphRuntime}.
 */
const graphRuntimes = new Map<string, GraphRuntime>();

export function getOrCreateGraphRuntime(graphId: string): GraphRuntime {
  let runtime = graphRuntimes.get(graphId);
  if (!runtime) {
    runtime = new GraphRuntime(graphId);
    graphRuntimes.set(graphId, runtime);
  }
  return runtime;
}

/**
 * Deferred-teardown bookkeeping. React StrictMode (dev) and fast route re-entry
 * mount a component, synchronously unmount it, then remount it. If the unmount
 * tore the runtime down and deleted it from the registry, the remount would
 * build a *second* instance while the first (still referenced by an in-flight
 * rAF init) races it — leaving one graph's snapshot half-populated. Instead we
 * defer teardown to the next macrotask and cancel it if the same graph is
 * re-acquired first, so a StrictMode remount reuses the exact same instance.
 */
const pendingRelease = new Map<string, ReturnType<typeof setTimeout>>();

/**
 * Acquire the runtime for `graphId`, cancelling any deferred teardown. Call from
 * a component's effect setup (StrictMode-safe): it guarantees the live instance
 * survives an unmount→remount in the same tick.
 */
export function retainGraphRuntime(graphId: string): GraphRuntime {
  const pending = pendingRelease.get(graphId);
  if (pending !== undefined) {
    clearTimeout(pending);
    pendingRelease.delete(graphId);
  }
  return getOrCreateGraphRuntime(graphId);
}

/**
 * Schedule teardown of a runtime for the next macrotask. Cancelled by a
 * subsequent {@link retainGraphRuntime} for the same id (StrictMode remount).
 * Call from a component's effect cleanup instead of {@link destroyGraphRuntime}.
 */
export function releaseGraphRuntime(graphId: string): void {
  const pending = pendingRelease.get(graphId);
  if (pending !== undefined) clearTimeout(pending);
  const handle = setTimeout(() => {
    pendingRelease.delete(graphId);
    destroyGraphRuntime(graphId);
  }, 0);
  pendingRelease.set(graphId, handle);
}

/**
 * Ensure `runtime` is the registry entry for its id. Needed because a component
 * may keep a memoized runtime instance across a StrictMode/dev remount whose
 * cleanup already evicted it from the registry; without re-registering, all the
 * registry-based passes (selection, zoom-dependent rendering, filter toggles)
 * would silently skip the live graph.
 */
export function registerGraphRuntime(runtime: GraphRuntime): void {
  graphRuntimes.set(runtime.graphId, runtime);
}

export function getGraphRuntime(graphId: string): GraphRuntime | undefined {
  return graphRuntimes.get(graphId);
}

export function destroyGraphRuntime(graphId: string): void {
  const runtime = graphRuntimes.get(graphId);
  if (!runtime) return;
  runtime.teardown();
  graphRuntimes.delete(graphId);
}

/** Iterate every live graph runtime (used to apply the shared selection to all graphs). */
export function forEachGraphRuntime(fn: (runtime: GraphRuntime) => void): void {
  graphRuntimes.forEach(fn);
}

export function getGraphRuntimeCount(): number {
  return graphRuntimes.size;
}
