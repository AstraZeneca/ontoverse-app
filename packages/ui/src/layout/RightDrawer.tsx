"use client";

import { useCallback, useRef, useState, type ReactNode } from "react";
import Box from "@mui/material/Box";
import Divider from "@mui/material/Divider";
import Drawer from "@mui/material/Drawer";
import IconButton from "@mui/material/IconButton";
import Toolbar from "@mui/material/Toolbar";
import { useTheme } from "@mui/material/styles";
import ChevronLeftIcon from "@mui/icons-material/ChevronLeft";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import DragHandleIcon from "@mui/icons-material/DragHandle";
import { resolveMuiIcon } from "../lib/resolveMuiIcon";
import { useAppShell } from "../appshell/AppShellContext";
import { useT } from "../i18n/LocaleContext";
import { DRAWER_WIDTH } from "./constants";

const ChevronLeft = resolveMuiIcon(ChevronLeftIcon);
const ChevronRight = resolveMuiIcon(ChevronRightIcon);
const DragHandle = resolveMuiIcon(DragHandleIcon);

export interface RightDrawerProps {
  /** Top region content (e.g. search / filter). */
  top?: ReactNode;
  /** Bottom region content (e.g. selected-entity details). */
  bottom?: ReactNode;
  /** Extra content shown in the drawer header, left of the collapse button. */
  header?: ReactNode;
  drawerWidth?: number;
  /** Initial height % of the top region when both regions are present (default 50). */
  initialTopPercent?: number;
  /** Minimum height % each region may shrink to while dragging (default 25). */
  minPercent?: number;
  /** Overrides the drawer-open state (defaults to the AppShell drawer state). */
  open?: boolean;
}

/**
 * Persistent right details drawer with an auto-splitting body: when both `top`
 * and `bottom` are supplied it renders a draggable vertical split; with only one
 * region it fills the height (no divider). Open/close is driven by the AppShell.
 */
export function RightDrawer({
  top,
  bottom,
  header,
  drawerWidth = DRAWER_WIDTH,
  initialTopPercent = 50,
  minPercent = 25,
  open,
}: Readonly<RightDrawerProps>) {
  const theme = useTheme();
  const shell = useAppShell();
  const t = useT();
  const isOpen = open ?? shell.drawerOpen;

  const containerRef = useRef<HTMLDivElement>(null);
  const [topPercent, setTopPercent] = useState(initialTopPercent);
  const [isDragging, setIsDragging] = useState(false);

  const handleMouseDown = useCallback(() => {
    setIsDragging(true);
    const onMove = (e: MouseEvent) => {
      const el = containerRef.current;
      if (!el) return;
      const y = e.clientY - el.getBoundingClientRect().top;
      const pct = (y / el.offsetHeight) * 100;
      setTopPercent(Math.max(minPercent, Math.min(100 - minPercent, pct)));
    };
    window.addEventListener("mousemove", onMove);
    window.addEventListener(
      "mouseup",
      () => {
        setIsDragging(false);
        window.removeEventListener("mousemove", onMove);
      },
      { once: true },
    );
  }, [minPercent]);

  const CollapseIcon = theme.direction === "rtl" ? ChevronLeft : ChevronRight;
  const hasSplit = top != null && bottom != null;

  return (
    <Drawer
      variant="persistent"
      anchor="right"
      open={isOpen}
      sx={{
        width: drawerWidth,
        flexShrink: 0,
        "& .MuiDrawer-paper": {
          width: drawerWidth,
          overflow: "visible",
          display: "flex",
          flexDirection: "column",
        },
      }}
    >
      <Toolbar
        variant="dense"
        disableGutters
        sx={{ display: "flex", alignItems: "center", px: 1, gap: 1 }}
      >
        <Box sx={{ flex: 1, minWidth: 0 }}>{header}</Box>
        <IconButton aria-label={t("closeDrawer")} onClick={shell.closeDrawer}>
          {CollapseIcon ? <CollapseIcon /> : null}
        </IconButton>
      </Toolbar>
      <Divider />
      <Box
        ref={containerRef}
        sx={{
          display: "flex",
          flexDirection: "column",
          flex: 1,
          minHeight: 0,
          width: "100%",
        }}
      >
        {top != null ? (
          <Box
            sx={{
              flex: hasSplit ? `0 1 ${topPercent}%` : 1,
              minHeight: hasSplit ? `${minPercent}%` : 0,
              maxHeight: hasSplit ? `${100 - minPercent}%` : "none",
              overflow: isDragging ? "hidden" : "visible",
            }}
          >
            {top}
          </Box>
        ) : null}

        {hasSplit ? (
          <Divider
            onMouseDown={handleMouseDown}
            sx={{
              cursor: "row-resize",
              height: 16,
              flexShrink: 0,
              zIndex: 10,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            {DragHandle ? (
              <DragHandle sx={{ color: "#888", pt: "6px", height: 32 }} />
            ) : null}
          </Divider>
        ) : null}

        {bottom != null ? (
          <Box
            sx={{
              flex: 1,
              minHeight: 0,
              overflow: "auto",
              overscrollBehavior: "contain",
              display: "flex",
              flexDirection: "column",
            }}
          >
            {bottom}
          </Box>
        ) : null}
      </Box>
    </Drawer>
  );
}
