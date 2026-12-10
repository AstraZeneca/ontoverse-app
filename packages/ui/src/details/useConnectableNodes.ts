"use client";

import { useMemo } from "react";
import { createFilterOptions } from "@mui/material/Autocomplete";
import { NodeKind, useRichDataStore, type BranchNodeByD3 } from "@ontoverse/core";
import { useOntoverseConfig } from "../context/OntoverseContext";
import { useT } from "../i18n/LocaleContext";

type AnyNode = BranchNodeByD3<unknown, unknown>;

/** Display name for a node in the connect/edit pickers. */
export function connectableNodeLabel(node: AnyNode): string {
  return node.data.label?.trim() || node.data.title || `Node ${node.data.id}`;
}

/**
 * An entry in the From/To pickers: the node plus everything needed to tell it
 * apart from its namesakes.
 */
export interface ConnectableOption {
  node: AnyNode;
  /** Graph/Neo4j node id — what the connection API takes as an endpoint. */
  id: number;
  label: string;
  /**
   * Where the node sits in the hierarchy, top-down and without the tree root
   * (which is common to everything and so carries no information).
   */
  context: string;
  isCollection: boolean;
  group: string;
  /** Pre-lowercased "label context", matched by the picker's filter. */
  search: string;
}

/**
 * Match on the name AND the hierarchy path, so searching a parent (e.g. a
 * hospital) surfaces everything under it, not just the parent itself.
 */
export const connectableFilterOptions = createFilterOptions<ConnectableOption>({
  stringify: (option) => option.search,
});

/**
 * Ancestor titles from the top down, excluding the pack root (depth 0) and the
 * node itself. This is what makes the options readable: collection names repeat
 * heavily across the tree (dozens of same-named departments under different
 * hospitals), so the path is often the only thing distinguishing two entries.
 */
function ancestorPath(node: AnyNode): string {
  const titles: string[] = [];
  let current = node.parent as AnyNode | null | undefined;
  while (current && current.depth > 0) {
    const title = current.data.title?.trim();
    if (title) titles.unshift(title);
    current = current.parent as AnyNode | null | undefined;
  }
  return titles.join(" / ");
}

/**
 * Nodes offered as connection endpoints.
 *
 * Items (one representative per canonical item, clones collapsed) are always
 * connectable. Collections join them when `graph.clickableCollections` is on:
 * an app that lets users select collections also lets them connect to one, and
 * the server's endpoint label predicate is wired from the same flag. Endpoint
 * ids are `data.id`, which items, clones, and collections all share.
 *
 * Options are sorted by group and then by name, because MUI's `groupBy` only
 * groups *consecutive* options — sorting by name alone interleaves the two
 * kinds and repeats the group headings down the whole list.
 */
export function buildConnectableOptions({
  itemNodes,
  collectionNodes,
  collectionsConnectable,
  itemGroup,
  collectionGroup,
}: {
  itemNodes: AnyNode[];
  collectionNodes: AnyNode[];
  collectionsConnectable: boolean;
  itemGroup: string;
  collectionGroup: string;
}): ConnectableOption[] {
  const toOption = (node: AnyNode): ConnectableOption => {
    const isCollection = node.data.typeNumber === NodeKind.Collection;
    const label = connectableNodeLabel(node);
    const context = ancestorPath(node);
    return {
      node,
      id: node.data.id,
      label,
      context,
      isCollection,
      group: isCollection ? collectionGroup : itemGroup,
      search: `${label} ${context}`.toLowerCase(),
    };
  };

  const connectableCollections = collectionsConnectable
    ? // The tree root is a layout container, not a real collection: it is not
      // clickable on the graph either, and "connect to the whole dataset" is
      // not a meaningful edge.
      collectionNodes.filter((node) => node.depth > 0)
    : [];

  return [...itemNodes.map(toOption), ...connectableCollections.map(toOption)].sort(
    (a, b) =>
      Number(a.isCollection) - Number(b.isCollection) ||
      a.label.localeCompare(b.label) ||
      a.context.localeCompare(b.context),
  );
}

export function useConnectableNodes(): {
  options: ConnectableOption[];
  collectionsConnectable: boolean;
  itemGroup: string;
  collectionGroup: string;
} {
  const config = useOntoverseConfig();
  const itemNodes = useRichDataStore((s) => s.itemNodes) as AnyNode[];
  const collectionNodes = useRichDataStore((s) => s.collectionNodes) as AnyNode[];

  const collectionsConnectable = config.graph.clickableCollections;
  const t = useT();
  const itemGroup = t("connectItemGroup");
  const collectionGroup = t("connectCollectionGroup");

  return useMemo(() => {
    const options = buildConnectableOptions({
      itemNodes,
      collectionNodes,
      collectionsConnectable,
      itemGroup,
      collectionGroup,
    });
    return { options, collectionsConnectable, itemGroup, collectionGroup };
  }, [
    itemNodes,
    collectionNodes,
    collectionsConnectable,
    collectionGroup,
    itemGroup,
  ]);
}
