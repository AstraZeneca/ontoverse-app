import {
  createOntoverseConfig,
  ONTOVERSE_PRESETS,
} from "@ontoverse/core/config";

/**
 * A minimal white-label verse. This is the ONLY domain configuration the
 * starter needs: a preset for graph physics/zoom + a handful of brand,
 * schema, and connection-type overrides. Everything else (chrome, filter,
 * details, modals) is composed generically from `@ontoverse/ui`.
 *
 * Swap these values (or point `api.items` at your own backend) to make the
 * starter your own — no component code changes required.
 */
export const starterConfig = createOntoverseConfig(ONTOVERSE_PRESETS.MEDIUM, {
  brand: {
    primary: "STARTER",
    suffixPrefix: "by",
    suffixLogo: "/ONTOVERSE.svg",
  },
  // The DB label / relationship names your data adapter maps onto the engine's
  // domain-neutral EdgeKind. The bundled fixture was produced with these names.
  schema: {
    itemLabel: "Paper",
    collectionLabel: "Collection",
    cloneLabel: "PaperClone",
    memberOfRelationship: "MEMBER_OF",
    parentOfRelationship: "PARENT_OF",
    cloneLinkRelationship: "MATCHING_PAPER",
    similarityCrossRelationship: "SIMILAR_TO_BETWEEN_TOPIC",
    similarityWithinRelationship: "SIMILAR_TO_WITHIN_TOPIC",
  },
  // A single, generic user-created connection type. No domain semantics.
  connections: {
    customEdges: ["LINKED_TO"],
    defaultType: "LINKED_TO",
    types: {
      LINKED_TO: {
        relationshipType: "LINKED_TO",
        label: "Link",
        directionality: "user-selectable",
        canCreate: false,
        canDelete: false,
        visibilityFilter: {
          enabled: true,
          defaultMode: "show-all",
          label: "All links",
        },
      },
    },
  },
  features: {
    connect: false,
    connectionFilter: true,
    connectionList: true,
  },
  labels: {
    labelVisibilityItems: "Papers only",
  },
  filterBy: ["authors", "title", "abstract", "journal", "doi"],
});
