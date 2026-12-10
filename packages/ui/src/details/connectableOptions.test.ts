import { describe, expect, it } from "vitest";
import { NodeKind, type BranchNodeByD3 } from "@ontoverse/core";
import {
  buildConnectableOptions,
  connectableFilterOptions,
  type ConnectableOption,
} from "./useConnectableNodes";

type AnyNode = BranchNodeByD3<unknown, unknown>;

/** Minimal stand-in for the d3 pack nodes the rich data store holds. */
function node(
  id: number,
  title: string,
  typeNumber: NodeKind,
  parent?: AnyNode,
): AnyNode {
  const depth = parent ? parent.depth + 1 : 0;
  return {
    depth,
    parent,
    data: { id, title, label: "", typeNumber },
  } as unknown as AnyNode;
}

const groups = { itemGroup: "People", collectionGroup: "Collections" };

function fixture() {
  const root = node(1, "Network", NodeKind.Collection);
  const north = node(2, "North", NodeKind.Collection, root);
  const south = node(3, "South", NodeKind.Collection, root);
  const booksNorth = node(4, "Books", NodeKind.Collection, north);
  const booksSouth = node(5, "Books", NodeKind.Collection, south);
  const person = node(6, "Bea Beispiel", NodeKind.Item, booksSouth);
  return {
    collectionNodes: [root, north, south, booksNorth, booksSouth],
    itemNodes: [person],
  };
}

describe("buildConnectableOptions", () => {
  it("keeps each group contiguous so MUI renders one heading per group", () => {
    const options = buildConnectableOptions({
      ...fixture(),
      collectionsConnectable: true,
      ...groups,
    });

    const groupRuns = options
      .map((o) => o.group)
      .filter((group, index, all) => group !== all[index - 1]);
    expect(groupRuns).toEqual(["People", "Collections"]);
  });

  it("distinguishes same-named collections by their ancestor path", () => {
    const options = buildConnectableOptions({
      ...fixture(),
      collectionsConnectable: true,
      ...groups,
    });

    const namesakes = options.filter((o) => o.label === "Books");
    expect(namesakes.map((o) => o.context)).toEqual(["North", "South"]);
    // The path is searchable, so typing a hospital finds its departments.
    expect(namesakes[0].search).toContain("north");
  });

  it("omits the tree root, which is a layout container, not a real collection", () => {
    const options = buildConnectableOptions({
      ...fixture(),
      collectionsConnectable: true,
      ...groups,
    });

    expect(options.some((o) => o.label === "Network")).toBe(false);
    expect(options.filter((o) => o.isCollection)).toHaveLength(4);
  });

  it("offers items only when collections are not connectable", () => {
    const options = buildConnectableOptions({
      ...fixture(),
      collectionsConnectable: false,
      ...groups,
    });

    expect(options.map((o) => o.id)).toEqual([6]);
    expect(options[0].context).toBe("South / Books");
  });
});

describe("connectableFilterOptions", () => {
  const options = buildConnectableOptions({
    ...fixture(),
    collectionsConnectable: true,
    ...groups,
  });
  const filter = (inputValue: string) =>
    connectableFilterOptions(options, {
      inputValue,
      getOptionLabel: (option: ConnectableOption) => option.label,
    });

  it("finds everything under a searched parent, not just the parent itself", () => {
    expect(filter("south").map((o) => o.label)).toEqual([
      "Bea Beispiel",
      "Books",
      "South",
    ]);
  });

  it("still matches on the name itself", () => {
    expect(filter("beispiel").map((o) => o.label)).toEqual(["Bea Beispiel"]);
  });
});
