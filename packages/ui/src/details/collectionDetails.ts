import { NodeKind, type BranchNodeByD3, getItemId } from "@ontoverse/core";
import { collectDisplayProps, type DisplayField } from "./displayProps";

function forEachDescendant(
  node: BranchNodeByD3<unknown, unknown>,
  visit: (n: BranchNodeByD3<unknown, unknown>) => void,
): void {
  visit(node);
  for (const child of node.children ?? []) forEachDescendant(child, visit);
}

function memberCount(collection: BranchNodeByD3<unknown, unknown>): number {
  const ids = new Set<number>();
  forEachDescendant(collection, (node) => {
    if (node.data.typeNumber === NodeKind.Collection) return;
    ids.add(getItemId(node));
  });
  return ids.size;
}

export interface CollectionFieldLabels {
  parent: string;
  level: string;
  nestedCollections: string;
  members: string;
}

const DEFAULT_COLLECTION_FIELD_LABELS: CollectionFieldLabels = {
  parent: "Parent",
  level: "Level",
  nestedCollections: "Nested collections",
  members: "Members",
};

/**
 * Flatten a collection node's props plus a few structural fields (parent,
 * hierarchy level, nested collections, member count) for the details panel.
 */
export function collectCollectionDetailFields(
  node: BranchNodeByD3<unknown, unknown>,
  labels: CollectionFieldLabels = DEFAULT_COLLECTION_FIELD_LABELS,
): DisplayField[] {
  const data = node.data;
  const fields = collectDisplayProps(data.props, {
    excludeKeys: ["collectionName"],
  });

  const parent = node.parent;
  if (parent?.data?.typeNumber === NodeKind.Collection && parent.data.title) {
    fields.push({ label: labels.parent, value: String(parent.data.title) });
  }

  if (data.graphLevel != null && data.graphLevel >= 0) {
    fields.push({ label: labels.level, value: String(data.graphLevel) });
  }

  const nestedCollections = (node.children ?? []).filter(
    (child) => child.data.typeNumber === NodeKind.Collection,
  ).length;
  if (nestedCollections > 0) {
    fields.push({ label: labels.nestedCollections, value: String(nestedCollections) });
  }

  const members = memberCount(node);
  if (members > 0) {
    fields.push({ label: labels.members, value: String(members) });
  }

  return fields;
}
