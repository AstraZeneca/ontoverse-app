import { describe, expect, it, beforeEach } from "vitest";
import {
  useSelectStore,
  isModifierMultiSelect,
  syncMultiSelectFromModifierEvent,
} from "./useSelection";

describe("syncMultiSelectFromModifierEvent", () => {
  beforeEach(() => {
    useSelectStore.getState().disableMultiSelect();
  });

  it("treats unmodified clicks as single-select even if the flag was stuck on", () => {
    useSelectStore.getState().enableMultiSelect();
    expect(syncMultiSelectFromModifierEvent({})).toBe(false);
    expect(useSelectStore.getState().multiSelect).toBe(false);
  });

  it("enables multi-select for Shift/Ctrl/Meta", () => {
    expect(isModifierMultiSelect({ shiftKey: true })).toBe(true);
    expect(syncMultiSelectFromModifierEvent({ ctrlKey: true })).toBe(true);
    expect(useSelectStore.getState().multiSelect).toBe(true);
  });
});
