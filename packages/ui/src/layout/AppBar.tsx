"use client";

import type { ReactNode } from "react";
import MuiAppBar from "@mui/material/AppBar";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import IconButton from "@mui/material/IconButton";
import Toolbar from "@mui/material/Toolbar";
import Tooltip from "@mui/material/Tooltip";
import { styled, type SxProps, type Theme } from "@mui/material/styles";
import AddLinkIcon from "@mui/icons-material/AddLink";
import SettingsApplicationsIcon from "@mui/icons-material/SettingsApplications";
import MoreIcon from "@mui/icons-material/More";
import { resolveMuiIcon } from "../lib/resolveMuiIcon";
import { useAppShell } from "../appshell/AppShellContext";
import { VIZ_MODE_TOGGLE_PORTAL_ID } from "../visualizations/VisualisationStackToggle";
import {
  CONNECTION_TYPE_FILTER_PORTAL_ID,
  CONNECTION_VISIBILITY_TOGGLE_PORTAL_ID,
} from "../visualizations/ConnectionFilterToggle";
import { LABEL_VISIBILITY_TOGGLE_PORTAL_ID } from "../visualizations/LabelVisibilityToggle";
import { LocaleSwitcher } from "../i18n/LocaleSwitcher";
import { useT } from "../i18n/LocaleContext";
import { APP_BAR_PILL_SX } from "./appBarPill";
import { APP_BAR_COMPACT, APP_BAR_CONTAINER_NAME } from "./appBarContainer";
import { DRAWER_WIDTH } from "./constants";

const AddLink = resolveMuiIcon(AddLinkIcon);
const SettingsApplications = resolveMuiIcon(SettingsApplicationsIcon);
const More = resolveMuiIcon(MoreIcon);

/**
 * Stable DOM id on the built-in Connect button. Exposed so onboarding cues
 * (e.g. `GuideArrow`) can anchor to it without reaching into the AppBar.
 */
export const CONNECT_BUTTON_ELEMENT_ID = "ontoverse-connect-button";

const Bar = styled(MuiAppBar, {
  shouldForwardProp: (prop) => prop !== "open" && prop !== "drawerWidth",
})<{ open?: boolean; drawerWidth: number }>(({ theme, open, drawerWidth }) => ({
  backgroundColor: theme.palette.grey[900],
  transition: theme.transitions.create(["margin", "width"], {
    easing: theme.transitions.easing.sharp,
    duration: theme.transitions.duration.leavingScreen,
  }),
  ...(open && {
    width: `calc(100% - ${drawerWidth}px)`,
    marginRight: drawerWidth,
    transition: theme.transitions.create(["margin", "width"], {
      easing: theme.transitions.easing.easeOut,
      duration: theme.transitions.duration.enteringScreen,
    }),
  }),
}));

export interface AppBarProps {
  /** Left slot: brand / logo. */
  left?: ReactNode;
  /** Center slot content, rendered alongside the visualization-mode toggle portal. */
  center?: ReactNode;
  /** Right slot: custom actions, rendered before the built-in action buttons. */
  right?: ReactNode;
  /** End slot: rendered last, after the drawer/config buttons (e.g. the user menu). Never scrolls away. */
  end?: ReactNode;
  drawerWidth?: number;
  connectLabel?: string;
  /** DOM id set on the Connect button (default {@link CONNECT_BUTTON_ELEMENT_ID}). */
  connectButtonId?: string;
  /** Show the built-in Connect button (defaults to features.connect). */
  showConnect?: boolean;
  /** Host the connection-filter toggle portal (defaults to features.connectionFilter). */
  showConnectionFilter?: boolean;
  /** Host the pack-graph labels toggle portal (defaults to features.labelVisibility). */
  showLabelVisibility?: boolean;
  /** Show the built-in config-panel toggle (defaults to config mode being unlocked). */
  showConfig?: boolean;
  /** Show the built-in open-drawer button (default true). */
  showDrawerToggle?: boolean;
  /** Show the language switcher (default true). */
  showLocaleSwitch?: boolean;
  /** Style overrides for the bar (e.g. a brand background color). */
  sx?: SxProps<Theme>;
}

/**
 * Domain-neutral top bar. Provides Left/Center/Right/End slots plus built-in actions
 * (Connect, connection-filter toggle host, config-mode toggle, drawer toggle)
 * wired to the AppShell and gated by config feature flags. The center and right
 * slots also host the portal targets the visualization stack renders its
 * mode/filter toggles into.
 *
 * Layout (one 64px row, never overlapping):
 *   [left] [center … right actions — scrolls sideways when short of space] [drawer, config, end]
 * The left and end groups never shrink; controls in the middle keep their
 * natural width, so labels never spill out of buttons. The bar is a CSS size
 * container (see appBarContainer.ts): below 1200px of bar width, labelled
 * controls switch to icons.
 */
export function AppBar({
  left,
  center,
  right,
  end,
  drawerWidth = DRAWER_WIDTH,
  connectLabel,
  connectButtonId = CONNECT_BUTTON_ELEMENT_ID,
  showConnect,
  showConnectionFilter,
  showLabelVisibility,
  showConfig,
  showDrawerToggle = true,
  showLocaleSwitch = true,
  sx,
}: Readonly<AppBarProps>) {
  const shell = useAppShell();
  const t = useT();
  const features = shell.features;
  const resolvedConnectLabel = connectLabel ?? t("appBarConnect");

  const connectEnabled = showConnect ?? features.connect;
  const filterEnabled = showConnectionFilter ?? features.connectionFilter;
  const labelToggleEnabled =
    showLabelVisibility ?? features.labelVisibility ?? true;
  // Config button only appears when config mode is unlocked (?config=true).
  const configEnabled = showConfig ?? shell.configMode;

  return (
    <Bar position="fixed" open={shell.drawerOpen} drawerWidth={drawerWidth} sx={sx}>
      <Toolbar
        disableGutters
        sx={{
          minHeight: 64,
          px: 2,
          gap: 1.5,
          containerType: "inline-size",
          containerName: APP_BAR_CONTAINER_NAME,
        }}
      >
        <Box sx={{ flexShrink: 0, display: "flex", alignItems: "stretch", height: 64 }}>
          {left}
        </Box>

        {/* Middle: view toggle and actions. Children keep their natural width;
            when the bar is too short the row can be scrolled sideways (trackpad,
            wheel, touch) instead of squeezing. The scrollbar itself is hidden. */}
        <Box
          sx={{
            flex: 1,
            minWidth: 0,
            height: 64,
            display: "flex",
            alignItems: "center",
            gap: 1,
            overflowX: "auto",
            overflowY: "hidden",
            scrollbarWidth: "none",
            "&::-webkit-scrollbar": { display: "none" },
            "& > *": { flexShrink: 0 },
          }}
        >
          <Box sx={{ display: "flex", alignItems: "center", gap: 1, mx: "auto" }}>
            {center}
            <Box id={VIZ_MODE_TOGGLE_PORTAL_ID} sx={{ display: "flex", alignItems: "center" }} />
          </Box>

          <Box sx={{ display: "flex", alignItems: "center", gap: 1, "& > *": { flexShrink: 0 } }}>
            {right}

            {labelToggleEnabled ? (
              <Box
                id={LABEL_VISIBILITY_TOGGLE_PORTAL_ID}
                sx={{ display: "flex", alignItems: "center" }}
              />
            ) : null}

            {/* Connect sits between the two connection-view controls: the type
                selector names what the view is of, Connect adds to it, and the
                visibility toggle widens it beyond the connected nodes. */}
            {filterEnabled ? (
              <Box
                id={CONNECTION_TYPE_FILTER_PORTAL_ID}
                sx={{ display: "flex", alignItems: "center" }}
              />
            ) : null}

            {connectEnabled ? (
              <Tooltip title={resolvedConnectLabel}>
                <Button
                  id={connectButtonId}
                  color="inherit"
                  size="small"
                  aria-label={resolvedConnectLabel}
                  onClick={() => shell.openConnectionDialog()}
                  startIcon={AddLink ? <AddLink /> : undefined}
                  sx={{
                    ...APP_BAR_PILL_SX,
                    "& .MuiButton-startIcon": { mr: 0.5 },
                    [APP_BAR_COMPACT]: {
                      minWidth: 0,
                      "& .MuiButton-startIcon": { mx: 0 },
                    },
                  }}
                >
                  <Box component="span" sx={{ [APP_BAR_COMPACT]: { display: "none" } }}>
                    {resolvedConnectLabel}
                  </Box>
                </Button>
              </Tooltip>
            ) : null}

            {filterEnabled ? (
              <Box
                id={CONNECTION_VISIBILITY_TOGGLE_PORTAL_ID}
                sx={{ display: "flex", alignItems: "center" }}
              />
            ) : null}

            {showLocaleSwitch ? <LocaleSwitcher /> : null}
          </Box>
        </Box>

        <Box sx={{ flexShrink: 0, display: "flex", alignItems: "center", gap: 0.5 }}>
          {showDrawerToggle ? (
            <IconButton
              color="inherit"
              aria-label={t("appBarOpenDrawer")}
              onClick={shell.openDrawer}
              sx={{ ...(shell.drawerOpen && { display: "none" }) }}
            >
              {More ? <More /> : null}
            </IconButton>
          ) : null}

          {configEnabled ? (
            <IconButton
              color="inherit"
              aria-label={t("appBarToggleSettings")}
              aria-pressed={shell.configPanelOpen}
              onClick={shell.toggleConfigPanel}
              sx={{
                ...(shell.configPanelOpen && { backgroundColor: "rgba(255,255,255,0.12)" }),
              }}
            >
              {SettingsApplications ? <SettingsApplications /> : null}
            </IconButton>
          ) : null}

          {end}
        </Box>
      </Toolbar>
    </Bar>
  );
}
