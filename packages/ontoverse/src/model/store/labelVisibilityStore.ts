import { create } from "zustand";
import type { LabelVisibilityMode } from "@/components/graphs/labelVisibility";

type LabelVisibilityStore = {
  mode: LabelVisibilityMode;
  setMode: (mode: LabelVisibilityMode) => void;
};

/**
 * Which pack-graph labels are on. Global on purpose: unlike the connection
 * filter, this is a view preference, not per-graph derived state, so it is not
 * snapshotted into {@link GraphRuntime}.
 */
export const useLabelVisibilityStore = create<LabelVisibilityStore>((set) => ({
  mode: "all",
  setMode: (mode) => set({ mode }),
}));

export type { LabelVisibilityStore };
