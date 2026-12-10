import { describe, expect, it } from "vitest";
import type { ConnectionsConfig, SchemaConfig } from "@ontoverse/core/config";
import {
  buildDeleteConnectionQuery,
  buildDeleteFallbackConnectionQuery,
  buildMergeConnectionQuery,
  protectedRelationshipTypes,
} from "./cypher";

const schema: SchemaConfig = {
  itemLabel: "Paper",
  collectionLabel: "Collection",
  cloneLabel: "PaperClone",
  memberOfRelationship: "MEMBER_OF",
  parentOfRelationship: "PARENT_OF",
  cloneLinkRelationship: "MATCHING_PAPER",
  similarityCrossRelationship: "SIMILAR_TO_BETWEEN_TOPIC",
  similarityWithinRelationship: "SIMILAR_TO_WITHIN_TOPIC",
};

describe("buildMergeConnectionQuery", () => {
  it("accepts only item/clone endpoints by default", () => {
    const query = buildMergeConnectionQuery(schema, "LINKED_CONNECTED_TO");
    expect(query).toContain("source:Paper OR source:PaperClone");
    expect(query).toContain("target:Paper OR target:PaperClone");
    expect(query).not.toContain("Collection");
  });

  it("accepts collection endpoints when allowed", () => {
    const query = buildMergeConnectionQuery(schema, "LINKED_CONNECTED_TO", {
      allowCollectionEndpoints: true,
    });
    expect(query).toContain("source:Paper OR source:PaperClone OR source:Collection");
    expect(query).toContain("target:Paper OR target:PaperClone OR target:Collection");
  });

  it("validates the collection label before interpolating it", () => {
    expect(() =>
      buildMergeConnectionQuery(
        { ...schema, collectionLabel: "Collection) MATCH (x" },
        "LINKED_CONNECTED_TO",
        { allowCollectionEndpoints: true },
      ),
    ).toThrow(/Unsafe Neo4j collection label/);
  });
});

describe("buildDeleteConnectionQuery", () => {
  it("matches the named relationship type", () => {
    const query = buildDeleteConnectionQuery(schema, "REFERS_TO");
    expect(query).toContain("[r:REFERS_TO]");
    expect(query).not.toContain("protectedTypes");
  });
});

describe("protectedRelationshipTypes", () => {
  const connections: ConnectionsConfig = {
    types: {
      refers: { label: "Refers", relationshipType: "REFERS_TO", directionality: "directed" },
      unspecified: {
        label: "Unspecified",
        relationshipType: "UNSPECIFIED",
        directionality: "directed",
        fallback: true,
      },
    },
  };

  it("includes structural schema edges and named connection types, not the fallback", () => {
    expect(protectedRelationshipTypes(schema, connections).sort()).toEqual(
      [
        "MATCHING_PAPER",
        "MEMBER_OF",
        "PARENT_OF",
        "REFERS_TO",
        "SIMILAR_TO_BETWEEN_TOPIC",
        "SIMILAR_TO_WITHIN_TOPIC",
      ].sort(),
    );
  });
});

describe("buildDeleteFallbackConnectionQuery", () => {
  it("deletes any relationship that is not in $protectedTypes", () => {
    const query = buildDeleteFallbackConnectionQuery(schema);
    expect(query).toContain("NOT type(r) IN $protectedTypes");
    expect(query).not.toContain("[r:");
  });
});

describe("buildMergeConnectionQuery", () => {
  it("accepts only item/clone endpoints by default", () => {
    const query = buildMergeConnectionQuery(schema, "LINKED_CONNECTED_TO");
    expect(query).toContain("source:Paper OR source:PaperClone");
    expect(query).toContain("target:Paper OR target:PaperClone");
    expect(query).not.toContain("Collection");
  });

  it("accepts collection endpoints when allowed", () => {
    const query = buildMergeConnectionQuery(schema, "LINKED_CONNECTED_TO", {
      allowCollectionEndpoints: true,
    });
    expect(query).toContain("source:Paper OR source:PaperClone OR source:Collection");
    expect(query).toContain("target:Paper OR target:PaperClone OR target:Collection");
  });

  it("validates the collection label before interpolating it", () => {
    expect(() =>
      buildMergeConnectionQuery(
        { ...schema, collectionLabel: "Collection) MATCH (x" },
        "LINKED_CONNECTED_TO",
        { allowCollectionEndpoints: true },
      ),
    ).toThrow(/Unsafe Neo4j collection label/);
  });
});
