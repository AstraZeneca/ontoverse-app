import { describe, expect, it } from "vitest";
import {
  canSelectBothWays,
  canSelectDirection,
  directionForType,
  initialDirection,
  isBidirectional,
  previewOrder,
  resolveConnectionEnds,
} from "./connectionDirection";
import type { ConnectableOption } from "./useConnectableNodes";

function option(id: number): ConnectableOption {
  return {
    id,
    label: `Node ${id}`,
    context: "",
    isCollection: false,
    group: "Items",
    search: `node ${id}`,
  } as ConnectableOption;
}

const from = option(1);
const to = option(2);

describe("resolveConnectionEnds", () => {
  it("links the picked ends the way round the form shows them", () => {
    expect(resolveConnectionEnds(from, to, "forward", "user-selectable")).toEqual({
      fromId: 1,
      toId: 2,
      bidirectional: false,
    });
  });

  it("swaps the ends when the arrow points back", () => {
    expect(resolveConnectionEnds(from, to, "backward", "user-selectable")).toEqual({
      fromId: 2,
      toId: 1,
      bidirectional: false,
    });
  });

  it("swaps a directed type the same way without making it mutual", () => {
    expect(resolveConnectionEnds(from, to, "backward", "directed")).toEqual({
      fromId: 2,
      toId: 1,
      bidirectional: false,
    });
  });

  it("marks the link mutual when both directions are chosen", () => {
    expect(
      resolveConnectionEnds(from, to, "both", "user-selectable")?.bidirectional,
    ).toBe(true);
  });

  it("links both ways for a type that is always bidirectional", () => {
    expect(
      resolveConnectionEnds(from, to, "forward", "bidirectional")?.bidirectional,
    ).toBe(true);
  });

  it("has nothing to resolve until both ends are picked", () => {
    expect(resolveConnectionEnds(from, null, "forward", "user-selectable")).toBeNull();
    expect(resolveConnectionEnds(null, to, "forward", "user-selectable")).toBeNull();
  });
});

describe("initialDirection", () => {
  it("starts a new connection pointing forward", () => {
    expect(initialDirection("user-selectable")).toBe("forward");
  });

  it("opens an existing mutual connection on both directions", () => {
    expect(initialDirection("user-selectable", true)).toBe("both");
  });

  it("follows the type when it fixes the direction", () => {
    expect(initialDirection("bidirectional")).toBe("both");
    expect(initialDirection("directed", true)).toBe("forward");
  });
});

describe("previewOrder", () => {
  it("reads left to right, following the arrow", () => {
    expect(previewOrder("a", "b", "forward")).toEqual(["a", "b"]);
    expect(previewOrder("a", "b", "both")).toEqual(["a", "b"]);
    expect(previewOrder("a", "b", "backward")).toEqual(["b", "a"]);
  });
});

describe("directionForType", () => {
  it("keeps the current direction when the new type is still user-selectable", () => {
    expect(directionForType("both", "user-selectable")).toBe("both");
    expect(directionForType("backward", "user-selectable")).toBe("backward");
  });

  it("keeps a one-way choice when switching to a directed type", () => {
    expect(directionForType("backward", "directed")).toBe("backward");
    expect(directionForType("forward", "directed")).toBe("forward");
  });

  it("drops both-ways when the new type is directed", () => {
    expect(directionForType("both", "directed")).toBe("forward");
  });

  it("snaps to mutual when the type is always bidirectional", () => {
    expect(directionForType("forward", "bidirectional")).toBe("both");
  });
});

describe("canSelectDirection", () => {
  it("offers a choice for directed and user-selectable types", () => {
    expect(canSelectDirection("directed")).toBe(true);
    expect(canSelectDirection("user-selectable")).toBe(true);
    expect(canSelectDirection("bidirectional")).toBe(false);
  });
});

describe("canSelectBothWays", () => {
  it("is only true when the type lets the user pick mutual", () => {
    expect(canSelectBothWays("user-selectable")).toBe(true);
    expect(canSelectBothWays("directed")).toBe(false);
    expect(canSelectBothWays("bidirectional")).toBe(false);
  });
});

describe("isBidirectional", () => {
  it("is true for a both-ways choice or a type fixed that way", () => {
    expect(isBidirectional("both", "user-selectable")).toBe(true);
    expect(isBidirectional("forward", "bidirectional")).toBe(true);
    expect(isBidirectional("forward", "user-selectable")).toBe(false);
  });

  it("never treats a directed type as mutual", () => {
    expect(isBidirectional("both", "directed")).toBe(false);
    expect(isBidirectional("backward", "directed")).toBe(false);
  });
});
