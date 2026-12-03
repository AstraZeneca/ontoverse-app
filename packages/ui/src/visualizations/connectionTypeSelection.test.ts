import { describe, expect, it } from "vitest";
import {
  connectionTypeLock,
  firstTypeWithConnections,
  shownTypeIds,
  storedTypeIds,
  toggleTypeId,
} from "./connectionTypeSelection";

const AVAILABLE = ["LINK", "COLLABORATES_WITH", "REFERS_TO"];
const COUNTS = { LINK: 4, COLLABORATES_WITH: 2, REFERS_TO: 0 };

describe("shownTypeIds", () => {
  it("ticks every box when nothing is stored", () => {
    expect(shownTypeIds([], AVAILABLE)).toEqual(AVAILABLE);
  });

  it("ticks only the stored types, in config order", () => {
    expect(shownTypeIds(["REFERS_TO", "LINK"], AVAILABLE)).toEqual([
      "LINK",
      "REFERS_TO",
    ]);
  });

  it("falls back to every type when the stored ids are all unknown", () => {
    expect(shownTypeIds(["GONE"], AVAILABLE)).toEqual(AVAILABLE);
  });

  it("drops ids the config no longer has", () => {
    expect(shownTypeIds(["LINK", "GONE"], AVAILABLE)).toEqual(["LINK"]);
  });
});

describe("storedTypeIds", () => {
  it("stores nothing when everything is on, so later types stay included", () => {
    expect(storedTypeIds(AVAILABLE, AVAILABLE)).toEqual([]);
  });

  it("stores a partial selection as it is", () => {
    expect(storedTypeIds(["LINK"], AVAILABLE)).toEqual(["LINK"]);
  });
});

describe("toggleTypeId", () => {
  it("adds a type that is off", () => {
    expect(toggleTypeId(["LINK"], "COLLABORATES_WITH")).toEqual([
      "LINK",
      "COLLABORATES_WITH",
    ]);
  });

  it("removes a type that is on", () => {
    expect(toggleTypeId(["LINK", "COLLABORATES_WITH"], "LINK")).toEqual([
      "COLLABORATES_WITH",
    ]);
  });
});

describe("connectionTypeLock", () => {
  it("locks a type with no connections behind it", () => {
    expect(connectionTypeLock("REFERS_TO", AVAILABLE, COUNTS)).toBe(
      "empty",
    );
  });

  it("locks the last type left on", () => {
    expect(connectionTypeLock("LINK", ["LINK"], COUNTS)).toBe("only-one-left");
  });

  it("leaves a type with connections free while others are on", () => {
    expect(connectionTypeLock("LINK", AVAILABLE, COUNTS)).toBeNull();
    expect(
      connectionTypeLock("LINK", ["LINK", "REFERS_TO"], COUNTS),
    ).toBeNull();
  });

  it("treats a type missing from the counts as empty", () => {
    expect(connectionTypeLock("UNKNOWN", AVAILABLE, COUNTS)).toBe("empty");
  });
});

describe("firstTypeWithConnections", () => {
  it("keeps the preferred type when it has connections", () => {
    expect(firstTypeWithConnections("LINK", AVAILABLE, COUNTS)).toBe("LINK");
  });

  it("skips an empty preferred type for one with connections", () => {
    expect(firstTypeWithConnections("REFERS_TO", AVAILABLE, COUNTS)).toBe(
      "LINK",
    );
  });

  it("falls back to the preferred type when nothing has connections", () => {
    expect(firstTypeWithConnections("LINK", AVAILABLE, {})).toBe("LINK");
  });
});
