import type { MessagesConfig } from "@/lib/config";

/**
 * Which node labels the pack graph shows. "all" keeps the existing zoom-range
 * logic for both items and collections; the other two hide one kind and leave
 * the remaining kind on the same zoom ranges.
 */
export const LABEL_VISIBILITY_MODES = ["all", "items", "collections"] as const;
export type LabelVisibilityMode = (typeof LABEL_VISIBILITY_MODES)[number];

const DEFAULT_OPTION_LABELS: Record<LabelVisibilityMode, string> = {
  all: "All labels",
  items: "Items only",
  collections: "Collections only",
};

const OPTION_LABEL_KEYS: Record<LabelVisibilityMode, string> = {
  all: "labelVisibilityAll",
  items: "labelVisibilityItems",
  collections: "labelVisibilityCollections",
};

/** True when a node of this kind may show a label under `mode`. */
export function labelKindVisible(
  isItem: boolean,
  mode: LabelVisibilityMode,
): boolean {
  if (mode === "all") return true;
  return mode === "items" ? isItem : !isItem;
}

/**
 * Layer the kind-filter on top of a zoom-based display value (`"unset"` /
 * `"none"`). Zoom already said no → stay hidden; otherwise hide the kind the
 * mode does not cover.
 */
export function applyLabelVisibilityMode(
  isItem: boolean,
  mode: LabelVisibilityMode,
  zoomDisplay: string,
): string {
  if (zoomDisplay === "none") return "none";
  return labelKindVisible(isItem, mode) ? zoomDisplay : "none";
}

/** App-overridable caption for one option of the topbar toggle. */
export function labelVisibilityOptionLabel(
  mode: LabelVisibilityMode,
  labels?: MessagesConfig,
): string {
  return labels?.[OPTION_LABEL_KEYS[mode]] || DEFAULT_OPTION_LABELS[mode];
}

/** The three options, labelled for the current app. */
export function labelVisibilityOptions(labels?: MessagesConfig): Array<{
  mode: LabelVisibilityMode;
  label: string;
}> {
  return LABEL_VISIBILITY_MODES.map((mode) => ({
    mode,
    label: labelVisibilityOptionLabel(mode, labels),
  }));
}
