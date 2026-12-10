import { describe, expect, it } from "vitest";
import { EdgeKind, type ConnectionEventDetail } from "@ontoverse/core";
import { applyConnectionEvent, type PendingConnectionEdge } from "./pendingConnections";

function pairs(edges: PendingConnectionEdge[]): [number, number][] {
  return edges.map((edge) => [edge.source, edge.target]);
}

const created: ConnectionEventDetail = {
  action: "created",
  connectionType: "LINK",
  sourceId: 1,
  targetId: 2,
};

describe("applyConnectionEvent", () => {
  it("records a one-way connection as a single custom edge", () => {
    const edges = applyConnectionEvent([], created);
    expect(pairs(edges)).toEqual([[1, 2]]);
    expect(edges[0].type).toBe(EdgeKind.CUSTOM_CONNECTION);
    expect(edges[0].connectionType).toBe("LINK");
  });

  it("records a mutual connection in both directions", () => {
    expect(pairs(applyConnectionEvent([], { ...created, bidirectional: true }))).toEqual([
      [1, 2],
      [2, 1],
    ]);
  });

  it("does not stack a repeated create on top of itself", () => {
    const once = applyConnectionEvent([], created);
    expect(pairs(applyConnectionEvent(once, created))).toEqual([[1, 2]]);
  });

  it("keeps both one-way connections when the reverse is added later", () => {
    const forward = applyConnectionEvent([], created);
    const both = applyConnectionEvent(forward, {
      ...created,
      sourceId: 2,
      targetId: 1,
    });
    expect(pairs(both)).toEqual([
      [1, 2],
      [2, 1],
    ]);
  });

  it("forgets a connection that was deleted again", () => {
    const edges = applyConnectionEvent([], { ...created, bidirectional: true });
    expect(
      applyConnectionEvent(edges, { ...created, action: "deleted" }),
    ).toEqual([]);
  });

  it("moves a connection to its new endpoints on update", () => {
    const edges = applyConnectionEvent([], created);
    const moved = applyConnectionEvent(edges, {
      action: "updated",
      connectionType: "LINK",
      sourceId: 1,
      targetId: 3,
      oldSourceId: 1,
      oldTargetId: 2,
    });
    expect(pairs(moved)).toEqual([[1, 3]]);
  });

  it("drops the old type when an update changes connection type", () => {
    const edges = applyConnectionEvent([], created);
    const changed = applyConnectionEvent(edges, {
      action: "updated",
      connectionType: "INTRODUCED_BY",
      oldConnectionType: "LINK",
      sourceId: 1,
      targetId: 2,
      oldSourceId: 1,
      oldTargetId: 2,
    });
    expect(pairs(changed)).toEqual([[1, 2]]);
    expect(changed[0]?.connectionType).toBe("INTRODUCED_BY");
  });

  it("leaves other connection types alone", () => {
    const edges = applyConnectionEvent([], created);
    const other = applyConnectionEvent(edges, {
      ...created,
      action: "deleted",
      connectionType: "OTHER",
    });
    expect(pairs(other)).toEqual([[1, 2]]);
  });
});
