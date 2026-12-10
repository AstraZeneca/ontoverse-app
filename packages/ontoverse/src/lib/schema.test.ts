import { describe, it, expect } from "vitest";
import {
  isSafeNeo4jIdentifier,
  assertSafeNeo4jIdentifier,
  validateSchemaIdentifiers,
  resolveConnectionType,
  connectionTypeIdFromRelationship,
  listConnectionTypes,
  fallbackConnectionType,
} from "./schema";
import type {
  ConnectionsConfig,
  ConnectionTypeConfig,
  SchemaConfig,
} from "./config";

function connType(
  label: string,
  relationshipType = "REL",
  directionality: ConnectionTypeConfig["directionality"] = "directed",
): ConnectionTypeConfig {
  return { label, relationshipType, directionality };
}

describe("isSafeNeo4jIdentifier", () => {
  it("accepts letter/underscore-led alphanumeric+underscore names", () => {
    for (const ok of [
      "Item",
      "Collection",
      "PaperClone",
      "MEMBER_OF",
      "LINKED_CONNECTED_TO",
      "_private",
      "a1_b2",
    ]) {
      expect(isSafeNeo4jIdentifier(ok)).toBe(true);
    }
  });

  it("rejects empty, leading-digit, and names with unsafe characters", () => {
    for (const bad of [
      "",
      "1Paper",
      "MEMBER OF",
      "MEMBER-OF",
      "rel;DROP",
      "back`tick",
      "a`) MATCH (n) DETACH DELETE n //",
      "emoji😀",
      "quote'd",
    ]) {
      expect(isSafeNeo4jIdentifier(bad)).toBe(false);
    }
  });

  it("rejects non-string values", () => {
    for (const bad of [undefined, null, 42, {}, [], true]) {
      expect(isSafeNeo4jIdentifier(bad)).toBe(false);
    }
  });
});

describe("assertSafeNeo4jIdentifier", () => {
  it("returns the value narrowed to string when safe", () => {
    expect(assertSafeNeo4jIdentifier("MEMBER_OF", "relationship")).toBe("MEMBER_OF");
  });

  it("throws a descriptive error naming the context when unsafe", () => {
    expect(() => assertSafeNeo4jIdentifier("MEMBER OF", "relationship")).toThrow(
      /Unsafe Neo4j relationship/,
    );
    expect(() => assertSafeNeo4jIdentifier("1bad")).toThrow(/Unsafe Neo4j identifier/);
  });
});

describe("validateSchemaIdentifiers", () => {
  const goodSchema: SchemaConfig = {
    itemLabel: "Paper",
    collectionLabel: "Collection",
    cloneLabel: "PaperClone",
    memberOfRelationship: "MEMBER_OF",
    parentOfRelationship: "PARENT_OF",
  };

  it("returns no issues for a valid schema + connections", () => {
    const conns: ConnectionsConfig = {
      defaultType: "link",
      types: { link: connType("Link", "LINKED_CONNECTED_TO") },
    };
    expect(validateSchemaIdentifiers(goodSchema, conns)).toEqual([]);
  });

  it("skips undefined optional relationship names", () => {
    const minimal: SchemaConfig = {
      itemLabel: "Item",
      collectionLabel: "Collection",
      cloneLabel: "Clone",
    };
    expect(validateSchemaIdentifiers(minimal)).toEqual([]);
  });

  it("flags each unsafe label/relationship with its dotted path", () => {
    const badSchema: SchemaConfig = {
      itemLabel: "Pa per",
      collectionLabel: "Collection",
      cloneLabel: "Clone",
      memberOfRelationship: "1MEMBER",
    };
    const conns: ConnectionsConfig = {
      types: { link: connType("Link", "BAD;REL") },
    };
    const issues = validateSchemaIdentifiers(badSchema, conns);
    const contexts = issues.map((i) => i.context).sort();
    expect(contexts).toEqual([
      "connections.types.link.relationshipType",
      "schema.itemLabel",
      "schema.memberOfRelationship",
    ]);
  });

  it("handles an undefined schema", () => {
    expect(validateSchemaIdentifiers(undefined)).toEqual([]);
  });
});

describe("resolveConnectionType", () => {
  const twoTypes: ConnectionsConfig = {
    types: {
      link: connType("Link", "LINKED_CONNECTED_TO"),
      coauthored: connType("Co-authored", "CO_AUTHORED", "bidirectional"),
    },
  };

  it("returns undefined when no types are configured", () => {
    expect(resolveConnectionType(undefined)).toBeUndefined();
    expect(resolveConnectionType({ types: {} })).toBeUndefined();
  });

  it("resolves an explicit id when it exists", () => {
    const r = resolveConnectionType(twoTypes, "coauthored");
    expect(r?.id).toBe("coauthored");
    expect(r?.type.relationshipType).toBe("CO_AUTHORED");
  });

  it("falls back to the default type when the explicit id is unknown", () => {
    const withDefault: ConnectionsConfig = { ...twoTypes, defaultType: "link" };
    const r = resolveConnectionType(withDefault, "nope");
    expect(r?.id).toBe("link");
  });

  it("uses the configured default when no id is given", () => {
    const withDefault: ConnectionsConfig = { ...twoTypes, defaultType: "coauthored" };
    expect(resolveConnectionType(withDefault)?.id).toBe("coauthored");
  });

  it("returns the sole type when exactly one is configured and no id/default", () => {
    const single: ConnectionsConfig = { types: { only: connType("Only", "ONLY") } };
    expect(resolveConnectionType(single)?.id).toBe("only");
  });

  it("returns undefined when multiple types exist with no id and no default", () => {
    expect(resolveConnectionType(twoTypes)).toBeUndefined();
  });
});

describe("connection type lookup", () => {
  const connections: ConnectionsConfig = {
    defaultType: "link",
    types: {
      link: { ...connType("Link", "LINK"), canCreate: true },
      introduced: {
        ...connType("Introduced by", "INTRODUCED_BY"),
        canCreate: false,
      },
    },
  };

  it("maps a Neo4j relationship name back to its config id", () => {
    expect(connectionTypeIdFromRelationship(connections, "INTRODUCED_BY")).toBe(
      "introduced",
    );
    expect(connectionTypeIdFromRelationship(connections, "UNKNOWN")).toBeUndefined();
  });

  it("maps an unknown relationship onto the fallback type when one is set", () => {
    const withFallback: ConnectionsConfig = {
      ...connections,
      types: {
        ...connections.types,
        unspecified: {
          ...connType("Unspecified", "UNSPECIFIED"),
          fallback: true,
        },
      },
    };
    expect(fallbackConnectionType(withFallback)?.id).toBe("unspecified");
    expect(connectionTypeIdFromRelationship(withFallback, "UNKNOWN")).toBe(
      "unspecified",
    );
    expect(connectionTypeIdFromRelationship(withFallback, "LINK")).toBe(
      "link",
    );
  });

  it("lists all or only creatable types", () => {
    expect(listConnectionTypes(connections).map((entry) => entry.id)).toEqual([
      "link",
      "introduced",
    ]);
    expect(
      listConnectionTypes(connections, { creatableOnly: true }).map(
        (entry) => entry.id,
      ),
    ).toEqual(["link"]);
  });
});
