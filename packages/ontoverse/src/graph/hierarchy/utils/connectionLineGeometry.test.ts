import { beforeEach, describe, expect, it } from "vitest";
import { GRAPH_CONFIG } from "@/components/graphs/GraphConfig";
import {
  EdgeKind,
  NodeKind,
  type BranchNodeByD3,
  type Edge,
} from "@/model/GraphDataModel";
import { useZoomStore } from "@/model/store/zoomStore";
import { connectionLineEndpoints } from "./connectionLineGeometry";

/** Minimal pack-node stand-in: only x/y/r/typeNumber are read. */
function node(
  x: number,
  y: number,
  r: number,
  typeNumber: NodeKind,
): BranchNodeByD3 {
  return {
    x,
    y,
    r,
    data: { id: x, typeNumber },
    selected: false,
  } as unknown as BranchNodeByD3;
}

function edge(source: BranchNodeByD3, target: BranchNodeByD3): Edge {
  return { source, target, type: EdgeKind.CUSTOM_CONNECTION } as unknown as Edge;
}

describe("connectionLineEndpoints", () => {
  beforeEach(() => {
    GRAPH_CONFIG.showTopicCircles = true;
    useZoomStore.setState({ zoomLevel: 1 });
  });

  it("meets a collection on its circle edge instead of its centre", () => {
    const collection = node(0, 0, 100, NodeKind.Collection);
    const item = node(1000, 0, 40, NodeKind.Item);

    const ends = connectionLineEndpoints(edge(collection, item));

    expect(ends.x1).toBe(100);
    expect(ends.y1).toBe(0);
    // The leaf's drawn radius is a quarter of its pack radius.
    expect(ends.x2).toBe(990);
  });

  it("trims both ends when a connection joins two collections", () => {
    const from = node(0, 0, 100, NodeKind.Collection);
    const to = node(0, 500, 200, NodeKind.Collection);

    const ends = connectionLineEndpoints(edge(from, to));

    expect(ends).toEqual({ x1: 0, y1: 100, x2: 0, y2: 300 });
  });

  it("keeps centres when the circle is not drawn", () => {
    GRAPH_CONFIG.showTopicCircles = false;
    const collection = node(0, 0, 100, NodeKind.Collection);
    const item = node(1000, 0, 40, NodeKind.Item);

    expect(connectionLineEndpoints(edge(collection, item)).x1).toBe(0);
  });

  it("keeps centres for a node nested inside the collection it connects to", () => {
    const collection = node(0, 0, 400, NodeKind.Collection);
    const inside = node(50, 0, 40, NodeKind.Item);

    expect(connectionLineEndpoints(edge(collection, inside))).toEqual({
      x1: 0,
      y1: 0,
      x2: 50,
      y2: 0,
    });
  });

  it("grows the leaf inset as the graph zooms out, keeping it constant on screen", () => {
    const from = node(0, 0, 40, NodeKind.Item);
    const to = node(1000, 0, 40, NodeKind.Item);

    useZoomStore.setState({ zoomLevel: 0.5 });
    const zoomedOut = connectionLineEndpoints(edge(from, to));

    expect(zoomedOut.x1).toBe(20);
    expect(zoomedOut.x2).toBe(980);
  });
});
