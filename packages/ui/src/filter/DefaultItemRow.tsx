"use client";

import ListItemButton, {
  type ListItemButtonProps,
} from "@mui/material/ListItemButton";
import ListItemText from "@mui/material/ListItemText";
import { alpha, styled, type Theme } from "@mui/material/styles";
import type { FilterRowProps } from "./filterTypes";

export const ITEM_LIST_ROW_HEIGHT = 70;

/** Subtle theme-derived surface for selected rows / the details panel. */
export const getSelectedItemSurfaceBg = (theme: Theme) =>
  alpha(theme.palette.primary.main, 0.08);

const getHoverBg = (theme: Theme) => alpha(theme.palette.primary.main, 0.15);

const StyledRow = styled(ListItemButton, {
  shouldForwardProp: (prop) => prop !== "lastSelected",
})<ListItemButtonProps & { lastSelected?: boolean }>(({ theme, lastSelected }) => ({
  height: ITEM_LIST_ROW_HEIGHT,
  margin: 0,
  borderRadius: 4,
  backgroundColor: theme.palette.grey[100],
  border: lastSelected ? `4px solid ${theme.palette.primary.main}` : "none",
  "&.Mui-selected": {
    backgroundColor: getSelectedItemSurfaceBg(theme),
    "&:hover": { backgroundColor: getHoverBg(theme) },
  },
  "& p": {
    display: "-webkit-box",
    WebkitLineClamp: 2,
    WebkitBoxOrient: "vertical",
    overflow: "hidden",
    textOverflow: "ellipsis",
  },
  "&:hover": {
    color: theme.palette.primary.main,
    backgroundColor: getHoverBg(theme),
    fontWeight: "bold",
  },
  "& svg": { fontSize: "1rem" },
}));

/** Default domain-neutral item row: label + title, with selection styling. */
export function DefaultItemRow({
  itemNode,
  selected,
  lastSelected,
  onItemClick,
}: Readonly<FilterRowProps>) {
  const data = itemNode.data;
  return (
    <div>
      <StyledRow
        selected={selected}
        lastSelected={lastSelected}
        onClick={(event) => onItemClick(itemNode, event)}
      >
        <ListItemText primary={data.label} secondary={data.title} />
      </StyledRow>
      <div style={{ height: 6 }} />
    </div>
  );
}
