import { describe, expect, it } from "vitest";
import {
  buildConnectionDialogState,
  CLOSED_CONNECTION_DIALOG,
  shouldAutoOpenDrawer,
} from "./appShellLogic";
import { readConfigFlagFromSearch } from "./configMode";

describe("readConfigFlagFromSearch", () => {
  it("is true only for config=true", () => {
    expect(readConfigFlagFromSearch("?config=true")).toBe(true);
    expect(readConfigFlagFromSearch("?foo=1&config=true")).toBe(true);
  });

  it("is false when absent or not exactly true", () => {
    expect(readConfigFlagFromSearch("")).toBe(false);
    expect(readConfigFlagFromSearch("?config=1")).toBe(false);
    expect(readConfigFlagFromSearch("?config=false")).toBe(false);
    expect(readConfigFlagFromSearch("?other=true")).toBe(false);
  });
});

describe("shouldAutoOpenDrawer", () => {
  it("stays closed when nothing is selected", () => {
    expect(
      shouldAutoOpenDrawer({
        hasSelectedItem: false,
        hasSelectedCollection: false,
        hasSelectedConnection: false,
      }),
    ).toBe(false);
  });

  it.each([
    ["item", { hasSelectedItem: true, hasSelectedCollection: false, hasSelectedConnection: false }],
    ["collection", { hasSelectedItem: false, hasSelectedCollection: true, hasSelectedConnection: false }],
    ["connection", { hasSelectedItem: false, hasSelectedCollection: false, hasSelectedConnection: true }],
  ])("opens for a selected %s", (_kind, presence) => {
    expect(shouldAutoOpenDrawer(presence)).toBe(true);
  });
});

describe("buildConnectionDialogState", () => {
  it("resolves source/type/launch-graph from context when not explicit", () => {
    const state = buildConnectionDialogState(undefined, {
      lastSelectedItemId: 42,
      activeGraphId: "graph-a",
      defaultConnectionType: "link",
    });
    expect(state).toEqual({
      open: true,
      connectionType: "link",
      sourceId: 42,
      targetId: undefined,
      launchGraphId: "graph-a",
    });
  });

  it("prefers explicit options over the resolved context", () => {
    const state = buildConnectionDialogState(
      { sourceId: 7, targetId: 9, connectionType: "coauthored", launchGraphId: "graph-b" },
      { lastSelectedItemId: 42, activeGraphId: "graph-a", defaultConnectionType: "link" },
    );
    expect(state).toEqual({
      open: true,
      connectionType: "coauthored",
      sourceId: 7,
      targetId: 9,
      launchGraphId: "graph-b",
    });
  });

  it("falls back to a selected collection as the source", () => {
    const state = buildConnectionDialogState(undefined, {
      lastSelectedCollectionId: 500,
      defaultConnectionType: "link",
    });
    expect(state.sourceId).toBe(500);
  });

  it("prefers a selected item over a selected collection", () => {
    const state = buildConnectionDialogState(undefined, {
      lastSelectedItemId: 42,
      lastSelectedCollectionId: 500,
    });
    expect(state.sourceId).toBe(42);
  });

  it("leaves fields undefined when neither explicit nor derivable", () => {
    const state = buildConnectionDialogState(undefined, {});
    expect(state.open).toBe(true);
    expect(state.sourceId).toBeUndefined();
    expect(state.connectionType).toBeUndefined();
    expect(state.launchGraphId).toBeUndefined();
  });

  it("normalizes a null active graph to undefined launchGraphId", () => {
    const state = buildConnectionDialogState(undefined, {
      lastSelectedItemId: 1,
      activeGraphId: null,
      defaultConnectionType: "link",
    });
    expect(state.launchGraphId).toBeUndefined();
  });

  it("CLOSED_CONNECTION_DIALOG is closed with no residual fields", () => {
    expect(CLOSED_CONNECTION_DIALOG).toEqual({ open: false });
  });
});
