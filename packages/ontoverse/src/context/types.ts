import type { AppGraphData } from "@/lib/items/app-types";
import type { SharedSelection } from "@/lib/state/sharedSelection";

export type OntoverseGraphData = AppGraphData;

/** App-controlled, id-based selection state passed into OntoverseApp. */
export type OntoverseSelection = SharedSelection;
