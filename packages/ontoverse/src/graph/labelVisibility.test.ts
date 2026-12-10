import { describe, expect, it } from "vitest";
import {
  applyLabelVisibilityMode,
  labelKindVisible,
  labelVisibilityOptionLabel,
  labelVisibilityOptions,
} from "./labelVisibility";

describe("labelKindVisible", () => {
  it("shows both kinds when the mode is all", () => {
    expect(labelKindVisible(true, "all")).toBe(true);
    expect(labelKindVisible(false, "all")).toBe(true);
  });

  it("shows only items when the mode is items", () => {
    expect(labelKindVisible(true, "items")).toBe(true);
    expect(labelKindVisible(false, "items")).toBe(false);
  });

  it("shows only collections when the mode is collections", () => {
    expect(labelKindVisible(true, "collections")).toBe(false);
    expect(labelKindVisible(false, "collections")).toBe(true);
  });
});

describe("applyLabelVisibilityMode", () => {
  it("keeps a zoom-hidden label hidden", () => {
    expect(applyLabelVisibilityMode(true, "all", "none")).toBe("none");
    expect(applyLabelVisibilityMode(true, "items", "none")).toBe("none");
    expect(applyLabelVisibilityMode(false, "collections", "none")).toBe("none");
  });

  it("does not change the zoom result when the kind is allowed", () => {
    expect(applyLabelVisibilityMode(true, "all", "unset")).toBe("unset");
    expect(applyLabelVisibilityMode(true, "items", "unset")).toBe("unset");
    expect(applyLabelVisibilityMode(false, "collections", "unset")).toBe("unset");
  });

  it("hides a zoom-visible label of the other kind", () => {
    expect(applyLabelVisibilityMode(false, "items", "unset")).toBe("none");
    expect(applyLabelVisibilityMode(true, "collections", "unset")).toBe("none");
  });
});

describe("labelVisibilityOptionLabel", () => {
  it("falls back to Items/Collections when the app has not named them", () => {
    expect(labelVisibilityOptionLabel("all")).toBe("All labels");
    expect(labelVisibilityOptionLabel("items")).toBe("Items only");
    expect(labelVisibilityOptionLabel("collections")).toBe("Collections only");
  });

  it("uses the app's names for the items and collections options", () => {
    const labels = {
      labelVisibilityItems: "People only",
      labelVisibilityCollections: "Hospitals only",
    };
    expect(labelVisibilityOptionLabel("all", labels)).toBe("All labels");
    expect(labelVisibilityOptionLabel("items", labels)).toBe("People only");
    expect(labelVisibilityOptionLabel("collections", labels)).toBe(
      "Hospitals only",
    );
  });

  it("lists all three options in a stable order", () => {
    expect(labelVisibilityOptions({ labelVisibilityItems: "Papers only" })).toEqual([
      { mode: "all", label: "All labels" },
      { mode: "items", label: "Papers only" },
      { mode: "collections", label: "Collections only" },
    ]);
  });

  it("uses an app's short captions when the app supplies them", () => {
    expect(
      labelVisibilityOptions({
        labelVisibilityItems: "People",
        labelVisibilityAll: "All labels",
        labelVisibilityCollections: "Orgs",
      }),
    ).toEqual([
      { mode: "all", label: "All labels" },
      { mode: "items", label: "People" },
      { mode: "collections", label: "Orgs" },
    ]);
  });
});
