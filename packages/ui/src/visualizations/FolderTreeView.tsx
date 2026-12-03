"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  Box,
  Collapse,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Typography,
} from "@mui/material";
import { createTheme, ThemeProvider, useTheme } from "@mui/material/styles";
import ExpandLess from "@mui/icons-material/ExpandLess";
import ExpandMore from "@mui/icons-material/ExpandMore";
import FolderOutlinedIcon from "@mui/icons-material/FolderOutlined";
import InsertDriveFileOutlinedIcon from "@mui/icons-material/InsertDriveFileOutlined";
import { MuiIcon } from "../lib/MuiIcon";
import {
  GRAPH_BACKGROUND_COLOR,
  NodeKind,
  SelectionSource,
  type BasicItemNode,
  type TreeNode,
  type AppCollectionProps,
  type AppGraphData,
  type AppItemProps,
} from "@ontoverse/core";
import { useOntoverseContext } from "../context/OntoverseContext";
import { useT } from "../i18n/LocaleContext";
import type { VisualizationChildProps } from "./types";

type TreeChild =
  | TreeNode<AppItemProps, AppCollectionProps>
  | BasicItemNode;

function isCollectionNode(
  node: TreeChild,
): node is TreeNode<AppItemProps, AppCollectionProps> {
  return node.typeNumber === NodeKind.Collection;
}

function defaultItemLabel(
  graphData: AppGraphData | null,
  nodeId: number,
  fallback: string,
): string {
  const item =
    graphData?.itemNodes?.find((n) => n.id === nodeId) ??
    graphData?.cloneNodes?.find((n) => n.id === nodeId);
  if (!item) return fallback;
  return item.label?.trim() || item.title || fallback;
}

/** Canonical item id of a tree leaf, as `getItemId` computes it for graph nodes. */
function treeItemId(graphData: AppGraphData | null, node: TreeChild): number {
  const props =
    (node as { props?: { itemID?: number } }).props ??
    (graphData?.itemNodes?.find((n) => n.id === node.id) ??
      graphData?.cloneNodes?.find((n) => n.id === node.id))?.props;
  const itemId = (props as { itemID?: number } | undefined)?.itemID;
  return itemId != null && itemId !== 0 ? itemId : node.id;
}

interface TreeSelectionView {
  selectedItemIds: Set<number>;
  selectedCollectionIds: Set<number>;
  /** Collections containing a selected node, opened so the selection is visible. */
  revealIds: Set<number>;
  /** Row scrolled into view: the clicked node when it is in the tree, else the first match. */
  scrollTargetId: number | undefined;
  /** New for every selection made outside the tree; undefined for the tree's own clicks. */
  revealKey: object | undefined;
}

// Matches MUI's "auto" Collapse duration for typical folder sizes.
const REVEAL_SCROLL_DELAY_MS = 350;

/** Folder rows, in the sand of the collections' islands on the graph. */
const COLLECTION_COLOR = "#f4bb6d";

export interface FolderTreeViewProps extends VisualizationChildProps {
  isActive?: boolean;
  resolveItemLabel?: (graphData: AppGraphData | null, nodeId: number) => string;
}

/** The graph's background, with MUI's dark palette so the tree stays legible on it. */
function GraphBackground({ children }: Readonly<{ children: ReactNode }>) {
  const theme = useTheme();
  const darkTheme = useMemo(
    () =>
      createTheme({
        ...theme,
        palette: {
          mode: "dark",
          background: { default: GRAPH_BACKGROUND_COLOR, paper: GRAPH_BACKGROUND_COLOR },
        },
      }),
    [theme],
  );

  return (
    <ThemeProvider theme={darkTheme}>
      <Box
        sx={{
          height: "100%",
          overflow: "auto",
          bgcolor: "background.paper",
          color: "text.primary",
          colorScheme: "dark",
          pt: 2,
        }}
      >
        {children}
      </Box>
    </ThemeProvider>
  );
}

function HierarchyTreeNode({
  node,
  depth,
  view,
  onNodeIdSelect,
  defaultExpanded,
  graphData,
  resolveItemLabel,
}: Readonly<{
  node: TreeChild;
  depth: number;
  view: TreeSelectionView;
  onNodeIdSelect: (nodeId: number) => void;
  defaultExpanded: boolean;
  graphData: AppGraphData | null;
  resolveItemLabel: (graphData: AppGraphData | null, nodeId: number) => string;
}>) {
  const [open, setOpen] = useState(defaultExpanded);
  const rowRef = useRef<HTMLDivElement>(null);
  const reveal = view.revealIds.has(node.id);
  const isScrollTarget = view.scrollTargetId === node.id;

  useEffect(() => {
    if (reveal && view.revealKey) setOpen(true);
  }, [reveal, view.revealKey]);

  useEffect(() => {
    if (!isScrollTarget || !view.revealKey) return;
    const timer = window.setTimeout(
      () => rowRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" }),
      REVEAL_SCROLL_DELAY_MS,
    );
    return () => window.clearTimeout(timer);
  }, [isScrollTarget, view.revealKey]);

  if (isCollectionNode(node)) {
    const hasChildren = (node.children?.length ?? 0) > 0;
    const selected = view.selectedCollectionIds.has(node.id);

    return (
      <>
        <ListItemButton
          ref={rowRef}
          selected={selected}
          onClick={() => {
            onNodeIdSelect(node.id);
            if (hasChildren) setOpen((v) => !v);
          }}
          sx={{ pl: 2 + depth * 2, color: COLLECTION_COLOR }}
        >
          <ListItemIcon sx={{ minWidth: 36, color: "inherit" }}>
            <MuiIcon icon={FolderOutlinedIcon} fontSize="small" />
          </ListItemIcon>
          <ListItemText
            primary={node.title || node.label || `Collection ${node.id}`}
            primaryTypographyProps={{ noWrap: true }}
          />
          {hasChildren ? (
            open ? (
              <MuiIcon icon={ExpandLess} />
            ) : (
              <MuiIcon icon={ExpandMore} />
            )
          ) : null}
        </ListItemButton>
        {hasChildren ? (
          <Collapse in={open} timeout="auto" unmountOnExit>
            <List disablePadding>
              {node.children!.map((child) => (
                <HierarchyTreeNode
                  key={`${child.typeNumber}-${child.id}`}
                  node={child}
                  depth={depth + 1}
                  view={view}
                  onNodeIdSelect={onNodeIdSelect}
                  defaultExpanded={depth < 1}
                  graphData={graphData}
                  resolveItemLabel={resolveItemLabel}
                />
              ))}
            </List>
          </Collapse>
        ) : null}
      </>
    );
  }

  const selected = view.selectedItemIds.has(treeItemId(graphData, node));
  return (
    <ListItemButton
      ref={rowRef}
      selected={selected}
      onClick={() => onNodeIdSelect(node.id)}
      sx={{ pl: 2 + depth * 2 }}
    >
      <ListItemIcon sx={{ minWidth: 36 }}>
        <MuiIcon icon={InsertDriveFileOutlinedIcon} fontSize="small" />
      </ListItemIcon>
      <ListItemText
        primary={resolveItemLabel(graphData, node.id)}
        primaryTypographyProps={{ noWrap: true }}
      />
    </ListItemButton>
  );
}

export function FolderTreeView({
  resolveItemLabel,
}: Readonly<FolderTreeViewProps>) {
  const t = useT();
  const { graphData, selection, onNodeIdSelect } = useOntoverseContext();
  const resolvedItemLabel =
    resolveItemLabel ??
    ((data, nodeId) =>
      defaultItemLabel(data, nodeId, t("itemFallback", { id: nodeId })));

  // Highlight every occurrence of the selected items (an item and its clones share
  // one id), like the map does, and reveal them when the selection came from elsewhere.
  const view = useMemo<TreeSelectionView>(() => {
    const selectedItemIds = new Set(selection.itemIds);
    const selectedCollectionIds = new Set(selection.collectionIds);
    const revealIds = new Set<number>();
    const originNodeId = selection.lastSelected?.originNodeId;
    let firstMatchId: number | undefined;
    let originInTree = false;

    const visit = (node: TreeChild, ancestorIds: number[]) => {
      const matches = isCollectionNode(node)
        ? selectedCollectionIds.has(node.id)
        : selectedItemIds.has(treeItemId(graphData, node));
      if (matches) {
        ancestorIds.forEach((id) => revealIds.add(id));
        if (firstMatchId === undefined) firstMatchId = node.id;
        if (node.id === originNodeId) originInTree = true;
      }
      if (isCollectionNode(node)) {
        node.children?.forEach((child) => visit(child, [...ancestorIds, node.id]));
      }
    };
    if (graphData?.treeNode) visit(graphData.treeNode, []);

    return {
      selectedItemIds,
      selectedCollectionIds,
      revealIds,
      scrollTargetId: originInTree ? originNodeId : firstMatchId,
      revealKey:
        selection.selectionSource === SelectionSource.TREE ? undefined : selection.lastSelected,
    };
  }, [graphData, selection]);

  const resolveSelect = useCallback(
    (nodeId: number) => {
      onNodeIdSelect(nodeId, { source: SelectionSource.TREE });
    },
    [onNodeIdSelect],
  );

  const rootChildren = useMemo(
    () => graphData?.treeNode?.children ?? [],
    [graphData?.treeNode],
  );

  if (!graphData?.treeNode) {
    return (
      <GraphBackground>
        <Typography variant="body2" color="text.secondary" sx={{ px: 2 }}>
          {t("loadingHierarchy")}
        </Typography>
      </GraphBackground>
    );
  }

  return (
    <GraphBackground>
      <List dense disablePadding>
        <ListItemButton
          selected={view.selectedCollectionIds.has(graphData.treeNode.id)}
          onClick={() => resolveSelect(graphData.treeNode!.id)}
          sx={{ pl: 2, color: COLLECTION_COLOR }}
        >
          <ListItemIcon sx={{ minWidth: 36, color: "inherit" }}>
            <MuiIcon icon={FolderOutlinedIcon} fontSize="small" />
          </ListItemIcon>
          <ListItemText
            primary={graphData.treeNode.title || t("treeRoot")}
            primaryTypographyProps={{ fontWeight: 600, noWrap: true }}
          />
        </ListItemButton>
        {rootChildren.map((child) => (
          <HierarchyTreeNode
            key={`${child.typeNumber}-${child.id}`}
            node={child}
            depth={1}
            view={view}
            onNodeIdSelect={resolveSelect}
            defaultExpanded
            graphData={graphData}
            resolveItemLabel={resolvedItemLabel}
          />
        ))}
      </List>
    </GraphBackground>
  );
}
