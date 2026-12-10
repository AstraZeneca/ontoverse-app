import { create } from "zustand";
import {
  applyGraphRuntimeSettings,
  clearPersistedGraphRuntimeSettings,
  createDefaultGraphRuntimeSettings,
  persistGraphRuntimeSettings,
  type GraphRuntimeSettings,
} from "@/components/graphs/graphRuntimeSettings";

type GraphRuntimeSettingsStore = {
  settings: GraphRuntimeSettings;
  isDirty: boolean;
  setSettings: (next: GraphRuntimeSettings, options?: { persist?: boolean }) => void;
  patchSettings: (
    patch: Partial<GraphRuntimeSettings>,
    options?: { persist?: boolean },
  ) => void;
  resetToDefaults: () => void;
  applyCurrent: () => void;
};

export const useGraphRuntimeSettingsStore = create<GraphRuntimeSettingsStore>(
  (set, get) => ({
    settings: createDefaultGraphRuntimeSettings(),
    isDirty: false,
    setSettings: (next, options = { persist: true }) => {
      set({ settings: next, isDirty: true });
      applyGraphRuntimeSettings(next);
      if (options.persist) persistGraphRuntimeSettings(next);
    },
    patchSettings: (patch, options = { persist: true }) => {
      const next = { ...get().settings, ...patch };
      get().setSettings(next, options);
    },
    resetToDefaults: () => {
      clearPersistedGraphRuntimeSettings();
      const defaults = createDefaultGraphRuntimeSettings();
      set({ settings: defaults, isDirty: false });
      applyGraphRuntimeSettings(defaults);
    },
    applyCurrent: () => {
      applyGraphRuntimeSettings(get().settings);
    },
  }),
);
