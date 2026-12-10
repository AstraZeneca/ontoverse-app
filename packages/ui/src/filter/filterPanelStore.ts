import { create } from "zustand";

/** UI-only state for the filter panel (independent of the shared selection). */
export interface FilterPanelStore {
  showSelectedOnly: boolean;
  toggleShowSelectedOnly: () => void;
  setShowSelectedOnly: (value: boolean) => void;
}

export const useFilterPanelStore = create<FilterPanelStore>((set) => ({
  showSelectedOnly: false,
  toggleShowSelectedOnly: () =>
    set((state) => ({ showSelectedOnly: !state.showSelectedOnly })),
  setShowSelectedOnly: (value: boolean) => set({ showSelectedOnly: value }),
}));
