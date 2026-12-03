import { afterEach, describe, expect, it } from "vitest";
import { GRAPH_CONFIG } from "@/components/graphs/GraphConfig";
import { NodeKind } from "@/model/GraphDataModel";
import {
  getLabelStrokeColor,
  getLabelStrokeWidth,
} from "./HierarchyUtils";

describe("item label stroke", () => {
  afterEach(() => {
    delete GRAPH_CONFIG.itemLabelStroke;
    delete GRAPH_CONFIG.itemLabelStrokeWidth;
  });

  it("does not outline item labels unless the app configures a stroke", () => {
    expect(getLabelStrokeColor(NodeKind.Item, 0)).toBe("none");
    expect(getLabelStrokeWidth(NodeKind.Item, 0, 2, 1)).toBeCloseTo(0.3);
  });

  it("uses the app's item-label halo when configured", () => {
    GRAPH_CONFIG.itemLabelStroke = "#fff";
    GRAPH_CONFIG.itemLabelStrokeWidth = 3;
    expect(getLabelStrokeColor(NodeKind.Item, 0)).toBe("#fff");
    expect(getLabelStrokeColor(NodeKind.Clone, 0)).toBe("#fff");
    expect(getLabelStrokeWidth(NodeKind.Item, 0, 2, 1)).toBe(3);
    expect(getLabelStrokeWidth(NodeKind.Item, 0, 2, 2)).toBe(1.5);
  });

  it("does not change collection label outlines", () => {
    GRAPH_CONFIG.itemLabelStroke = "#fff";
    GRAPH_CONFIG.itemLabelStrokeWidth = 3;
    expect(getLabelStrokeColor(NodeKind.Collection, 1)).toBe("#f3dfec");
    expect(getLabelStrokeWidth(NodeKind.Collection, 1, 2, 1)).toBe(6);
  });
});
