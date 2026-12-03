import { describe, expect, it } from "vitest";
import { NodeKind, type BranchNodeByD3 } from "@/model/GraphDataModel";
import { collectVisibleCollectionIds } from "./connectionVisibility";

/** Minimal pack-node stand-in: only id/typeNumber/children/depth are read. */
function collection(
  id: number,
  children: BranchNodeByD3[] = [],
  depth = 0,
): BranchNodeByD3 {
  return {
    data: { id, typeNumber: NodeKind.Collection },
    children,
    depth,
  } as unknown as BranchNodeByD3;
}

function item(id: number): BranchNodeByD3 {
  return {
    data: { id, typeNumber: NodeKind.Item },
    depth: 2,
  } as unknown as BranchNodeByD3;
}

describe("collectVisibleCollectionIds", () => {
  it("keeps collections that contain a connected item", () => {
    const root = collection(1, [collection(2, [item(10), item(11)], 1)]);
    const visible = collectVisibleCollectionIds([root], new Set([10]));
    expect([...visible].sort()).toEqual([1, 2]);
  });

  it("hides collections with nothing connected below them", () => {
    const root = collection(1, [collection(2, [item(10)], 1)]);
    expect(collectVisibleCollectionIds([root], new Set([999])).size).toBe(0);
  });

  it("keeps a collection that is itself a connection endpoint", () => {
    const root = collection(1, [collection(2, [item(10)], 1)]);
    const visible = collectVisibleCollectionIds([root], new Set([2]));
    // The endpoint collection and its ancestor stay visible; the unconnected
    // item below it does not make any difference.
    expect([...visible].sort()).toEqual([1, 2]);
  });

  it("does not make sibling collections visible", () => {
    const root = collection(1, [
      collection(2, [item(10)], 1),
      collection(3, [item(11)], 1),
    ]);
    const visible = collectVisibleCollectionIds([root], new Set([3]));
    expect([...visible].sort()).toEqual([1, 3]);
  });
});
