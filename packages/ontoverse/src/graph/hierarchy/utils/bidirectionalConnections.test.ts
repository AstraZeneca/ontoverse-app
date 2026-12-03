import { describe, expect, it } from "vitest";
import { EdgeKind, type BranchNodeByD3, type Edge } from "@/model/GraphDataModel";
import {
  collapseBidirectionalConnections,
  connectionRenderKey,
} from "./bidirectionalConnections";

const node = (id: number) => ({ data: { id } }) as unknown as BranchNodeByD3;

function edge(sourceId: number, targetId: number, connectionType = "LINK"): Edge {
  return {
    id: sourceId * 1000 + targetId,
    type: EdgeKind.CUSTOM_CONNECTION,
    connectionType,
    source: node(sourceId),
    target: node(targetId),
    value: 1,
    weight: 1,
  };
}

const asPairs = (edges: Edge[]) =>
  edges.map((e) => [e.source.data.id, e.target.data.id, !!e.bidirectional]);

describe("collapseBidirectionalConnections", () => {
  it("draws a mutual pair as one bidirectional edge", () => {
    const drawn = collapseBidirectionalConnections([edge(1, 2), edge(2, 1)]);
    expect(asPairs(drawn)).toEqual([[1, 2, true]]);
  });

  it("keeps a one-way connection one-way", () => {
    const drawn = collapseBidirectionalConnections([edge(1, 2)]);
    expect(asPairs(drawn)).toEqual([[1, 2, false]]);
  });

  it("clears the flag when the reverse edge is gone", () => {
    const remaining = edge(1, 2);
    remaining.bidirectional = true;
    expect(asPairs(collapseBidirectionalConnections([remaining]))).toEqual([
      [1, 2, false],
    ]);
  });

  it("does not pair edges of different connection types", () => {
    const drawn = collapseBidirectionalConnections([
      edge(1, 2, "LINK"),
      edge(2, 1, "OTHER"),
    ]);
    expect(asPairs(drawn)).toEqual([
      [1, 2, false],
      [2, 1, false],
    ]);
  });

  it("drops duplicates of the same directed edge", () => {
    const drawn = collapseBidirectionalConnections([edge(1, 2), edge(1, 2)]);
    expect(drawn).toHaveLength(1);
  });

  it("collapses only the matching pairs in a wider set", () => {
    const drawn = collapseBidirectionalConnections([
      edge(1, 2),
      edge(2, 1),
      edge(2, 3),
      edge(4, 1),
    ]);
    expect(asPairs(drawn)).toEqual([
      [1, 2, true],
      [2, 3, false],
      [4, 1, false],
    ]);
  });
});

describe("connectionRenderKey", () => {
  it("gives both directions of a mutual pair the same key", () => {
    const [forward] = collapseBidirectionalConnections([edge(1, 2), edge(2, 1)]);
    const [backward] = collapseBidirectionalConnections([edge(2, 1), edge(1, 2)]);
    expect(connectionRenderKey(forward)).toBe(connectionRenderKey(backward));
  });

  it("keeps one-way connections apart from their reverse", () => {
    expect(connectionRenderKey(edge(1, 2))).not.toBe(
      connectionRenderKey(edge(2, 1)),
    );
  });
});
