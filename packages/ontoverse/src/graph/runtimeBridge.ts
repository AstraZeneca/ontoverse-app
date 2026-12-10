import { GRAPH_CONFIG } from "./GraphConfig";
import { useSvgElemsStore } from "@/model/store/svgElemsStore";
import { useZoomStore } from "@/model/store/zoomStore";
import { useConnectionFilterStore } from "@/model/store/connectionFilterStore";
import type { GraphRuntime } from "./GraphRuntime";
import type {
  ConnectionFilterSnapshot,
  SvgElemsSnapshot,
  ZoomSnapshot,
} from "./runtimeState";

/**
 * Active-runtime render context.
 *
 * The D3/imperative engine still reads its per-graph state through the legacy
 * module singletons (`GRAPH_CONFIG`, `useSvgElemsStore`, `useZoomStore`,
 * `useConnectionFilterStore`) because those reads are scattered across ~200
 * call sites, many inside per-node accessor callbacks with no runtime handle.
 *
 * To make multiple graphs coexist, each {@link GraphRuntime} owns the canonical
 * copy of that state as snapshots. Around every synchronous engine pass (init,
 * zoom update, selection, and every D3 event handler) we {@link runInGraphRuntime}
 * which hydrates the global singletons from the runtime, runs the pass, then
 * writes the (possibly mutated) globals back into the runtime. Because a single
 * pass is synchronous and non-interleaved, the globals faithfully represent the
 * active graph for its whole duration.
 */

function captureSvgElems(): SvgElemsSnapshot {
  return { ...useSvgElemsStore.getState() };
}

function captureZoom(): ZoomSnapshot {
  const { setZoomLevel: _setZoomLevel, ...rest } = useZoomStore.getState();
  return { ...rest };
}

function captureConnectionFilter(): ConnectionFilterSnapshot {
  const state = useConnectionFilterStore.getState();
  return {
    showAll: state.showAll,
    connectionTypes: state.connectionTypes,
    edgePredicate: state.edgePredicate,
    connectedNodeIds: state.connectedNodeIds,
    visibleCollectionIds: state.visibleCollectionIds,
  };
}

/** Hydrate the global engine singletons from a runtime's snapshots. */
export function activateGraphRuntime(runtime: GraphRuntime): void {
  if (runtime.config) {
    Object.assign(GRAPH_CONFIG, runtime.config);
  }
  // SvgElemsStore has no actions, so a full replace is correct and cheap.
  useSvgElemsStore.setState(runtime.svgElems, true);
  // Zoom/connection-filter stores keep their actions; merge only the data slice.
  useZoomStore.setState(runtime.zoomState);
  useConnectionFilterStore.setState(runtime.connectionFilter);
}

/** Write the current global engine state back into a runtime's snapshots. */
export function captureIntoGraphRuntime(runtime: GraphRuntime): void {
  runtime.config = { ...GRAPH_CONFIG };
  const global = captureSvgElems();
  // Never overwrite an initialized runtime's svg selections with an empty global.
  // With several graphs on one page, an async pass (rAF init, zoom transition)
  // can momentarily leave the global svg store empty while this runtime's DOM svg
  // is still alive; capturing that empty state would orphan the runtime (its svg
  // exists but its snapshot is blank). Teardown clears svgElems explicitly.
  if (global.svg || !runtime.svgElems.svg) {
    runtime.svgElems = global;
  }
  runtime.zoomState = captureZoom();
  runtime.connectionFilter = captureConnectionFilter();
}

let activeRuntime: GraphRuntime | null = null;

/**
 * The runtime that owns the currently interactive/visible graph. Decoupled UI
 * controls (e.g. the zoom widget) that live outside any engine pass target this
 * runtime so their commands land on a real, initialized graph rather than
 * whatever a prior `forEachGraphRuntime` loop left in the global singletons.
 *
 * TODO(multigraph): when several graphs are visible at once, the zoom widget must
 * be scoped to its own graph (via GraphRuntimeContext) instead of this app-level
 * primary.
 */
let primaryRuntime: GraphRuntime | null = null;

/** The runtime whose state currently backs the global singletons (if any). */
export function getActiveRuntime(): GraphRuntime | null {
  return activeRuntime;
}

/** Mark `runtime` as the interactive/visible graph for decoupled UI controls. */
export function setPrimaryGraphRuntime(runtime: GraphRuntime): void {
  primaryRuntime = runtime;
}

/** Clear the primary runtime if it matches `runtime` (e.g. on teardown). */
export function clearPrimaryGraphRuntime(runtime: GraphRuntime): void {
  if (primaryRuntime === runtime) primaryRuntime = null;
}

/** The runtime UI controls should act on: the active pass's runtime, else primary. */
export function getCurrentGraphRuntime(): GraphRuntime | null {
  return activeRuntime ?? primaryRuntime;
}

/**
 * Run `fn` in the current graph runtime (active pass's runtime, else the primary
 * interactive graph). If one is already active, `fn` runs directly in it; if only
 * a primary exists, it is activated for the call; if neither exists, `fn` still
 * runs (engine helpers must null-guard their global reads).
 */
export function runInCurrentGraphRuntime<T>(fn: () => T): T {
  const runtime = activeRuntime ?? primaryRuntime;
  if (!runtime || runtime === activeRuntime) {
    return fn();
  }
  return runInGraphRuntime(runtime, fn);
}

/**
 * Run `fn` with `runtime` as the active graph: hydrate globals from it, execute,
 * then capture the result back. Reentrant/nestable — restores the previously
 * active runtime (and its globals) on exit.
 */
export function runInGraphRuntime<T>(runtime: GraphRuntime, fn: () => T): T {
  const previous = activeRuntime;

  // Re-entering the already-active runtime (e.g. a forEachGraphRuntime refresh
  // that includes the graph whose init/pass is currently on the stack): the
  // globals already reflect this runtime, including mutations the outer pass has
  // not captured yet. Re-activating would reset them from a possibly stale
  // snapshot (blank svg during init) and orphan the live graph, so just run fn
  // and let the outer pass own activation and the final capture.
  if (previous === runtime) {
    return fn();
  }

  if (previous) {
    captureIntoGraphRuntime(previous);
  }

  // Seed an as-yet-uninitialized runtime's config from the app-resolved global.
  if (!runtime.config) {
    runtime.config = { ...GRAPH_CONFIG };
  }

  activeRuntime = runtime;
  activateGraphRuntime(runtime);

  try {
    return fn();
  } finally {
    captureIntoGraphRuntime(runtime);
    activeRuntime = previous;
    if (previous && previous !== runtime) {
      activateGraphRuntime(previous);
    }
  }
}
