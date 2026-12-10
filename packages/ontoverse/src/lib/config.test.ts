import { describe, it, expect } from "vitest";
import {
  createOntoverseConfig,
  DEFAULT_APP_CONFIG,
  type Config,
  type ConnectionTypeConfig,
} from "./config";
import { ONTOVERSE_CONFIG_MEDIUM } from "./presets";

/** Minimal valid base config for exercising the merge in isolation. */
function baseConfig(): Config {
  return structuredClone(ONTOVERSE_CONFIG_MEDIUM);
}

describe("createOntoverseConfig deep-merge", () => {
  it("returns a preset unchanged (plus domain-neutral defaults) when no overrides", () => {
    const cfg = createOntoverseConfig(baseConfig());
    expect(cfg.brand.primary).toBe(ONTOVERSE_CONFIG_MEDIUM.brand.primary);
    expect(cfg.graph.defaultZoom).toBe(ONTOVERSE_CONFIG_MEDIUM.graph.defaultZoom);
    // Defaults are layered in.
    expect(cfg.schema).toEqual(DEFAULT_APP_CONFIG.schema);
    expect(cfg.api).toEqual(DEFAULT_APP_CONFIG.api);
    expect(cfg.features).toEqual(DEFAULT_APP_CONFIG.features);
    expect(cfg.permissions).toEqual(DEFAULT_APP_CONFIG.permissions);
    expect(cfg.connections).toEqual(DEFAULT_APP_CONFIG.connections);
  });

  it("does not mutate the base preset or the defaults", () => {
    const base = baseConfig();
    const snapshot = structuredClone(base);
    const defaultsSnapshot = structuredClone(DEFAULT_APP_CONFIG);
    createOntoverseConfig(base, {
      brand: { primary: "X" },
      connections: { types: { a: connType("A") } },
    });
    expect(base).toEqual(snapshot);
    expect(DEFAULT_APP_CONFIG).toEqual(defaultsSnapshot);
  });

  it("deep-merges brand without dropping siblings", () => {
    const cfg = createOntoverseConfig(baseConfig(), {
      brand: { primary: "STUDYverse" },
    });
    expect(cfg.brand.primary).toBe("STUDYverse");
    expect(cfg.brand.suffixPrefix).toBe(ONTOVERSE_CONFIG_MEDIUM.brand.suffixPrefix);
  });

  it("deep-merges nested graph/zoom tuning", () => {
    const cfg = createOntoverseConfig(baseConfig(), {
      graph: {
        defaultZoom: 3,
        clickableCollections: true,
        itemLabelStroke: "#fff",
        itemLabelStrokeWidth: 3,
      },
      zoom: { ZOOM_CONFIG: { showItemNodeLabelAtZoomLevel: { min: 0.6, max: 40 } } },
    });
    expect(cfg.graph.defaultZoom).toBe(3);
    expect(cfg.graph.clickableCollections).toBe(true);
    expect(cfg.graph.itemLabelStroke).toBe("#fff");
    expect(cfg.graph.itemLabelStrokeWidth).toBe(3);
    expect(cfg.graph.nodeStrokeWidth).toBe(ONTOVERSE_CONFIG_MEDIUM.graph.nodeStrokeWidth);
    expect(cfg.zoom.ZOOM_CONFIG.showItemNodeLabelAtZoomLevel).toEqual({ min: 0.6, max: 40 });
    // Sibling zoom fields preserved.
    expect(cfg.zoom.MAX_ZOOM).toBe(ONTOVERSE_CONFIG_MEDIUM.zoom.MAX_ZOOM);
  });

  it("replaces arrays wholesale (does not concatenate)", () => {
    const cfg = createOntoverseConfig(baseConfig(), {
      zoom: { ZOOM_CONFIG: { collectionZoom: [null] } },
    });
    expect(cfg.zoom.ZOOM_CONFIG.collectionZoom).toEqual([null]);
  });

  it("overrides schema, api, labels, features, and permissions sections", () => {
    const cfg = createOntoverseConfig(baseConfig(), {
      schema: { itemLabel: "Person" },
      api: { items: "/api/graph/items" },
      labels: { connect: "Link", labelVisibilityItems: "People only" },
      features: { chat: true },
      permissions: { canDelete: false },
    });
    // Overridden fields applied.
    expect(cfg.schema?.itemLabel).toBe("Person");
    expect(cfg.api?.items).toBe("/api/graph/items");
    expect(cfg.labels?.connect).toBe("Link");
    expect(cfg.labels?.labelVisibilityItems).toBe("People only");
    expect(cfg.features?.chat).toBe(true);
    expect(cfg.permissions?.canDelete).toBe(false);
    // Sibling defaults preserved.
    expect(cfg.schema?.collectionLabel).toBe(DEFAULT_APP_CONFIG.schema.collectionLabel);
    expect(cfg.api?.node).toBe(DEFAULT_APP_CONFIG.api.node);
    expect(cfg.features?.connect).toBe(DEFAULT_APP_CONFIG.features.connect);
    expect(cfg.features?.labelVisibility).toBe(true);
    expect(cfg.permissions?.canEdit).toBe(DEFAULT_APP_CONFIG.permissions.canEdit);
  });

  it("supports two or more connection types coexisting", () => {
    const cfg = createOntoverseConfig(baseConfig(), {
      connections: {
        defaultType: "link",
        types: {
          link: connType("Link", "LINKED_TO", "directed"),
          coauthored: connType("Co-authored", "CO_AUTHORED", "bidirectional"),
        },
      },
    });
    expect(Object.keys(cfg.connections?.types ?? {}).sort()).toEqual([
      "coauthored",
      "link",
    ]);
    expect(cfg.connections?.defaultType).toBe("link");
    expect(cfg.connections?.types.link.relationshipType).toBe("LINKED_TO");
    expect(cfg.connections?.types.coauthored.directionality).toBe("bidirectional");
  });

  it("normalizes custom edge shorthand into creatable/deletable types", () => {
    const cfg = createOntoverseConfig(baseConfig(), {
      connections: {
        customEdges: ["LINK", "INTRODUCED_BY"],
        types: {
          LINK: {
            label: "LINK connection",
            selectedColor: "#123456",
          },
        },
      },
      filterBy: ["authors", "title"],
    });

    expect(cfg.connections?.defaultType).toBe("LINK");
    expect(cfg.connections?.types.LINK.label).toBe("LINK connection");
    expect(cfg.connections?.types.LINK.selectedColor).toBe("#123456");
    expect(cfg.connections?.types.LINK.relationshipType).toBe("LINK");
    expect(cfg.connections?.types.LINK.canCreate).toBe(true);
    expect(cfg.connections?.types.INTRODUCED_BY).toMatchObject({
      relationshipType: "INTRODUCED_BY",
      label: "Introduced By",
      canCreate: true,
      canDelete: true,
    });
    expect(cfg.filterBy).toEqual(["authors", "title"]);
  });

  it("rejects duplicate custom edge identifiers", () => {
    expect(() =>
      createOntoverseConfig(baseConfig(), {
        connections: {
          customEdges: ["LINK", "LINK"],
        },
      }),
    ).toThrow(/Duplicate custom edge identifier/);
  });

  it("merges a single connection type's fields without removing other types", () => {
    const withTwo = createOntoverseConfig(baseConfig(), {
      connections: {
        types: {
          link: connType("Link", "LINKED_TO", "directed"),
          coauthored: connType("Co-authored", "CO_AUTHORED", "bidirectional"),
        },
      },
    });
    const updated = createOntoverseConfig(withTwo, {
      connections: { types: { link: { ...connType("Link links"), edgeWidthPx: 6 } } },
    });
    expect(updated.connections?.types.link.label).toBe("Link links");
    expect(updated.connections?.types.link.edgeWidthPx).toBe(6);
    // Other type untouched.
    expect(updated.connections?.types.coauthored.label).toBe("Co-authored");
  });

  it("derives directionality from allowBidirectional when it is not spelled out", () => {
    const cfg = createOntoverseConfig(baseConfig(), {
      connections: {
        customEdges: ["REFERS_TO", "COLLABORATES_WITH", "PLAIN"],
        types: {
          REFERS_TO: { allowBidirectional: false },
          COLLABORATES_WITH: { allowBidirectional: true },
        },
      },
    });
    expect(cfg.connections?.types.REFERS_TO.directionality).toBe("directed");
    expect(cfg.connections?.types.COLLABORATES_WITH.directionality).toBe("bidirectional");
    // Says neither: keeps the historical "user picks per connection" default.
    expect(cfg.connections?.types.PLAIN.directionality).toBe("user-selectable");
  });

  it("keeps a one-way type one-way even if directionality says otherwise", () => {
    const cfg = createOntoverseConfig(baseConfig(), {
      connections: {
        types: {
          referral: {
            ...connType("Referral", "REFERS_TO", "bidirectional"),
            allowBidirectional: false,
          },
        },
      },
    });
    expect(cfg.connections?.types.referral.directionality).toBe("directed");
  });

  it("leaves an explicit directionality alone and stays stable when re-resolved", () => {
    const once = createOntoverseConfig(baseConfig(), {
      connections: {
        types: { link: connType("Link", "LINKED_TO", "user-selectable") },
      },
    });
    const twice = createOntoverseConfig(once);
    expect(twice.connections?.types.link.directionality).toBe("user-selectable");
  });

  it("supports per-graph overrides keyed by graphId", () => {
    const cfg = createOntoverseConfig(baseConfig(), {
      graphs: {
        secondary: { graph: { defaultZoom: 5 }, zoom: { MIN_ZOOM: 0.1 } },
      },
    });
    expect(cfg.graphs?.secondary.graph?.defaultZoom).toBe(5);
    expect(cfg.graphs?.secondary.zoom?.MIN_ZOOM).toBe(0.1);
  });
});

function connType(
  label: string,
  relationshipType = "REL",
  directionality: ConnectionTypeConfig["directionality"] = "directed",
): ConnectionTypeConfig {
  return { label, relationshipType, directionality };
}
