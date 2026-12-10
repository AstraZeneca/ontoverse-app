"use client";

import {
  labelVisibilityOptions,
  setLabelVisibilityOnAllGraphs,
  useLabelVisibilityStore,
  type LabelVisibilityMode,
} from "@ontoverse/core";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
} from "react";
import Box from "@mui/material/Box";
import { useT } from "../i18n/LocaleContext";
import { useVisualisationStack } from "./VisualisationStackContext";
import {
  LABEL_VISIBILITY_TOGGLE_ORDER,
  ringFromSegmentRects,
} from "./labelVisibilityRing";

export const LABEL_VISIBILITY_TOGGLE_PORTAL_ID = "label-visibility-toggle";

const RING_EASING = "cubic-bezier(.4,1.2,.4,1)";
/** Side padding of the middle segment: room for an arrow glyph plus breathing space. */
const MIDDLE_SIDE_PADDING_PX = 22;

const SEGMENT_BASE: CSSProperties = {
  appearance: "none",
  position: "relative",
  flex: "none",
  whiteSpace: "nowrap",
  border: 0,
  background: "transparent",
  font: "600 12.5px/1 Inter, system-ui, sans-serif",
  padding: "7px 9px",
  borderRadius: 999,
  transition: "color .2s",
};

function arrowStyle(
  side: "left" | "right",
  show: boolean,
): CSSProperties {
  return {
    position: "absolute",
    top: "50%",
    [side]: 2,
    display: "flex",
    pointerEvents: "none",
    opacity: show ? 1 : 0,
    transform: show
      ? "translateY(-50%)"
      : `translateY(-50%) translateX(${side === "left" ? 5 : -5}px)`,
    transition: `opacity .22s, transform .3s ${RING_EASING}`,
  };
}

function ArrowGlyph({ dir }: Readonly<{ dir: "left" | "right" }>) {
  return (
    <svg
      width="9"
      height="8"
      viewBox="0 0 9 8"
      aria-hidden
      style={{
        display: "block",
        transform: dir === "right" ? "scaleX(-1)" : undefined,
      }}
    >
      <path
        d="M8 4H1.75M3.4 1.4 1.2 4l2.2 2.6"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.25"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function LabelVisibilityToggle() {
  const stack = useVisualisationStack();
  const t = useT();
  const value = useLabelVisibilityStore((s) => s.mode);
  const options = labelVisibilityOptions({
    labelVisibilityAll: t("labelVisibilityAll"),
    labelVisibilityItems: t("labelVisibilityItems"),
    labelVisibilityCollections: t("labelVisibilityCollections"),
  });
  const trackRef = useRef<HTMLDivElement>(null);
  const segRefs = useRef<Partial<Record<LabelVisibilityMode, HTMLButtonElement>>>(
    {},
  );
  const [ring, setRing] = useState({ left: 2, width: 0 });

  const activeViz = stack.definitions.find((d) => d.id === stack.activeId);
  const enabled = Boolean(activeViz?.supportsLabelVisibility);

  const measure = useCallback(() => {
    const track = trackRef.current;
    const items = segRefs.current.items;
    const all = segRefs.current.all;
    const collections = segRefs.current.collections;
    if (!track || !items || !all || !collections) return;
    const next = ringFromSegmentRects(
      value,
      {
        items: items.getBoundingClientRect(),
        all: all.getBoundingClientRect(),
        collections: collections.getBoundingClientRect(),
      },
      track.getBoundingClientRect().left,
    );
    setRing((prev) =>
      prev.left === next.left && prev.width === next.width ? prev : next,
    );
  }, [value]);

  useLayoutEffect(() => {
    if (!enabled) return;
    measure();
    const id = window.setInterval(measure, 30);
    const stop = window.setTimeout(() => window.clearInterval(id), 420);
    return () => {
      window.clearInterval(id);
      window.clearTimeout(stop);
    };
  }, [enabled, measure, t]);

  useEffect(() => {
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [measure]);

  if (!enabled) return null;

  const isSelected = (id: LabelVisibilityMode) => value === id;
  const isActive = (id: LabelVisibilityMode) => value === "all" || value === id;
  const colorFor = (id: LabelVisibilityMode) =>
    isActive(id) ? "#fff" : "rgba(255,255,255,.5)";

  const select = (id: LabelVisibilityMode) => {
    setLabelVisibilityOnAllGraphs(id);
    queueMicrotask(() => segRefs.current[id]?.focus());
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const i = LABEL_VISIBILITY_TOGGLE_ORDER.indexOf(value);
    if (event.key === "ArrowRight") {
      event.preventDefault();
      select(LABEL_VISIBILITY_TOGGLE_ORDER[Math.min(i + 1, 2)] ?? value);
    }
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      select(LABEL_VISIBILITY_TOGGLE_ORDER[Math.max(i - 1, 0)] ?? value);
    }
  };

  return (
    <Box
      ref={trackRef}
      role="radiogroup"
      aria-label={t("labelVisibility")}
      tabIndex={-1}
      onKeyDown={onKeyDown}
      sx={{
        position: "relative",
        display: "inline-flex",
        gap: 0,
        p: "2px",
        bgcolor: "rgba(255,255,255,.1)",
        borderRadius: 999,
        "& button": {
          cursor: "pointer",
        },
        "& button[aria-disabled='true']": {
          cursor: "default",
          pointerEvents: "none",
        },
        "& button:not([aria-disabled='true']):hover": {
          color: "#fff !important",
        },
      }}
    >
      <span
        aria-hidden
        style={{
          position: "absolute",
          top: 2,
          bottom: 2,
          left: ring.left,
          width: ring.width,
          borderRadius: 999,
          boxShadow: "inset 0 0 0 1.5px rgba(255,255,255,.9)",
          pointerEvents: "none",
          transition: `left .34s ${RING_EASING}, width .34s ${RING_EASING}`,
        }}
      />
      {LABEL_VISIBILITY_TOGGLE_ORDER.map((id) => (
        <button
          key={id}
          ref={(el) => {
            if (el) segRefs.current[id] = el;
            else delete segRefs.current[id];
          }}
          type="button"
          role="radio"
          aria-checked={isActive(id)}
          aria-disabled={isSelected(id) || undefined}
          tabIndex={value === id ? 0 : -1}
          onClick={() => {
            if (!isSelected(id)) select(id);
          }}
          style={
            id === "all"
              ? {
                  ...SEGMENT_BASE,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  padding: `7px ${MIDDLE_SIDE_PADDING_PX}px`,
                  color: colorFor(id),
                }
              : { ...SEGMENT_BASE, color: colorFor(id) }
          }
        >
          {id === "all" ? (
            <span aria-hidden style={arrowStyle("left", value === "all")}>
              <ArrowGlyph dir="left" />
            </span>
          ) : null}
          {options.find((option) => option.mode === id)?.label ?? id}
          {id === "all" ? (
            <span aria-hidden style={arrowStyle("right", value === "all")}>
              <ArrowGlyph dir="right" />
            </span>
          ) : null}
        </button>
      ))}
    </Box>
  );
}
