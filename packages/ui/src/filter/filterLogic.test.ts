import { describe, expect, it } from "vitest";
import { NodeKind, type BranchNodeByD3 } from "@ontoverse/core";
import {
  byNumberField,
  byStringField,
  collectConnectedItemIds,
  collectItemIdsUnderCollection,
  defaultMatchesQuery,
  filterByCollection,
  filterByConnectionVisibility,
  getNodeField,
  matchesQueryByFields,
  sortItems,
} from "./filterLogic";

type AnyNode = BranchNodeByD3<unknown, unknown>;

function node(
  id: number,
  data: Record<string, unknown>,
  children: AnyNode[] = [],
): AnyNode {
  return {
    data: { id, typeNumber: NodeKind.Item, props: {}, ...data },
    children,
  } as unknown as AnyNode;
}

describe("getNodeField", () => {
  it("prefers data over props", () => {
    const n = node(1, { title: "T", props: { title: "P", extra: "x" } });
    expect(getNodeField(n, "title")).toBe("T");
    expect(getNodeField(n, "extra")).toBe("x");
  });
});

describe("comparators + sortItems", () => {
  const a = node(1, { title: "Alpha", year: 2020 });
  const b = node(2, { title: "Beta", year: 2010 });

  it("sorts ascending/descending by string field", () => {
    expect(sortItems([b, a], byStringField("title"), "asc").map((n) => n.data.id)).toEqual([1, 2]);
    expect(sortItems([a, b], byStringField("title"), "desc").map((n) => n.data.id)).toEqual([2, 1]);
  });

  it("sorts by numeric field", () => {
    expect(sortItems([a, b], byNumberField("year"), "asc").map((n) => n.data.id)).toEqual([2, 1]);
  });
});

describe("defaultMatchesQuery", () => {
  const n = node(1, {
    title: "Graph theory",
    label: "GT",
    props: { authors: ["Ada", "Alan"], year: 1999, doi: "10.1/xyz" },
  });

  it("matches empty query", () => {
    expect(defaultMatchesQuery(n, "  ")).toBe(true);
  });

  it("matches across title, label, and props (arrays/numbers)", () => {
    expect(defaultMatchesQuery(n, "graph")).toBe(true);
    expect(defaultMatchesQuery(n, "gt")).toBe(true);
    expect(defaultMatchesQuery(n, "alan")).toBe(true);
    expect(defaultMatchesQuery(n, "1999")).toBe(true);
    expect(defaultMatchesQuery(n, "10.1/xyz")).toBe(true);
  });

  it("returns false when nothing matches", () => {
    expect(defaultMatchesQuery(n, "zzz")).toBe(false);
  });
});

describe("matchesQueryByFields", () => {
  const n = node(1, {
    title: "Graph theory",
    props: { authors: ["Ada", "Alan"], abstract: "Hidden phrase", year: 1999 },
  });

  it("searches only configured fields, including arrays and numbers", () => {
    expect(matchesQueryByFields(n, "alan", ["authors", "year"])).toBe(true);
    expect(matchesQueryByFields(n, "1999", ["authors", "year"])).toBe(true);
    expect(matchesQueryByFields(n, "hidden", ["authors", "year"])).toBe(false);
    expect(matchesQueryByFields(n, "graph", ["authors", "year"])).toBe(false);
  });

  it("preserves collection scoping before field-scoped text search", () => {
    const inside = node(2, { title: "Inside", props: { authors: ["Ada"] } });
    const outside = node(3, { title: "Outside", props: { authors: ["Ada"] } });
    const collection = node(
      10,
      { typeNumber: NodeKind.Collection, title: "Selected collection" },
      [inside],
    );

    const scoped = filterByCollection([inside, outside], collection);
    expect(
      scoped.filter((item) => matchesQueryByFields(item, "ada", ["authors"])),
    ).toEqual([inside]);
    // Collection data remains independent of item search configuration.
    expect(collection.data.title).toBe("Selected collection");
  });
});

describe("collection scoping", () => {
  // item 10 (via props.itemID), plain item 11, nested collection with item 12
  const item10 = node(1, { props: { itemID: 10 } });
  const item11 = node(11, {});
  const item12 = node(12, {});
  const nested = node(3, { typeNumber: NodeKind.Collection }, [item12]);
  const collection = node(2, { typeNumber: NodeKind.Collection }, [item10, item11, nested]);

  it("collects canonical item ids under a collection (skips collection nodes)", () => {
    expect(collectItemIdsUnderCollection(collection)).toEqual(new Set([10, 11, 12]));
  });

  it("filters a flat item list by collection membership", () => {
    const outsider = node(99, {});
    const filtered = filterByCollection([item10, outsider], collection);
    expect(filtered.map((n) => n.data.id)).toEqual([1]);
  });

  it("is a no-op without a collection", () => {
    const items = [item10, item11];
    expect(filterByCollection(items, null)).toBe(items);
  });
});

describe("connection visibility", () => {
  const clone = node(5, { props: { itemID: 42 } });
  const other = node(7, {});

  it("maps connected node ids to canonical item ids", () => {
    expect(collectConnectedItemIds([clone, other], new Set([5]))).toEqual(new Set([42]));
  });

  it("passes everything through when showAll is on", () => {
    const items = [clone, other];
    expect(filterByConnectionVisibility(items, true, new Set())).toBe(items);
  });

  it("keeps only connected items when showAll is off", () => {
    const filtered = filterByConnectionVisibility([clone, other], false, new Set([42]));
    expect(filtered.map((n) => n.data.id)).toEqual([5]);
  });
});
