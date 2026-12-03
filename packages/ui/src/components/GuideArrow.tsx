"use client";

import { useLayoutEffect, useState } from "react";
import Box from "@mui/material/Box";
import { useTheme } from "@mui/material/styles";

type Point = { x: number; y: number };

/** Where on an element's bounding box an arrow end anchors. */
export type GuideArrowAnchor = "top" | "bottom" | "center";

export interface GuideArrowProps {
  /** Whether the arrow is shown (usually tied to an onboarding/modal flag). */
  visible: boolean;
  /** DOM id of the element the arrow starts from. */
  sourceElementId: string;
  /** DOM id of the element the arrow points at. */
  targetElementId: string;
  /** Which edge of the source element the arrow leaves from (default `top`). */
  sourceAnchor?: GuideArrowAnchor;
  /** Which edge of the target element the arrow points to (default `bottom`). */
  targetAnchor?: GuideArrowAnchor;
  /** Stroke/fill color. Defaults to the MUI theme primary color. */
  color?: string;
  /** Path stroke width in px (default 4). */
  strokeWidth?: number;
  /** How much the connecting line bows (0 = straight, default 0.55). */
  curvature?: number;
  /** Overlay stacking order. Default 1400 (above the MUI modal layer at 1300). */
  zIndex?: number;
  /** Animate a pulsing ring at the target (default true). */
  pulse?: boolean;
  /** Unique id used to namespace the SVG marker (default `ontoverse-guide-arrow`). */
  id?: string;
}

function anchorPoint(rect: DOMRect, anchor: GuideArrowAnchor): Point {
  const x = rect.left + rect.width / 2;
  if (anchor === "top") return { x, y: rect.top };
  if (anchor === "bottom") return { x, y: rect.bottom + 2 };
  return { x, y: rect.top + rect.height / 2 };
}

function readAnchorPoints(
  sourceElementId: string,
  targetElementId: string,
  sourceAnchor: GuideArrowAnchor,
  targetAnchor: GuideArrowAnchor,
): { from: Point; to: Point } | null {
  const source = document.getElementById(sourceElementId);
  const target = document.getElementById(targetElementId);
  if (!source || !target) return null;
  return {
    from: anchorPoint(source.getBoundingClientRect(), sourceAnchor),
    to: anchorPoint(target.getBoundingClientRect(), targetAnchor),
  };
}

function buildCurvedPath(from: Point, to: Point, curvature: number): string {
  const controlX = from.x + (to.x - from.x) * 0.45;
  const controlY = from.y - Math.max(80, (from.y - to.y) * curvature);
  return `M ${from.x} ${from.y} Q ${controlX} ${controlY} ${to.x} ${to.y}`;
}

/**
 * Domain-neutral onboarding cue: a curved arrow overlay that visually links two
 * DOM elements (by id) — e.g. a call-to-action in a dialog and the toolbar
 * button it refers to. Purely presentational and config-driven: color defaults
 * to the theme's primary color, and every visual aspect is a prop. The host
 * owns visibility and supplies the two element ids.
 */
export function GuideArrow({
  visible,
  sourceElementId,
  targetElementId,
  sourceAnchor = "top",
  targetAnchor = "bottom",
  color,
  strokeWidth = 4,
  curvature = 0.55,
  zIndex = 1400,
  pulse = true,
  id = "ontoverse-guide-arrow",
}: Readonly<GuideArrowProps>) {
  const theme = useTheme();
  const arrowColor = color ?? theme.palette.primary.main;
  const markerId = `${id}-head`;

  const [anchors, setAnchors] = useState<{ from: Point; to: Point } | null>(null);

  useLayoutEffect(() => {
    if (!visible) {
      setAnchors(null);
      return;
    }

    const update = () => {
      setAnchors(
        readAnchorPoints(sourceElementId, targetElementId, sourceAnchor, targetAnchor),
      );
    };

    update();
    // Re-measure across the next couple of frames so the arrow settles after
    // the dialog/toolbar finish their enter transitions.
    const raf1 = requestAnimationFrame(update);
    const raf2 = requestAnimationFrame(() => requestAnimationFrame(update));

    window.addEventListener("resize", update);
    window.addEventListener("scroll", update, true);

    const observer = new ResizeObserver(update);
    const source = document.getElementById(sourceElementId);
    const target = document.getElementById(targetElementId);
    const dialogPaper = source?.closest(".MuiDialog-paper");
    source?.addEventListener("transitionend", update);
    target?.addEventListener("transitionend", update);
    if (source) observer.observe(source);
    if (target) observer.observe(target);
    if (dialogPaper) observer.observe(dialogPaper);

    return () => {
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
      window.removeEventListener("resize", update);
      window.removeEventListener("scroll", update, true);
      source?.removeEventListener("transitionend", update);
      target?.removeEventListener("transitionend", update);
      observer.disconnect();
    };
  }, [visible, sourceElementId, targetElementId, sourceAnchor, targetAnchor]);

  if (!visible || !anchors) return null;

  const path = buildCurvedPath(anchors.from, anchors.to, curvature);
  const pointerX = anchors.to.x + 3.5;
  const pointerY = anchors.to.y - 3.5;

  return (
    <Box
      component="svg"
      aria-hidden
      sx={{
        position: "fixed",
        inset: 0,
        width: "100%",
        height: "100%",
        pointerEvents: "none",
        zIndex,
        overflow: "visible",
      }}
    >
      <defs>
        <marker
          id={markerId}
          markerWidth="10"
          markerHeight="10"
          refX="8"
          refY="5"
          orient="auto"
        >
          <path d="M0,0 L10,5 L0,10 Z" fill={arrowColor} />
        </marker>
      </defs>

      <g opacity="0.8">
        <path
          d={path}
          fill="none"
          stroke={arrowColor}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          markerEnd={`url(#${markerId})`}
        />
        <circle cx={anchors.from.x} cy={anchors.from.y} r={7} fill={arrowColor} />
      </g>

      {pulse ? (
        <g>
          <circle
            cx={pointerX}
            cy={pointerY}
            r={7}
            fill="none"
            stroke={arrowColor}
            strokeWidth={2}
            opacity={0}
          >
            <animate attributeName="r" from="7" to="18" dur="2s" repeatCount="indefinite" />
            <animate attributeName="opacity" from="0.65" to="0" dur="2s" repeatCount="indefinite" />
          </circle>
          <circle
            cx={pointerX}
            cy={pointerY}
            r={7}
            fill="none"
            stroke={arrowColor}
            strokeWidth={3}
          >
            <animate attributeName="r" values="7;9;7" dur="1.4s" repeatCount="indefinite" />
            <animate attributeName="stroke-opacity" values="1;0.55;1" dur="1.4s" repeatCount="indefinite" />
          </circle>
        </g>
      ) : null}
    </Box>
  );
}
