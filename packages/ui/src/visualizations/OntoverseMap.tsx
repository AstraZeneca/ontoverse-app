"use client";

import { useEffect, useId, useMemo, useRef } from "react";
import { Typography, debounce } from "@mui/material";
import {
  destroyGraph,
  initGraph,
  markSelectionOnAllGraphs,
  getOrCreateGraphRuntime,
  releaseGraphRuntime,
  retainGraphRuntime,
  useConnectionFilterStore,
} from "@ontoverse/core";
import { useOptionalGraphRuntime } from "../context/GraphRuntimeContext";
import { useOntoverseContext } from "../context/OntoverseContext";
import { useT } from "../i18n/LocaleContext";
import { useVisualizationActive } from "../context/VisualizationActiveContext";
import type { VisualizationChildProps } from "./types";

export type ZoomTransform = { x: number; y: number; k: number };

export type ZoomUrlUpdater = (
  transform: ZoomTransform,
  sourceEventType?: string,
) => void;

export interface OntoverseMapProps extends VisualizationChildProps {
  isActive?: boolean;
  onZoomUrlUpdate?: ZoomUrlUpdater;
  initialZoom?: ZoomTransform;
}

export function OntoverseMap({
  isActive: isActiveProp,
  onZoomUrlUpdate,
  initialZoom,
}: Readonly<OntoverseMapProps>) {
  const isActiveFromStack = useVisualizationActive();
  const isActive = isActiveProp ?? isActiveFromStack;
  const { graphData, selection, onNodeSelect, onConnectionSelect } = useOntoverseContext();
  const t = useT();
  const chartRef = useRef<HTMLDivElement | null>(null);

  // Per-graph runtime: use the one provided by a GraphRuntimeProvider (multi-graph
  // composition) or self-provide a stable fallback so a bare <OntoverseMap> works.
  const providedRuntime = useOptionalGraphRuntime();
  const fallbackId = useId();
  const runtime = useMemo(
    () => providedRuntime ?? getOrCreateGraphRuntime(fallbackId),
    [providedRuntime, fallbackId],
  );
  useEffect(() => {
    if (providedRuntime) return;
    // Self-owned fallback runtime: retain on setup, deferred release on cleanup
    // so a StrictMode/dev remount reuses the same instance (see GraphRuntime).
    retainGraphRuntime(fallbackId);
    return () => releaseGraphRuntime(fallbackId);
  }, [providedRuntime, fallbackId]);
  const onZoomUrlUpdateRef = useRef(onZoomUrlUpdate);
  onZoomUrlUpdateRef.current = onZoomUrlUpdate;
  const onNodeSelectRef = useRef(onNodeSelect);
  onNodeSelectRef.current = onNodeSelect;
  const onConnectionSelectRef = useRef(onConnectionSelect);
  onConnectionSelectRef.current = onConnectionSelect;

  const debouncedUrlQueryUpdate = useMemo(
    () =>
      debounce(
        (event: {
          sourceEvent?: { type?: string };
          transform: ZoomTransform;
        }) => {
          onZoomUrlUpdateRef.current?.(
            event.transform,
            event.sourceEvent?.type,
          );
        },
        600,
      ),
    [],
  );

  useEffect(() => {
    if (!initialZoom) return;
    runtime.zoomState = { ...runtime.zoomState, ...initialZoom };
  }, [initialZoom, runtime]);

  useEffect(() => {
    useConnectionFilterStore.getState().updateFromGraphData(graphData);
  }, [graphData]);

  useEffect(() => {
    if (!graphData?.nodes?.length) return;

    const raf = requestAnimationFrame(() => {
      if (!chartRef.current) return;
      destroyGraph(runtime);
      initGraph(
        runtime,
        graphData,
        (node) => onNodeSelectRef.current(node),
        (edge) => onConnectionSelectRef.current(edge),
        debouncedUrlQueryUpdate,
      );
    });

    return () => {
      cancelAnimationFrame(raf);
      destroyGraph(runtime);
    };
  }, [graphData, debouncedUrlQueryUpdate, runtime]);

  useEffect(() => {
    if (!isActive) return;
    // Applies the app-global shared selection to every graph (highlight + zoom),
    // resolving ids to each graph's own local nodes/edges.
    markSelectionOnAllGraphs(selection);
  }, [selection, isActive]);

  return (
    <div
      ref={chartRef}
      id={runtime.containerId}
      style={{ width: "100%", height: "100%" }}
    >
      {!graphData && (
        <Typography variant="h6" noWrap component="div">
          {t("loading")}
        </Typography>
      )}
    </div>
  );
}
