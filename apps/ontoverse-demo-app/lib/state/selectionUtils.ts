import { BranchNodeByD3 } from "@/model/GraphDataModel";

const itemIdFromNode = (node: BranchNodeByD3): number | undefined =>
  (node.data.props as { itemID?: number }).itemID;

/** Clone nodes that share the target node's item ID (includes the target if present). */
export const findCloneNodes = (targetNode: BranchNodeByD3, nodes: BranchNodeByD3[]): BranchNodeByD3[] => {
  const targetItemId = itemIdFromNode(targetNode);
  if (!targetItemId) {
    return [];
  }

  return nodes.filter((node) => itemIdFromNode(node) === targetItemId);
}
