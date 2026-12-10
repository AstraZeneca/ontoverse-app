"use client";

import { useLayoutEffect, useRef, useState } from "react";
import {
  Box,
  ToggleButton,
  ToggleButtonGroup,
  Tooltip,
} from "@mui/material";
import AccountTreeIcon from "@mui/icons-material/AccountTree";
import { resolveMuiIcon } from "../lib/resolveMuiIcon";
import { APP_BAR_COMPACT } from "../layout/appBarContainer";
import { useT } from "../i18n/LocaleContext";
import { useVisualisationStack } from "./VisualisationStackContext";
import type { VisualizationId } from "./types";

export const VIZ_MODE_TOGGLE_PORTAL_ID = "viz-mode-toggle";

const RING_EASING = "cubic-bezier(.4,1.2,.4,1)";
const SIDE_RADIUS = "8px";

interface Ring {
  left: number;
  width: number;
  borderRadius: string;
}

export function VisualisationStackToggle() {
  const { activeId, setActiveId, definitions } = useVisualisationStack();
  const t = useT();
  const groupRef = useRef<HTMLDivElement>(null);
  const [ring, setRing] = useState<Ring | null>(null);

  useLayoutEffect(() => {
    const group = groupRef.current;
    if (!group) return;
    const measure = () => {
      const selected = group.querySelector<HTMLElement>(".Mui-selected");
      if (!selected) {
        setRing(null);
        return;
      }
      const box = selected.getBoundingClientRect();
      const next = {
        left: box.left - group.getBoundingClientRect().left,
        width: box.width,
        borderRadius: getComputedStyle(selected).borderRadius,
      };
      setRing((prev) =>
        prev?.left === next.left &&
        prev.width === next.width &&
        prev.borderRadius === next.borderRadius
          ? prev
          : next,
      );
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(group);
    return () => observer.disconnect();
  }, [activeId, definitions]);

  if (definitions.length <= 1) {
    return null;
  }

  return (
    <Box sx={{ position: "relative", display: "inline-flex" }}>
      <ToggleButtonGroup
        ref={groupRef}
        exclusive
        size="small"
        value={activeId}
        onChange={(_, value: VisualizationId | null) => {
          if (value) setActiveId(value);
        }}
        aria-label={t("visualizationMode")}
        sx={{
          borderRadius: SIDE_RADIUS,
          bgcolor: "rgba(255,255,255,.1)",
          "& .MuiToggleButtonGroup-firstButton": {
            borderTopLeftRadius: SIDE_RADIUS,
            borderBottomLeftRadius: SIDE_RADIUS,
          },
          "& .MuiToggleButtonGroup-lastButton": {
            borderTopRightRadius: SIDE_RADIUS,
            borderBottomRightRadius: SIDE_RADIUS,
          },
          "& .MuiToggleButton-root": {
            px: 1.25,
            py: 0.5,
            borderColor: "transparent",
            color: "rgba(255,255,255,.5)",
            fontFamily: "Inter, system-ui, sans-serif",
            fontSize: 12.5,
            fontWeight: 600,
            letterSpacing: "normal",
            textTransform: "none",
            transition: "color .2s",
            "&:hover": { color: "#fff", bgcolor: "transparent" },
            "&.Mui-selected, &.Mui-selected:hover": {
              color: "#fff",
              bgcolor: "transparent",
              cursor: "default",
            },
          },
        }}
      >
        {definitions.map((definition) => {
          const Icon = resolveMuiIcon(definition.icon ?? AccountTreeIcon);
          return (
            <Tooltip
              key={definition.id}
              title={definition.tooltip ?? definition.label}
            >
              <ToggleButton value={definition.id} aria-label={definition.label}>
                {Icon ? (
                  <Icon fontSize="small" sx={{ mr: 0.5, [APP_BAR_COMPACT]: { mr: 0 } }} />
                ) : null}
                {/* Icon-only when the bar is compact; the tooltip and aria-label keep the name. */}
                <Box component="span" sx={{ [APP_BAR_COMPACT]: { display: "none" } }}>
                  {definition.label}
                </Box>
              </ToggleButton>
            </Tooltip>
          );
        })}
      </ToggleButtonGroup>
      {/* Outside the group: it counts every child when rounding its end buttons. */}
      {ring ? (
        <span
          aria-hidden
          style={{
            position: "absolute",
            top: 0,
            bottom: 0,
            left: ring.left,
            width: ring.width,
            borderRadius: ring.borderRadius,
            boxShadow: "inset 0 0 0 1.5px rgba(255,255,255,.9)",
            pointerEvents: "none",
            transition: `left .34s ${RING_EASING}, width .34s ${RING_EASING}, border-radius .34s ${RING_EASING}`,
          }}
        />
      ) : null}
    </Box>
  );
}
