"use client";

import Stack from "@mui/material/Stack";
import Box from "@mui/material/Box";
import IconButton from "@mui/material/IconButton";
import Button from "@mui/material/Button";
import Divider from "@mui/material/Divider";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import AddIcon from "@mui/icons-material/Add";
import RemoveIcon from "@mui/icons-material/Remove";
import RestartAltIcon from "@mui/icons-material/RestartAlt";
import ExpandLessIcon from "@mui/icons-material/ExpandLess";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import { resolveMuiIcon } from "../lib/resolveMuiIcon";
import {
  GRAPH_CONFIG,
  useZoomStore,
  resetMapZoom,
  setMapZoomLevel,
  formatZoomScale,
  getZoomWidgetMarkers,
  ZOOM_MARKER_GROUP_ORDER,
  useGraphRuntimeSettingsStore,
  type ZoomVisibilityMarkerGroup,
} from "@ontoverse/core";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useAppShell } from "../appshell/AppShellContext";
import { useT } from "../i18n/LocaleContext";
import {
  translateZoomMarkerLabel,
  ZOOM_GROUP_MESSAGE_KEYS,
} from "../i18n/zoomLabels";
import type { TranslateFn } from "../i18n/types";

const CONTROL_BTN_SIZE = 26;
const WIDGET_MIN_WIDTH = CONTROL_BTN_SIZE + 8;
const MAP_VIEWPORT_TOP = 64;
const WIDGET_INSET = 32;
/** Stack padding, divider, and spacing between controls and markers. */
const WIDGET_CHROME_HEIGHT = 12;

function getWidgetViewportMaxHeight(): number {
  return Math.max(0, window.innerHeight - MAP_VIEWPORT_TOP - WIDGET_INSET);
}

const Add = resolveMuiIcon(AddIcon);
const Remove = resolveMuiIcon(RemoveIcon);
const RestartAlt = resolveMuiIcon(RestartAltIcon);
const ExpandLess = resolveMuiIcon(ExpandLessIcon);
const ExpandMore = resolveMuiIcon(ExpandMoreIcon);

const ZOOM_FACTOR = 1.2;

const iconButtonSx = {
  bgcolor: "#121212",
  color: "#fff",
  border: "1px solid #2a2a2a",
  borderRadius: "50%",
  width: CONTROL_BTN_SIZE,
  height: CONTROL_BTN_SIZE,
  "&:hover": { bgcolor: "#1e1e1e" },
};

function clampZoom(value: number): number {
  return Math.min(
    GRAPH_CONFIG.maxZoom,
    Math.max(GRAPH_CONFIG.minZoom, value),
  );
}

function MarkerGroup({
  group,
  markers,
  zoomLevel,
  onNavigate,
  t,
}: Readonly<{
  group: ZoomVisibilityMarkerGroup;
  markers: ReturnType<typeof getZoomWidgetMarkers>;
  zoomLevel: number;
  onNavigate: (level: number) => void;
  t: TranslateFn;
}>) {
  if (markers.length === 0) return null;

  const isNearLevel = (level: number) => Math.abs(zoomLevel - level) < 0.08;
  const groupLabel = t(ZOOM_GROUP_MESSAGE_KEYS[group]);

  return (
    <Box>
      <Typography
        variant="caption"
        sx={{
          color: "#888",
          fontSize: "0.55rem",
          textTransform: "uppercase",
          letterSpacing: "0.03em",
          display: "block",
          mb: 0.35,
          textAlign: "center",
          whiteSpace: "nowrap",
        }}
        title={groupLabel}
      >
        {groupLabel}
      </Typography>
      <Stack spacing={0.25} alignItems="center">
        {markers.map((marker) => {
          const active = marker.isVisibleAt(zoomLevel) || isNearLevel(marker.level);
          return (
            <Tooltip
              key={marker.id}
              title={translateZoomMarkerLabel(marker, t, formatZoomScale)}
              placement="left"
            >
              <Button
                size="small"
                variant={active ? "contained" : "outlined"}
                onClick={() => onNavigate(marker.level)}
                sx={{
                  width: "unset",
                  minWidth: "unset",
                  px: 0.75,
                  py: 0.2,
                  fontSize: "0.58rem",
                  lineHeight: 1.2,
                  justifyContent: "center",
                  textAlign: "center",
                  whiteSpace: "nowrap",
                  fontVariantNumeric: "tabular-nums",
                  color: active ? "#fff" : "#ccc",
                  borderColor: "#444",
                  bgcolor: active ? "#8c0f61" : "transparent",
                  "&:hover": {
                    bgcolor: active ? "#a01270" : "rgba(255,255,255,0.08)",
                    borderColor: "#666",
                  },
                }}
              >
                {formatZoomScale(marker.level)}
              </Button>
            </Tooltip>
          );
        })}
      </Stack>
    </Box>
  );
}

export default function ZoomWidget() {
  const t = useT();
  const zoomLevel = useZoomStore((s) => s.zoomLevel);
  const settings = useGraphRuntimeSettingsStore((s) => s.settings);
  const { configMode } = useAppShell();
  const [markersExpanded, setMarkersExpanded] = useState(false);
  const controlsRef = useRef<HTMLDivElement>(null);
  const [markersMaxHeight, setMarkersMaxHeight] = useState<number>();

  const markers = useMemo(
    () => getZoomWidgetMarkers(settings),
    [settings],
  );
  // Marker expand is a config-mode debug surface (?config=true).
  const canExpandMarkers = configMode && markers.length > 0;

  useEffect(() => {
    if (!configMode) setMarkersExpanded(false);
  }, [configMode]);

  const syncMarkersMaxHeight = useCallback(() => {
    if (!canExpandMarkers || !markersExpanded) {
      setMarkersMaxHeight(undefined);
      return;
    }
    const controlsHeight = controlsRef.current?.offsetHeight ?? 0;
    setMarkersMaxHeight(
      Math.max(
        0,
        getWidgetViewportMaxHeight() - controlsHeight - WIDGET_CHROME_HEIGHT,
      ),
    );
  }, [canExpandMarkers, markersExpanded]);

  useLayoutEffect(() => {
    syncMarkersMaxHeight();
    window.addEventListener("resize", syncMarkersMaxHeight);
    return () => window.removeEventListener("resize", syncMarkersMaxHeight);
  }, [syncMarkersMaxHeight, zoomLevel, settings]);

  const markersByGroup = useMemo(() => {
    const map = new Map<ZoomVisibilityMarkerGroup, typeof markers>();
    for (const group of ZOOM_MARKER_GROUP_ORDER) {
      map.set(group, []);
    }
    for (const marker of markers) {
      map.get(marker.group)?.push(marker);
    }
    return map;
  }, [markers]);

  const handleNavigate = (level: number) => {
    setMapZoomLevel(clampZoom(level));
  };

  return (
    <Stack
      spacing={0.5}
      alignItems="center"
      sx={{
        width: "max-content",
        minWidth: WIDGET_MIN_WIDTH,
        p: 0.5,
        borderRadius: 1,
        bgcolor: "rgba(18,18,18,0.92)",
        border: "1px solid #2a2a2a",
        boxShadow: "0 4px 20px rgba(0,0,0,0.25)",
      }}
    >
      <Box
        ref={controlsRef}
        sx={{
          width: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 0.5,
        }}
      >
        <IconButton
          aria-label={t("zoomIn")}
          onClick={() => setMapZoomLevel(clampZoom(zoomLevel * ZOOM_FACTOR))}
          sx={iconButtonSx}
        >
          {Add ? <Add /> : "+"}
        </IconButton>

        <Box
          sx={{
            width: "100%",
            py: 0.35,
            textAlign: "center",
            borderTop: "1px solid #2a2a2a",
            borderBottom: "1px solid #2a2a2a",
          }}
        >
          <Typography
            variant="caption"
            component="div"
            sx={{
              color: "#fff",
              fontWeight: 600,
              fontSize: "0.68rem",
              lineHeight: 1.1,
              fontVariantNumeric: "tabular-nums",
            }}
          >
            {formatZoomScale(zoomLevel)}
          </Typography>
          <Typography
            variant="caption"
            component="div"
            sx={{ color: "#888", fontSize: "0.55rem", mt: 0.15 }}
          >
            {t("zoomScale")}
          </Typography>
        </Box>

        <IconButton
          aria-label={t("zoomOut")}
          onClick={() => setMapZoomLevel(clampZoom(zoomLevel / ZOOM_FACTOR))}
          sx={iconButtonSx}
        >
          {Remove ? <Remove /> : "−"}
        </IconButton>

        <Tooltip title={t("resetZoomTo", { level: GRAPH_CONFIG.defaultZoom ?? 1 })}>
          <IconButton
            aria-label={t("resetZoom")}
            onClick={resetMapZoom}
            sx={iconButtonSx}
          >
            {RestartAlt ? <RestartAlt fontSize="small" /> : "↺"}
          </IconButton>
        </Tooltip>

        {canExpandMarkers ? (
          <Tooltip title={markersExpanded ? t("hideZoomMarkers") : t("showZoomMarkers")}>
            <IconButton
              aria-label={markersExpanded ? t("hideZoomMarkers") : t("showZoomMarkers")}
              aria-expanded={markersExpanded}
              onClick={() => setMarkersExpanded((open) => !open)}
              sx={iconButtonSx}
            >
              {markersExpanded
                ? ExpandLess
                  ? <ExpandLess fontSize="small" />
                  : "▲"
                : ExpandMore
                  ? <ExpandMore fontSize="small" />
                  : "▼"}
            </IconButton>
          </Tooltip>
        ) : null}
        {canExpandMarkers && markersExpanded ? (
          <Divider sx={{ borderColor: "#333", width: "100%" }} />
        ) : null}
      </Box>

      {canExpandMarkers && markersExpanded ? (
        <Box
          sx={{
            width: "100%",
            maxHeight: markersMaxHeight,
            overflowY: "auto",
            overflowX: "hidden",
            "&::-webkit-scrollbar": { width: 4 },
            "&::-webkit-scrollbar-thumb": {
              bgcolor: "#444",
              borderRadius: 2,
            },
          }}
        >
          <Stack spacing={0.75}>
            {ZOOM_MARKER_GROUP_ORDER.map((group) => (
              <MarkerGroup
                key={group}
                group={group}
                markers={markersByGroup.get(group) ?? []}
                zoomLevel={zoomLevel}
                onNavigate={handleNavigate}
                t={t}
              />
            ))}
          </Stack>
        </Box>
      ) : null}
    </Stack>
  );
}
