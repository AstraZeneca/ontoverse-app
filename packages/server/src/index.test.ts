import { describe, it, expect } from "vitest";
import {
  assertSafeNeo4jIdentifier,
  isSafeNeo4jIdentifier,
  resolveConnectionType,
} from "./index";

describe("@ontoverse/server re-exports core primitives", () => {
  it("exposes schema-identifier validation", () => {
    expect(isSafeNeo4jIdentifier("MEMBER_OF")).toBe(true);
    expect(isSafeNeo4jIdentifier("bad;rel")).toBe(false);
    expect(assertSafeNeo4jIdentifier("PARENT_OF", "relationship")).toBe("PARENT_OF");
  });

  it("exposes connection-type resolution", () => {
    const resolved = resolveConnectionType({
      types: { link: { label: "Link", relationshipType: "LINK", directionality: "directed" } },
    });
    expect(resolved?.id).toBe("link");
  });
});
