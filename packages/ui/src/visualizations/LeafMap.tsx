"use client";

import { useEffect, useMemo, useState, type ComponentType } from "react";
import { Box, Typography } from "@mui/material";
import GeoLeafletMapDynamic from "../maps/GeoLeafletMapDynamic";
import type { GeoLeafletMapProps } from "../maps/GeoLeafletMap";
import {
  collectGeoMapConnections,
  buildGeoMarkerIndex,
  resolveGeoMarker,
  onConnectionEvent,
  useConnectionFilterStore,
  type GeoMapMarker,
  type GeoMapDirectedConnection,
  type AppBranchNode,
  type AppGraphData,
} from "@ontoverse/core";
import { useOntoverseContext } from "../context/OntoverseContext";
import { useT } from "../i18n/LocaleContext";
import type { VisualizationChildProps } from "./types";

/**
 * Turns the loaded graph into placed markers. The host app owns projection —
 * i.e. mapping items to real-world lat/lng — because that is inherently
 * domain-specific (which topic, which coordinate source). See
 */
export type MarkerResolver = (
  graphData: AppGraphData | null,
  richNodes: AppBranchNode[],
  topic: string | undefined,
) => GeoMapMarker[];

export type LeafMapRenderProps = GeoLeafletMapProps;

export interface LeafMapProps extends VisualizationChildProps {
  isActive?: boolean;
  /** Optional topic/collection title the resolver should scope markers to. */
  topic?: string;
  /** REQUIRED: projects the graph into placed markers (domain-specific). */
  resolveMarkers: MarkerResolver;
  /** Initial map center passed through to the render component. */
  center?: [number, number];
  /** Initial map zoom passed through to the render component. */
  zoom?: number;
  MapComponent?: ComponentType<LeafMapRenderProps>;
}

export function LeafMap({
  topic,
  resolveMarkers,
  center,
  zoom,
  MapComponent = GeoLeafletMapDynamic,
}: Readonly<LeafMapProps>) {
  const { graphData, selectedItemIds, richNodes, onNodeIdSelect, selection } =
    useOntoverseContext();
  const t = useT();
  const [runtimeConnections, setRuntimeConnections] = useState<
    GeoMapDirectedConnection[]
  >([]);

  const showAll = useConnectionFilterStore((s) => s.showAll);
  const connectedNodeIds = useConnectionFilterStore((s) => s.connectedNodeIds);

  const markers = useMemo(
    () => resolveMarkers(graphData, richNodes, topic),
    [graphData, richNodes, topic, resolveMarkers],
  );

  const visibleMarkers = useMemo(() => {
    if (showAll) return markers;
    return markers.filter((m) => connectedNodeIds.has(m.id));
  }, [markers, showAll, connectedNodeIds]);

  useEffect(() => {
    useConnectionFilterStore.getState().updateFromGraphData(graphData);
  }, [graphData]);

  const persistedConnections = useMemo(
    () => collectGeoMapConnections(graphData, visibleMarkers),
    [graphData, visibleMarkers],
  );

  const connections = useMemo(() => {
    const uniq = new Set<string>();
    const out: GeoMapDirectedConnection[] = [];
    for (const e of [...persistedConnections, ...runtimeConnections]) {
      const k = `${e.sourceId}->${e.targetId}`;
      if (uniq.has(k)) continue;
      uniq.add(k);
      out.push(e);
    }
    return out;
  }, [persistedConnections, runtimeConnections]);

  useEffect(() => {
    setRuntimeConnections([]);
  }, [graphData]);

  useEffect(
    () =>
      onConnectionEvent((detail) => {
        const sourceId = Number(detail.sourceId);
        const targetId = Number(detail.targetId);
        const bidirectional = Boolean(detail.bidirectional);
        if (!Number.isFinite(sourceId) || !Number.isFinite(targetId)) return;

        const index = buildGeoMarkerIndex(visibleMarkers);
        const source = resolveGeoMarker(sourceId, index, graphData);
        const target = resolveGeoMarker(targetId, index, graphData);
        if (!source || !target) return;

        setRuntimeConnections((prev) => {
          const next = [...prev, { sourceId: source.id, targetId: target.id }];
          if (bidirectional) {
            next.push({ sourceId: target.id, targetId: source.id });
          }
          return next;
        });
      }, ["created"]),
    [graphData, visibleMarkers],
  );

  useEffect(
    () =>
      onConnectionEvent(() => {
        useConnectionFilterStore.getState().updateFromGraphData(graphData);
      }, ["created"]),
    [graphData],
  );

  const selectedConnection = useMemo(() => {
    const c = selection.connection;
    if (!c) return undefined;
    const index = buildGeoMarkerIndex(visibleMarkers);
    const source = resolveGeoMarker(c.sourceId, index, graphData);
    const target = resolveGeoMarker(c.targetId, index, graphData);
    if (!source || !target) return undefined;
    return { sourceId: source.id, targetId: target.id };
  }, [selection.connection, graphData, visibleMarkers]);

  return (
    <Box
      sx={{
        display: "flex",
        flexDirection: "column",
        minHeight: 0,
        width: "100%",
        height: "100%",
        bgcolor: "background.default",
      }}
    >
      <Box sx={{ flexShrink: 0, height: 52, flexBasis: 52 }} aria-hidden />
      <Box
        sx={{
          flex: 1,
          minHeight: 0,
          position: "relative",
          overflow: "hidden",
        }}
      >
        {visibleMarkers.length === 0 && (
          <Box
            sx={{
              position: "absolute",
              top: 8,
              left: "50%",
              transform: "translateX(-50%)",
              zIndex: 1200,
              px: 2,
              py: 1,
              borderRadius: 1,
              bgcolor: "warning.light",
              color: "warning.contrastText",
              maxWidth: 420,
            }}
          >
            <Typography variant="body2">
              {topic
                ? t("noItemsFoundForTopic", { topic })
                : t("noItemsFound")}
            </Typography>
          </Box>
        )}
        <MapComponent
          markers={visibleMarkers}
          connections={connections}
          selectedConnection={selectedConnection}
          selectedMarkerItemIds={selectedItemIds}
          onMarkerSelect={(m) => onNodeIdSelect(m.id)}
          center={center}
          zoom={zoom}
        />
      </Box>
    </Box>
  );
}

export type { GeoMapDirectedConnection } from "@ontoverse/core";
