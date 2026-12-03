"use client";

import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Divider from "@mui/material/Divider";
import Drawer from "@mui/material/Drawer";
import FormControlLabel from "@mui/material/FormControlLabel";
import IconButton from "@mui/material/IconButton";
import Snackbar from "@mui/material/Snackbar";
import Stack from "@mui/material/Stack";
import Switch from "@mui/material/Switch";
import TextField from "@mui/material/TextField";
import Toolbar from "@mui/material/Toolbar";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";
import RestartAltIcon from "@mui/icons-material/RestartAlt";
import CloseIcon from "@mui/icons-material/Close";
import {
  DEFAULT_ZOOM_WIDGET_GROUPS,
  formatGraphRuntimeConfigSnippet,
  getZoomWidgetMarkers,
  ZOOM_MARKER_GROUP_ORDER,
  useGraphRuntimeSettingsStore,
  type GraphRuntimeSettings,
  type ZoomVisibilityMarkerGroup,
} from "@ontoverse/core";
import { resolveMuiIcon } from "../lib/resolveMuiIcon";
import { useT } from "../i18n/LocaleContext";
import { ZOOM_GROUP_MESSAGE_KEYS } from "../i18n/zoomLabels";

const ContentCopy = resolveMuiIcon(ContentCopyIcon);
const RestartAlt = resolveMuiIcon(RestartAltIcon);
const Close = resolveMuiIcon(CloseIcon);

function parseZoomPoints(text: string): number[] {
  return text
    .split(/[,;\s]+/)
    .map((part) => Number.parseFloat(part.trim()))
    .filter((n) => Number.isFinite(n));
}

export interface ConfigPanelProps {
  open: boolean;
  onClose: () => void;
  width?: number;
  /** Optional subtitle (e.g. "Config: MEDIUM · Max level: 3"). */
  subtitle?: ReactNode;
  /** Optional label-visibility (zoom-range) editor rendered in its section. */
  zoomScaleEditor?: ReactNode;
  /** Note shown above the copyable config snippet. */
  snippetNote?: ReactNode;
}

/**
 * Generic, config-mode settings drawer. Edits the per-graph runtime settings
 * store (display toggles, zoom limits, zoom-widget markers, edge/node styling)
 * and emits a copyable config snippet. The domain-specific label-range editor is
 * injected via `zoomScaleEditor`.
 */
export function ConfigPanel({
  open,
  onClose,
  width = 400,
  subtitle,
  zoomScaleEditor,
  snippetNote,
}: Readonly<ConfigPanelProps>) {
  const t = useT();
  const settings = useGraphRuntimeSettingsStore((s) => s.settings);
  const patchSettings = useGraphRuntimeSettingsStore((s) => s.patchSettings);
  const resetToDefaults = useGraphRuntimeSettingsStore((s) => s.resetToDefaults);
  const [copied, setCopied] = useState(false);

  const configSnippet = useMemo(() => formatGraphRuntimeConfigSnippet(settings), [settings]);
  const widgetMarkerCount = useMemo(() => getZoomWidgetMarkers(settings).length, [settings]);

  const [customPointsText, setCustomPointsText] = useState(() =>
    settings.zoomWidgetCustomPoints.join(", "),
  );
  useEffect(() => {
    setCustomPointsText(settings.zoomWidgetCustomPoints.join(", "));
  }, [settings.zoomWidgetCustomPoints]);

  const patch = useCallback(
    (partial: Partial<GraphRuntimeSettings>) => patchSettings(partial),
    [patchSettings],
  );

  const handleCustomPointsBlur = useCallback(() => {
    const parsed = parseZoomPoints(customPointsText);
    patch({ zoomWidgetCustomPoints: parsed });
    setCustomPointsText(parsed.join(", "));
  }, [customPointsText, patch]);

  const toggleWidgetGroup = useCallback(
    (group: ZoomVisibilityMarkerGroup, enabled: boolean) => {
      patch({ zoomWidgetGroups: { ...settings.zoomWidgetGroups, [group]: enabled } });
    },
    [patch, settings.zoomWidgetGroups],
  );

  const handleCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(configSnippet);
      setCopied(true);
    } catch {
      /* user can copy from the textarea */
    }
  }, [configSnippet]);

  return (
    <>
      <Drawer
        anchor="left"
        open={open}
        onClose={onClose}
        PaperProps={{ sx: { width, display: "flex", flexDirection: "column" } }}
      >
        <Toolbar variant="dense" sx={{ display: "flex", alignItems: "center", gap: 1 }}>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography variant="subtitle1" fontWeight={700} noWrap>
              {t("graphSettings")}
            </Typography>
            {subtitle ? (
              <Typography variant="caption" color="text.secondary" noWrap component="div">
                {subtitle}
              </Typography>
            ) : null}
          </Box>
          <IconButton aria-label={t("closeSettings")} onClick={onClose}>
            {Close ? <Close /> : null}
          </IconButton>
        </Toolbar>
        <Divider />

        <Box sx={{ flex: 1, overflow: "auto", p: 2 }}>
          <Stack spacing={2.5}>
            <Typography variant="subtitle2">{t("display")}</Typography>
            <FormControlLabel
              control={<Switch checked={settings.showTopicCircles} onChange={(_, c) => patch({ showTopicCircles: c })} />}
              label={t("showTopicCircles")}
            />
            <FormControlLabel
              control={<Switch checked={settings.clickableCollections} onChange={(_, c) => patch({ clickableCollections: c })} />}
              label={t("clickableCollections")}
            />
            <FormControlLabel
              control={<Switch checked={settings.showContourLines} onChange={(_, c) => patch({ showContourLines: c })} />}
              label={t("showContourLines")}
            />
            <FormControlLabel
              control={<Switch checked={settings.showItemSubLabels} onChange={(_, c) => patch({ showItemSubLabels: c })} />}
              label={t("showItemSubLabels")}
            />

            <Divider />

            <Typography variant="subtitle2">{t("zoomLimitsSection")}</Typography>
            <Stack direction="row" spacing={1}>
              <TextField
                label={t("minZoom")}
                type="number"
                size="small"
                value={settings.minZoom}
                inputProps={{ step: 0.05 }}
                onChange={(e) => patch({ minZoom: Number.parseFloat(e.target.value) || 0 })}
                sx={{ flex: 1 }}
              />
              <TextField
                label={t("maxZoom")}
                type="number"
                size="small"
                value={settings.maxZoom}
                inputProps={{ step: 1 }}
                onChange={(e) => patch({ maxZoom: Number.parseFloat(e.target.value) || 1 })}
                sx={{ flex: 1 }}
              />
            </Stack>

            {zoomScaleEditor ? (
              <Box>
                <Typography variant="subtitle2" sx={{ mb: 0.5 }}>
                  {t("labelVisibilityZoomRange")}
                </Typography>
                {zoomScaleEditor}
              </Box>
            ) : null}

            <Divider />

            <Box>
              <Typography variant="subtitle2">{t("zoomWidgetMarkers")}</Typography>
              <Typography variant="caption" color="text.secondary" sx={{ display: "block", mb: 1 }}>
                {t("zoomWidgetMarkersHint", { count: widgetMarkerCount })}
              </Typography>
              {ZOOM_MARKER_GROUP_ORDER.map((group) => (
                <FormControlLabel
                  key={group}
                  control={
                    <Switch
                      size="small"
                      checked={settings.zoomWidgetGroups[group]}
                      onChange={(_, c) => toggleWidgetGroup(group, c)}
                    />
                  }
                  label={t(ZOOM_GROUP_MESSAGE_KEYS[group])}
                />
              ))}
              <FormControlLabel
                control={
                  <Switch
                    size="small"
                    checked={settings.zoomWidgetDeduplicateByLevel}
                    onChange={(_, c) => patch({ zoomWidgetDeduplicateByLevel: c })}
                  />
                }
                label={t("mergeMarkersSameLevel")}
              />
              <TextField
                label={t("customZoomPoints")}
                size="small"
                fullWidth
                placeholder={t("customZoomPointsPlaceholder")}
                value={customPointsText}
                onChange={(e) => setCustomPointsText(e.target.value)}
                onBlur={handleCustomPointsBlur}
                helperText={t("customZoomPointsHelper")}
                sx={{ mt: 1 }}
              />
              <Button
                size="small"
                color="inherit"
                sx={{ mt: 0.5 }}
                onClick={() =>
                  patch({
                    zoomWidgetGroups: { ...DEFAULT_ZOOM_WIDGET_GROUPS },
                    zoomWidgetDeduplicateByLevel: true,
                    zoomWidgetCustomPoints: [],
                  })
                }
              >
                {t("resetWidgetMarkers")}
              </Button>
            </Box>

            <Divider />

            <Typography variant="subtitle2">{t("edgeNodeStyling")}</Typography>
            <Stack direction="row" spacing={1}>
              <TextField
                label={t("edgeStrokeWidth")}
                type="number"
                size="small"
                value={settings.edgeStrokeWidth}
                inputProps={{ step: 0.1, min: 0 }}
                onChange={(e) => patch({ edgeStrokeWidth: Number.parseFloat(e.target.value) || 0 })}
                sx={{ flex: 1 }}
              />
              <TextField
                label={t("nodeStrokeWidth")}
                type="number"
                size="small"
                value={settings.nodeStrokeWidth}
                inputProps={{ step: 0.1, min: 0 }}
                onChange={(e) => patch({ nodeStrokeWidth: Number.parseFloat(e.target.value) || 0 })}
                sx={{ flex: 1 }}
              />
            </Stack>
            <Stack direction="row" spacing={1} alignItems="center">
              <TextField
                label={t("connectionEdgeWidth")}
                type="number"
                size="small"
                value={settings.connectionEdgeWidthPx}
                inputProps={{ step: 0.5, min: 0 }}
                onChange={(e) => patch({ connectionEdgeWidthPx: Number.parseFloat(e.target.value) || 0 })}
                sx={{ flex: 1 }}
              />
              <TextField
                label={t("connectionEdgeColor")}
                type="color"
                size="small"
                value={settings.connectionEdgeColor}
                onChange={(e) => patch({ connectionEdgeColor: e.target.value })}
                sx={{ flex: 1 }}
              />
            </Stack>

            <Divider />

            <Box>
              <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 1 }}>
                <Typography variant="subtitle2" sx={{ flex: 1 }}>
                  {t("configSnippet")}
                </Typography>
                <Tooltip title={t("copyToClipboard")}>
                  <IconButton size="small" onClick={handleCopy} aria-label={t("copyConfig")}>
                    {ContentCopy ? <ContentCopy fontSize="small" /> : null}
                  </IconButton>
                </Tooltip>
              </Stack>
              {snippetNote ? (
                <Typography variant="caption" color="text.secondary" sx={{ display: "block", mb: 1 }}>
                  {snippetNote}
                </Typography>
              ) : null}
              <TextField
                multiline
                minRows={10}
                maxRows={16}
                fullWidth
                size="small"
                value={configSnippet}
                InputProps={{ readOnly: true, sx: { fontFamily: "monospace", fontSize: 12 } }}
              />
            </Box>
          </Stack>
        </Box>

        <Divider />
        <Box sx={{ p: 1 }}>
          <Button
            startIcon={RestartAlt ? <RestartAlt /> : undefined}
            onClick={resetToDefaults}
            color="inherit"
            size="small"
            fullWidth
          >
            {t("resetToDefaults")}
          </Button>
        </Box>
      </Drawer>
      <Snackbar
        open={copied}
        autoHideDuration={2500}
        onClose={() => setCopied(false)}
        message={t("configCopied")}
        sx={{ pointerEvents: "none" }}
      />
    </>
  );
}
