import type { ReactNode } from "react";
import type { BranchNodeByD3 } from "@ontoverse/core";
import type { Comparator, SortDirection } from "./filterLogic";

/** A configurable sort choice shown in the filter's sort dropdown. */
export interface SortOption {
  id: string;
  label: string;
  icon?: ReactNode;
  direction: SortDirection;
  comparator: Comparator;
}

/** Props passed to a custom item-row renderer. */
export interface FilterRowProps {
  itemNode: BranchNodeByD3<unknown, unknown>;
  selected: boolean;
  lastSelected: boolean;
  onItemClick: (
    itemNode: BranchNodeByD3<unknown, unknown>,
    event?: { shiftKey?: boolean; ctrlKey?: boolean; metaKey?: boolean },
  ) => void;
}
