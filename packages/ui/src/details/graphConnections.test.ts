import { describe, it, expect } from "vitest";
import { EdgeKind, type OntoverseGraphData } from "@ontoverse/core";
import { findConnectionEdgeProperties } from "./graphConnections";

const graph = (edges: unknown[]) =>
  ({ edges, edgesToSend: [] }) as unknown as OntoverseGraphData;

describe("findConnectionEdgeProperties", () => {
  const edge = {
    type: EdgeKind.CUSTOM_CONNECTION,
    connectionType: "link",
    source: 1,
    target: 2,
    properties: { createdBy: "u-1" },
  };

  it("returns the directed edge's properties", () => {
    expect(findConnectionEdgeProperties(graph([edge]), 1, 2, "link")).toEqual({ createdBy: "u-1" });
  });

  it("matches direction and type", () => {
    expect(findConnectionEdgeProperties(graph([edge]), 2, 1, "link")).toBeUndefined();
    expect(findConnectionEdgeProperties(graph([edge]), 1, 2, "other")).toBeUndefined();
  });

  it("reads D3 endpoints and ignores structural edges", () => {
    const d3 = { ...edge, source: { data: { id: 1 } }, target: { data: { id: 2 } } };
    const structural = { ...edge, type: EdgeKind.MEMBERSHIP, properties: { x: 1 } };
    expect(findConnectionEdgeProperties(graph([structural, d3]), 1, 2)).toEqual({ createdBy: "u-1" });
  });

  it("is undefined without graph data", () => {
    expect(findConnectionEdgeProperties(null, 1, 2)).toBeUndefined();
  });
});
