import type { BranchNodeByD3 } from "./GraphDataModel";

/**
 * Canonical item id for a node: `props.itemID` when present (shared by all clones
 * of the same item, comparable across graphs under the same-dataset invariant),
 * falling back to the node's own id. This is the id used by the app-global
 * {@link ../selection/sharedSelection SharedSelection}.
 */
export const getItemId = (node: BranchNodeByD3): number => {
  const props = node.data.props as { itemID?: number } | undefined;
  return props?.itemID != null && props.itemID !== 0 ? props.itemID : node.data.id;
};

/** All nodes sharing the target's canonical item id (its clones, target included). */
export const findCloneNodes = (
  targetNode: BranchNodeByD3,
  nodes: BranchNodeByD3[],
): BranchNodeByD3[] => {
  const targetItemId = getItemId(targetNode);
  return nodes.filter((node) => getItemId(node) === targetItemId);
};
