import { describe, expect, it } from "vitest";
import { EdgeKind, type BranchNodeByD3, type EdgeFromServer } from "./GraphDataModel";
import { replaceEdgeIdWithSolidData } from "./replaceIdWithSolidData";

const node = (id: number) => ({ data: { id } }) as unknown as BranchNodeByD3<unknown, unknown>;
const base: EdgeFromServer = {
  id: 1,
  type: EdgeKind.CUSTOM_CONNECTION,
  connectionType: "X",
  source: 1,
  target: 2,
  value: 1,
  weight: 1,
};

describe("replaceEdgeIdWithSolidData", () => {
  it("keeps app-defined properties on the D3 edge", () => {
    const [edge] = replaceEdgeIdWithSolidData(
      [{ ...base, properties: { createdBy: "u-1" } }],
      [node(1), node(2)],
    );
    expect(edge?.properties).toEqual({ createdBy: "u-1" });
  });

  it("adds no properties key when the server edge has none", () => {
    const [edge] = replaceEdgeIdWithSolidData([base], [node(1), node(2)]);
    expect(edge && "properties" in edge).toBe(false);
  });
});
