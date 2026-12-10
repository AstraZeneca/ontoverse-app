"use client";

import { createContext, useContext, useEffect, useMemo, type ReactNode } from "react";
import {
  GraphRuntime,
  getOrCreateGraphRuntime,
  releaseGraphRuntime,
  retainGraphRuntime,
} from "@ontoverse/core";

const GraphRuntimeContext = createContext<GraphRuntime | null>(null);

/**
 * Provides the per-graph {@link GraphRuntime} for a graph subtree, keyed by
 * `graphId`. Each mounted graph (e.g. an `<OntoverseMap graphId=...>`) gets its
 * own runtime; unmounting tears it down. This is what makes multiple graphs on
 * one page isolated while app-global selection stays shared.
 */
export function GraphRuntimeProvider({
  graphId,
  children,
}: Readonly<{ graphId: string; children: ReactNode }>) {
  const runtime = useMemo(() => getOrCreateGraphRuntime(graphId), [graphId]);

  useEffect(() => {
    // Retain on setup / release (deferred) on cleanup so a StrictMode or fast
    // remount reuses this exact runtime instead of tearing it down mid-init.
    retainGraphRuntime(graphId);
    return () => {
      releaseGraphRuntime(graphId);
    };
  }, [graphId]);

  return (
    <GraphRuntimeContext.Provider value={runtime}>
      {children}
    </GraphRuntimeContext.Provider>
  );
}

/** Access the current graph's runtime. Throws if used outside a GraphRuntimeProvider. */
export function useGraphRuntime(): GraphRuntime {
  const runtime = useContext(GraphRuntimeContext);
  if (!runtime) {
    throw new Error("useGraphRuntime must be used within a GraphRuntimeProvider");
  }
  return runtime;
}

/** Access the current graph's runtime, or null if not within a provider. */
export function useOptionalGraphRuntime(): GraphRuntime | null {
  return useContext(GraphRuntimeContext);
}
