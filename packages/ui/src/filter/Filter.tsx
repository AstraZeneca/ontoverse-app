"use client";

import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import Box from "@mui/material/Box";
import Chip from "@mui/material/Chip";
import IconButton from "@mui/material/IconButton";
import { styled } from "@mui/material/styles";
import TitleIcon from "@mui/icons-material/Title";
import DownloadIcon from "@mui/icons-material/Download";
import FilterAltIcon from "@mui/icons-material/FilterAlt";
import FilterAltOffIcon from "@mui/icons-material/FilterAltOff";
import { Virtuoso, type VirtuosoHandle } from "react-virtuoso";
import {
  SelectionSource,
  getItemId,
  syncMultiSelectFromModifierEvent,
  useConnectionFilterStore,
  useRichDataStore,
  useSelectStore,
  type BranchNodeByD3,
} from "@ontoverse/core";
import {
  useOntoverseConfig,
  useOntoverseContext,
} from "../context/OntoverseContext";
import { resolveMuiIcon } from "../lib/resolveMuiIcon";
import { useT } from "../i18n/LocaleContext";
import { SearchField } from "./SearchField";
import { SortDropdown } from "./SortDropdown";
import { FilterIndicator } from "./FilterIndicator";
import { DefaultItemRow } from "./DefaultItemRow";
import { useFilterPanelStore } from "./filterPanelStore";
import {
  byStringField,
  defaultMatchesQuery,
  collectConnectedItemIds,
  filterByCollection,
  filterByConnectionVisibility,
  matchesQueryByFields,
  sortItems,
} from "./filterLogic";
import type { FilterRowProps, SortOption } from "./filterTypes";

const Title = resolveMuiIcon(TitleIcon);
const Download = resolveMuiIcon(DownloadIcon);
const FilterAlt = resolveMuiIcon(FilterAltIcon);
const FilterAltOff = resolveMuiIcon(FilterAltOffIcon);

type AnyNode = BranchNodeByD3<unknown, unknown>;

/** Title asc/desc — the domain-neutral default when the app provides no sort options. */
export const DEFAULT_SORT_OPTIONS: SortOption[] = [
  { id: "title_asc", label: "Title", direction: "asc", comparator: byStringField("title"), icon: Title ? <Title /> : undefined },
  { id: "title_desc", label: "Title", direction: "desc", comparator: byStringField("title"), icon: Title ? <Title /> : undefined },
];

const SuggestionChip = styled(Chip)({
  backgroundColor: "rgba(255, 255, 255, 0.75)",
  margin: "1px",
  "&&:hover": {
    backgroundColor: "#fff",
    cursor: "pointer",
  },
});

/** Overlay search-matched collections left of the drawer. */
const CollectionSuggestions = styled(Box)({
  position: "absolute",
  background: "transparent",
  backdropFilter: "blur(4px)",
  width: 280,
  maxHeight: "100%",
  padding: 8,
  marginRight: 8,
  zIndex: 1301,
  top: 0,
  left: -300,
  overflowY: "auto",
  overflowX: "hidden",
  textAlign: "right",
});

export interface FilterProps {
  sortOptions?: SortOption[];
  defaultSortId?: string;
  /** Full-text search predicate (defaults to matching title/label/props). */
  searchPredicate?: (node: AnyNode, query: string) => boolean;
  /** Override the item-row renderer (defaults to label + title). */
  renderRow?: (props: FilterRowProps) => ReactNode;
  /** When provided, shows a CSV/export button for the current selection. */
  onExport?: (items: AnyNode[]) => void;
  itemRowHeight?: number;
  searchLabel?: string;
}

/** Search/filter/sort panel over the shared graph dataset. */
export function Filter({
  sortOptions,
  defaultSortId,
  searchPredicate,
  renderRow,
  onExport,
  itemRowHeight = 120,
  searchLabel = "",
}: Readonly<FilterProps>) {
  const t = useT();
  const resolvedSortOptions = useMemo(
    () =>
      sortOptions ??
      DEFAULT_SORT_OPTIONS.map((option) => ({
        ...option,
        label: t("filterSortTitle"),
      })),
    [sortOptions, t],
  );
  const containerRef = useRef<HTMLDivElement>(null);
  const config = useOntoverseConfig();
  const effectiveSearchPredicate = useMemo(() => {
    if (searchPredicate) return searchPredicate;
    if (config.filterBy) {
      return (node: AnyNode, text: string) =>
        matchesQueryByFields(node, text, config.filterBy ?? []);
    }
    return defaultMatchesQuery;
  }, [searchPredicate, config.filterBy]);

  const listRef = useRef<VirtuosoHandle | null>(null);

  const {
    dispatchSelection,
    selectedItemIds,
    lastSelectedItemNode,
    selectedCollectionNode,
  } = useOntoverseContext();
  const multiSelect = useSelectStore((s) => s.multiSelect);

  const allItems = useRichDataStore((s) => s.itemNodes) as AnyNode[];
  const collectionNodes = useRichDataStore((s) => s.collectionNodes) as AnyNode[];
  const cloneNodes = useRichDataStore((s) => s.cloneNodes) as AnyNode[];
  const showAll = useConnectionFilterStore((s) => s.showAll);
  const connectedNodeIds = useConnectionFilterStore((s) => s.connectedNodeIds);

  const { showSelectedOnly, toggleShowSelectedOnly, setShowSelectedOnly } =
    useFilterPanelStore();

  const [containerHeight, setContainerHeight] = useState(0);
  const [query, setQuery] = useState("");
  const [sortId, setSortId] = useState(
    defaultSortId ?? resolvedSortOptions[0]?.id ?? "",
  );

  const sortOption = resolvedSortOptions.find((o) => o.id === sortId) ?? resolvedSortOptions[0];
  const selectedItemIdSet = useMemo(
    () => new Set(selectedItemIds),
    [selectedItemIds],
  );

  const collectionScoped = useMemo(
    () => filterByCollection(allItems, selectedCollectionNode ?? null),
    [allItems, selectedCollectionNode],
  );

  const connectionVisible = useMemo(() => {
    const connectedItemIds = collectConnectedItemIds(
      [...allItems, ...cloneNodes],
      connectedNodeIds,
    );
    return filterByConnectionVisibility(collectionScoped, showAll, connectedItemIds);
  }, [collectionScoped, showAll, connectedNodeIds, allItems, cloneNodes]);

  const visibleItems = useMemo(() => {
    const base = showSelectedOnly
      ? connectionVisible.filter((n) => selectedItemIdSet.has(getItemId(n)))
      : connectionVisible;
    const sorted = sortOption
      ? sortItems(base, sortOption.comparator, sortOption.direction)
      : base;
    return sorted.filter((n) => effectiveSearchPredicate(n, query));
  }, [
    connectionVisible,
    showSelectedOnly,
    selectedItemIdSet,
    sortOption,
    query,
    effectiveSearchPredicate,
  ]);

  const collectionSuggestions = useMemo(() => {
    if (!query) return [];
    const q = query.toLowerCase();
    return collectionNodes.filter((c) =>
      String(c.data.title ?? "").toLowerCase().includes(q),
    );
  }, [collectionNodes, query]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) setContainerHeight(entry.contentRect.height);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Collection chips should list members, not the empty "selected items" set
  // (TOGGLE_COLLECTION clears itemIds).
  const selectedCollectionId = selectedCollectionNode?.data.id;
  useLayoutEffect(() => {
    if (selectedCollectionId == null) return;
    setShowSelectedOnly(false);
  }, [selectedCollectionId, setShowSelectedOnly]);

  // Deselecting the last item must restore the full list; otherwise "show
  // selected only" hides every row and the clicked item appears to vanish.
  useLayoutEffect(() => {
    if (selectedItemIds.length === 0) setShowSelectedOnly(false);
  }, [selectedItemIds.length, setShowSelectedOnly]);

  useEffect(() => {
    const list = listRef.current;
    if (!list || !lastSelectedItemNode) return;
    const targetId = getItemId(lastSelectedItemNode);
    const index = visibleItems.findIndex((n) => getItemId(n) === targetId);
    if (index >= 0) {
      list.scrollToIndex({ index, align: "center", behavior: "smooth" });
    }
  }, [lastSelectedItemNode, visibleItems]);

  const handleItemClick = (
    itemNode: AnyNode,
    event?: { shiftKey?: boolean; ctrlKey?: boolean; metaKey?: boolean },
  ) => {
    const nextMultiSelect = event
      ? syncMultiSelectFromModifierEvent(event)
      : multiSelect;
    dispatchSelection({
      type: "TOGGLE_ITEM",
      itemId: getItemId(itemNode),
      source: SelectionSource.FILTER,
      multiSelect: nextMultiSelect,
      origin: { originNodeId: itemNode.data.id },
    });
  };

  const handleCollectionSelect = (collectionNode: AnyNode) => {
    setShowSelectedOnly(false);
    dispatchSelection({
      type: "TOGGLE_COLLECTION",
      collectionId: collectionNode.data.id,
      source: SelectionSource.FILTER,
      origin: { originNodeId: collectionNode.data.id },
    });
    setQuery("");
  };

  const handleClearCollectionFilter = () => {
    if (!selectedCollectionNode) return;
    dispatchSelection({
      type: "TOGGLE_COLLECTION",
      collectionId: selectedCollectionNode.data.id,
      source: SelectionSource.FILTER,
    });
  };

  const handleExport = () => {
    if (!onExport) return;
    const selected = visibleItems.filter((n) => selectedItemIdSet.has(getItemId(n)));
    onExport(selected.length > 0 ? selected : visibleItems);
  };

  return (
    <Box
      ref={containerRef}
      sx={{
        display: "flex",
        flexDirection: "column",
        height: "100%",
        overflow: "visible",
        position: "relative",
      }}
    >
      <Box sx={{ display: "flex", pt: "12px", mx: "auto", mb: "-4px" }}>
        <SortDropdown options={resolvedSortOptions} valueId={sortId} onChange={setSortId} />
        <SearchField
          label={searchLabel}
          value={query}
          onChange={setQuery}
          filterChip={
            selectedCollectionNode
              ? {
                  label: String(selectedCollectionNode.data.title ?? ""),
                  onRemove: handleClearCollectionFilter,
                }
              : undefined
          }
        >
          {onExport ? (
            <IconButton
              color="primary"
              aria-label={t("filterExportCsv")}
              title={t("filterExportCsv")}
              onClick={handleExport}
            >
              {Download ? <Download /> : null}
            </IconButton>
          ) : null}
          <IconButton
            color={selectedItemIds.length > 0 ? "secondary" : "primary"}
            aria-label={
              showSelectedOnly ? t("filterShowSelectedOnly") : t("filterShowAllItems")
            }
            title={
              showSelectedOnly ? t("filterShowSelectedOnly") : t("filterShowAllItems")
            }
            onClick={toggleShowSelectedOnly}
          >
            {showSelectedOnly
              ? FilterAlt && <FilterAlt />
              : FilterAltOff && <FilterAltOff />}
          </IconButton>
        </SearchField>
      </Box>

      {collectionSuggestions.length > 0 ? (
        <CollectionSuggestions>
          {collectionSuggestions.map((c) => (
            <SuggestionChip
              key={c.data.id}
              label={c.data.title}
              color={selectedCollectionNode?.data.id === c.data.id ? "secondary" : "default"}
              onClick={() => handleCollectionSelect(c)}
            />
          ))}
        </CollectionSuggestions>
      ) : null}

      <FilterIndicator
        filteredItemsCount={visibleItems.length}
        totalItemsCount={connectionVisible.length}
      />

      <Box sx={{ flexGrow: 1, overflow: "hidden", m: "4px 8px", minHeight: 0 }}>
        <Virtuoso
          ref={listRef}
          style={{ height: containerHeight > 0 ? containerHeight - itemRowHeight : "100%" }}
          data={visibleItems}
          itemContent={(_index, itemNode) => {
            const id = getItemId(itemNode);
            const selected = selectedItemIdSet.has(id);
            if (showSelectedOnly && !selected) return null;
            const lastSelected = lastSelectedItemNode
              ? getItemId(lastSelectedItemNode) === id
              : false;
            const rowProps: FilterRowProps = {
              itemNode,
              selected,
              lastSelected,
              onItemClick: handleItemClick,
            };
            return renderRow ? (
              renderRow(rowProps)
            ) : (
              <DefaultItemRow {...rowProps} />
            );
          }}
        />
      </Box>
    </Box>
  );
}
