import type { LabelVisibilityMode } from "@ontoverse/core";

export const LABEL_VISIBILITY_TOGGLE_ORDER: readonly LabelVisibilityMode[] = [
  "items",
  "all",
  "collections",
];

type SegmentRect = Readonly<{ left: number; right: number }>;

/**
 * Ring left/width relative to the track. In `all` the ring spans items→collections;
 * otherwise it hugs the selected segment.
 */
export function ringFromSegmentRects(
  value: LabelVisibilityMode,
  rects: Readonly<Record<LabelVisibilityMode, SegmentRect>>,
  trackLeft: number,
): { left: number; width: number } {
  const first = value === "collections" ? rects.collections : rects.items;
  const last = value === "items" ? rects.items : rects.collections;
  const left = first.left - trackLeft;
  return { left, width: last.right - trackLeft - left };
}
