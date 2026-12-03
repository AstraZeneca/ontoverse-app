import { create } from "zustand";

/**
 * View-local UI selection state (id-based / primitive only).
 *
 * The authoritative selection is the app-global, id-based
 * {@link ../../selection/sharedSelection SharedSelection}. This store only holds
 * transient UI flags that are not part of that model. `multiSelect` mirrors
 * whether Shift/Ctrl is held so click handlers can accumulate selection.
 *
 * NOTE: the former D3-node fields (`selectedTopic`, `selectedChipClone`) were
 * removed - collection highlight now lives in `SharedSelection.collectionIds`
 * and clone-chip navigation resolves item ids per-graph.
 */
export type SelectState = {
  multiSelect: boolean;
  enableMultiSelect: () => void;
  disableMultiSelect: () => void;
};

export const useSelectStore = create<SelectState>((set) => ({
  multiSelect: false,
  enableMultiSelect: () => set({ multiSelect: true }),
  disableMultiSelect: () => set({ multiSelect: false }),
}));

/** Shift/Ctrl/Meta on the pointer event — not a sticky keydown flag. */
export function isModifierMultiSelect(event: {
  shiftKey?: boolean;
  ctrlKey?: boolean;
  metaKey?: boolean;
}): boolean {
  return Boolean(event.shiftKey || event.ctrlKey || event.metaKey);
}

/**
 * Align the multi-select flag with this click's modifiers. A click without
 * Shift/Ctrl/Meta always leaves single-select, even if a prior keyup was missed.
 */
export function syncMultiSelectFromModifierEvent(event: {
  shiftKey?: boolean;
  ctrlKey?: boolean;
  metaKey?: boolean;
}): boolean {
  const multi = isModifierMultiSelect(event);
  if (multi) useSelectStore.getState().enableMultiSelect();
  else useSelectStore.getState().disableMultiSelect();
  return multi;
}
