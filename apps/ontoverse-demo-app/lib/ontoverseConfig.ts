import {
  createOntoverseConfig,
  ONTOVERSE_PRESETS,
  type OntoversePresetName,
  type SchemaConfig,
} from "@ontoverse/core/config";
import { CONFIG_ID } from "./env";

/** The Neo4j labels and relationship names of the demo knowledge graph. */
export const demoSchema: SchemaConfig = {
  itemLabel: "Paper",
  collectionLabel: "Collection",
  cloneLabel: "PaperClone",
  memberOfRelationship: "MEMBER_OF",
  parentOfRelationship: "PARENT_OF",
  cloneLinkRelationship: "MATCHING_PAPER",
  similarityCrossRelationship: "SIMILAR_TO_BETWEEN_TOPIC",
  similarityWithinRelationship: "SIMILAR_TO_WITHIN_TOPIC",
};

/** CONFIG_ID (SMALL | MEDIUM) picks the package preset, as before. */
const presetName: OntoversePresetName =
  CONFIG_ID in ONTOVERSE_PRESETS ? (CONFIG_ID as OntoversePresetName) : "MEDIUM";

export const ontoverseConfig = createOntoverseConfig(ONTOVERSE_PRESETS[presetName], {
  brand: { primary: "ONTOVERSE", suffixPrefix: "by", suffixLogo: "/ONTOVERSE.svg" },
  schema: demoSchema,
  // Read-only sandbox: no connect button, no delete, no connection list.
  features: { connect: false, connectionList: false, delete: false },
  filterBy: ["authors", "title", "abstract", "journal", "doi"],
});
