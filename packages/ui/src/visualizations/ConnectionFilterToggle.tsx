"use client";

import { useCallback, useMemo, useState } from "react";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Checkbox from "@mui/material/Checkbox";
import Divider from "@mui/material/Divider";
import ListItemText from "@mui/material/ListItemText";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import Tooltip from "@mui/material/Tooltip";
import ArrowDropDownIconRaw from "@mui/icons-material/ArrowDropDown";
import HubIconRaw from "@mui/icons-material/Hub";
import VisibilityIconRaw from "@mui/icons-material/Visibility";
import VisibilityOffIconRaw from "@mui/icons-material/VisibilityOff";
import {
  setShowAllOnAllGraphs,
  setConnectionFilterTypesOnAllGraphs,
  listConnectionTypes,
  useConnectionFilterStore,
  resolveConnectionType,
  type ResolvedConnectionType,
} from "@ontoverse/core";
import {
  useOntoverseConfig,
  useOntoverseContext,
} from "../context/OntoverseContext";
import { countConnectionsByType } from "../details/graphConnections";
import { usePendingConnectionEdges } from "../details/pendingConnections";
import type { TranslateFn } from "../i18n/types";
import { resolveMuiIcon } from "../lib/resolveMuiIcon";
import { useT } from "../i18n/LocaleContext";
import { useConnectionText } from "../i18n/connectionText";
import { APP_BAR_PILL_SX } from "../layout/appBarPill";
import {
  connectionTypeLock,
  firstTypeWithConnections,
  shownTypeIds,
  storedTypeIds,
  toggleTypeId,
  type ConnectionTypeLock,
} from "./connectionTypeSelection";
import { useVisualisationStack } from "./VisualisationStackContext";

// Unwrap CJS/ESM interop objects (icons in a pre-built package bundle).
const VisibilityIcon = resolveMuiIcon(VisibilityIconRaw);
const VisibilityOffIcon = resolveMuiIcon(VisibilityOffIconRaw);
const ArrowDropDownIcon = resolveMuiIcon(ArrowDropDownIconRaw);
const HubIcon = resolveMuiIcon(HubIconRaw);

/**
 * Topbar portal target ids for the two connection-view controls. They sit in
 * separate slots so Connect can sit between them: the selector says what the
 * view is of, Connect adds to it, and the visibility toggle widens it.
 */
export const CONNECTION_TYPE_FILTER_PORTAL_ID = "connection-type-filter";
export const CONNECTION_VISIBILITY_TOGGLE_PORTAL_ID = "connection-visibility-toggle";

/** Neutral ON/OFF colors used when the config provides no connection color. */
const DEFAULT_ON = "#2563eb";
const DEFAULT_ON_HOVER = "#1d4ed8";
const OFF_GREY = "#6b7280";
const OFF_GREY_HOVER = "#7b828c";

/** How many colour dots the selector shows alongside the count. */
const MAX_DOTS = 3;

/** Slightly lighten a hex color for the hover state (falls back to itself). */
function lighten(hex: string): string {
  const m = /^#?([\da-f]{6})$/i.exec(hex);
  if (!m) return hex;
  const n = Number.parseInt(m[1], 16);
  const r = Math.min(255, ((n >> 16) & 0xff) + 18);
  const g = Math.min(255, ((n >> 8) & 0xff) + 18);
  const b = Math.min(255, (n & 0xff) + 18);
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, "0")}`;
}

function typeColor(resolved: ResolvedConnectionType | undefined): string {
  return resolved?.type.selectedColor ?? DEFAULT_ON;
}

/** How many connections sit behind a menu row. */
function CountBadge({
  count,
  t,
}: Readonly<{ count: number; t: TranslateFn }>) {
  return (
    <Box
      component="span"
      aria-label={t("nConnections", { count })}
      sx={{
        ml: 1.5,
        mt: 0.25,
        px: 0.75,
        borderRadius: 999,
        bgcolor: "action.hover",
        color: "text.secondary",
        fontSize: 11,
        fontWeight: 600,
        lineHeight: "18px",
        fontVariantNumeric: "tabular-nums",
        flex: "0 0 auto",
      }}
    >
      {count}
    </Box>
  );
}

/** Why a locked row cannot be used, or "" for a row that can. */
function lockReason(
  lock: ConnectionTypeLock,
  label: string,
  t: TranslateFn,
): string {
  if (lock === "empty") {
    return t("lockEmpty", { label });
  }
  if (lock === "only-one-left") {
    return t("lockOnlyOne", { label });
  }
  return "";
}

function ColorDot({ color, size = 9 }: Readonly<{ color: string; size?: number }>) {
  return (
    <Box
      component="span"
      sx={{
        width: size,
        height: size,
        borderRadius: "50%",
        bgcolor: color,
        flex: "0 0 auto",
        boxShadow: "0 0 0 1px rgba(255,255,255,0.45)",
      }}
    />
  );
}

/** Whether the visualization on show has connection filtering at all. */
function useConnectionFilterEnabled(): boolean {
  const stack = useVisualisationStack();
  const active = stack.definitions.find((d) => d.id === stack.activeId);
  return Boolean(active?.supportsConnectionFilter);
}

/**
 * Which connection types the view counts as connections, and how to change that.
 * Shared by the two controls because they sit in separate topbar slots (either
 * side of Connect) but describe one filter: the visibility toggle takes its
 * label and colour from whichever types the selector has on.
 */
function useConnectionFilterModel() {
  const config = useOntoverseConfig();
  const { graphData } = useOntoverseContext();
  const pendingEdges = usePendingConnectionEdges();
  const activeTypeIds = useConnectionFilterStore((s) => s.connectionTypes);

  // Every configured type takes part unless it opts out explicitly.
  const filterTypes = useMemo(
    () =>
      listConnectionTypes(config.connections).filter(
        ({ type }) => type.visibilityFilter?.enabled !== false,
      ),
    [config.connections],
  );
  const availableIds = useMemo(() => filterTypes.map(({ id }) => id), [filterTypes]);
  const selectedIds = useMemo(
    () => shownTypeIds(activeTypeIds, availableIds),
    [activeTypeIds, availableIds],
  );

  const configuredDefault = resolveConnectionType(config.connections);
  const defaultType = filterTypes.find(({ id }) => id === configuredDefault?.id);

  // Counted from the same edges the graph draws, so a type's row says how much
  // there is to see behind it — including connections made since the last load.
  const counts = useMemo(
    () => countConnectionsByType(graphData, pendingEdges, defaultType?.id ?? ""),
    [graphData, pendingEdges, defaultType?.id],
  );

  const apply = useCallback(
    (next: string[]) => {
      setConnectionFilterTypesOnAllGraphs(storedTypeIds(next, availableIds));
    },
    [availableIds],
  );

  const selectedTypes = filterTypes.filter(({ id }) => selectedIds.includes(id));
  const allSelected = selectedTypes.length === filterTypes.length;

  const toggleType = useCallback(
    (id: string) => {
      if (connectionTypeLock(id, selectedIds, counts)) return;
      apply(toggleTypeId(selectedIds, id));
    },
    [apply, counts, selectedIds],
  );

  // From "all", the master row narrows down to a single type: the app's default
  // one where it has connections, so collapsing never lands on an empty view.
  const toggleAll = useCallback(() => {
    apply(
      allSelected
        ? [firstTypeWithConnections(defaultType?.id, availableIds, counts)]
        : availableIds,
    );
  }, [allSelected, apply, availableIds, counts, defaultType?.id]);

  return {
    filterTypes,
    selectedIds,
    selectedTypes,
    allSelected,
    defaultType,
    counts,
    toggleType,
    toggleAll,
  };
}

/** Topbar slot: the connection-type selector, shown left of Connect. */
export function ConnectionTypeFilter() {
  const { connectionFilterExtras } = useOntoverseContext();
  if (!useConnectionFilterEnabled()) return null;
  return (
    <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
      <ConnectionTypeFilterControl />
      {connectionFilterExtras}
    </Box>
  );
}

function ConnectionTypeFilterControl() {
  const { filterTypes, selectedIds, allSelected, counts, toggleType, toggleAll } =
    useConnectionFilterModel();

  // Nothing to pick between with a single type: the visibility toggle alone says
  // what the view is showing.
  if (filterTypes.length < 2) return null;

  return (
    <ConnectionTypeSelector
      types={filterTypes}
      selectedIds={selectedIds}
      allSelected={allSelected}
      counts={counts}
      onToggleType={toggleType}
      onToggleAll={toggleAll}
    />
  );
}

/** Topbar slot: the show-all / connected-only toggle, shown right of Connect. */
export function ConnectionVisibilityToggle() {
  return useConnectionFilterEnabled() ? <ConnectionVisibilityToggleControl /> : null;
}

function ConnectionVisibilityToggleControl() {
  const showAll = useConnectionFilterStore((s) => s.showAll);
  const { filterTypes, selectedTypes, defaultType } = useConnectionFilterModel();

  if (filterTypes.length === 0) return null;

  // With a single type on show, that type names the view and colours the toggle;
  // with a mix, the app's default type stands in for the wider view.
  const onlyType = selectedTypes.length === 1 ? selectedTypes[0] : undefined;
  const accentType = onlyType ?? defaultType;
  const t = useT();
  const conn = useConnectionText();
  const visibilityLabel =
    (onlyType && conn.visibility(onlyType.id, onlyType.type.visibilityFilter?.label ?? "")) ||
    (defaultType && conn.visibility(defaultType.id, defaultType.type.visibilityFilter?.label ?? "")) ||
    t("showAll");

  return (
    <ShowAllPill
      showAll={showAll}
      label={visibilityLabel || t("showAll")}
      color={typeColor(accentType)}
      hoverColor={
        accentType?.type.selectedColor
          ? lighten(accentType.type.selectedColor)
          : DEFAULT_ON_HOVER
      }
      onToggle={() => setShowAllOnAllGraphs(!showAll)}
    />
  );
}

/**
 * Pill plus checkbox menu for picking which connection types the view counts.
 * Several types at once is the normal case, so the menu stays open while boxes
 * are ticked, each row carries the type's colour and what it means, and the pill
 * summarises the result rather than listing it.
 */
function ConnectionTypeSelector({
  types,
  selectedIds,
  allSelected,
  counts,
  onToggleType,
  onToggleAll,
}: Readonly<{
  types: ResolvedConnectionType[];
  selectedIds: string[];
  allSelected: boolean;
  counts: Record<string, number>;
  onToggleType: (id: string) => void;
  onToggleAll: () => void;
}>) {
  const t = useT();
  const conn = useConnectionText();
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const selected = types.filter(({ id }) => selectedIds.includes(id));
  const onlyType = selected.length === 1 ? selected[0] : undefined;
  const total = types.reduce((sum, { id }) => sum + (counts[id] ?? 0), 0);

  // Types, not connections: the menu now puts a connection count on every row,
  // so a pill counting types had better not use the same word for them.
  let label = t("nTypes", { count: selected.length });
  if (allSelected) label = t("allConnections");
  else if (onlyType) label = conn.of(onlyType).label;

  const tooltip = allSelected
    ? t("showingEveryConnectionType")
    : t("showingTypes", {
        types: selected.map((resolved) => conn.of(resolved).label).join(", "),
      });

  return (
    <>
      <Tooltip title={tooltip} placement="bottom">
        <ButtonBase
          onClick={(event) => setAnchor(event.currentTarget)}
          aria-haspopup="true"
          aria-expanded={anchor ? true : undefined}
          aria-label={t("connectionTypesShown")}
          sx={{
            ...APP_BAR_PILL_SX,
            display: "inline-flex",
            alignItems: "center",
            gap: 0.5,
            pr: 0.25,
          }}
        >
          {allSelected ? (
            HubIcon && <HubIcon sx={{ fontSize: 16 }} />
          ) : (
            <Box sx={{ display: "inline-flex", alignItems: "center", gap: 0.25 }}>
              {selected.slice(0, MAX_DOTS).map((resolved) => (
                <ColorDot key={resolved.id} color={typeColor(resolved)} />
              ))}
            </Box>
          )}
          {label}
          {ArrowDropDownIcon ? (
            <ArrowDropDownIcon sx={{ fontSize: 18, opacity: 0.8 }} />
          ) : null}
        </ButtonBase>
      </Tooltip>

      <Menu
        anchorEl={anchor}
        open={Boolean(anchor)}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
        transformOrigin={{ vertical: "top", horizontal: "right" }}
        slotProps={{ paper: { sx: { maxWidth: 380 } } }}
      >
        <MenuItem onClick={onToggleAll} dense>
          <Checkbox
            size="small"
            disableRipple
            checked={allSelected}
            indeterminate={!allSelected}
            sx={{ mr: 0.5, p: 0.5 }}
          />
          <ListItemText
            primary={t("allConnections")}
            primaryTypographyProps={{ variant: "body2", fontWeight: 600 }}
          />
          <CountBadge count={total} t={t} />
        </MenuItem>
        <Divider sx={{ my: 0.5 }} />
        {types.map((resolved) => {
          const copy = conn.of(resolved);
          const checked = selectedIds.includes(resolved.id);
          const count = counts[resolved.id] ?? 0;
          const lock = connectionTypeLock(resolved.id, selectedIds, counts);
          return (
            <Tooltip
              key={resolved.id}
              title={lockReason(lock, copy.label, t)}
              placement="left"
            >
              {/* Marked disabled rather than actually disabled: a disabled
                  MenuItem takes no pointer events, and the row has to stay
                  hoverable to be able to say why it cannot be used. */}
              <MenuItem
                onClick={() => onToggleType(resolved.id)}
                aria-disabled={Boolean(lock)}
                disableRipple={Boolean(lock)}
                dense
                sx={{
                  alignItems: "flex-start",
                  py: 0.5,
                  ...(lock && {
                    cursor: "default",
                    "&:hover": { backgroundColor: "transparent" },
                  }),
                  // Faded for a type with nothing behind it. A type held on
                  // only because it is the last one keeps its contrast: it has
                  // connections on screen, so a greyed row would read as a bug.
                  ...(lock === "empty" && { opacity: 0.45 }),
                }}
              >
                <Checkbox
                  size="small"
                  disableRipple
                  checked={checked}
                  disabled={lock === "empty"}
                  sx={{
                    mr: 0.5,
                    p: 0.5,
                    color: typeColor(resolved),
                    "&.Mui-checked": { color: typeColor(resolved) },
                  }}
                />
                <ListItemText
                  primary={
                    // span, not div: ListItemText renders `primary` inside a <p>.
                    <Box component="span" sx={{ display: "flex", alignItems: "center", gap: 0.75 }}>
                      <ColorDot color={typeColor(resolved)} size={8} />
                      {copy.label}
                    </Box>
                  }
                  primaryTypographyProps={{ variant: "body2", fontWeight: 600 }}
                  secondary={copy.description}
                  secondaryTypographyProps={{
                    variant: "caption",
                    sx: { whiteSpace: "normal" },
                  }}
                />
                <CountBadge count={count} t={t} />
              </MenuItem>
            </Tooltip>
          );
        })}
      </Menu>
    </>
  );
}

/** Filled pill toggling between "every node" and "only connected nodes". */
function ShowAllPill({
  showAll,
  label,
  color,
  hoverColor,
  onToggle,
}: Readonly<{
  showAll: boolean;
  label: string;
  color: string;
  hoverColor: string;
  onToggle: () => void;
}>) {
  const t = useT();
  const tooltip = showAll
    ? t("showingAllClickConnected")
    : t("showingConnectedClick", { label: label.toLowerCase() });

  return (
    <Tooltip title={tooltip} placement="bottom">
      <ButtonBase
        onClick={onToggle}
        aria-pressed={showAll}
        aria-label={label}
        sx={{
          ...APP_BAR_PILL_SX,
          display: "inline-flex",
          alignItems: "center",
          gap: 0.5,
          border: "1px solid transparent",
          bgcolor: showAll ? color : OFF_GREY,
          transition: "background-color .15s ease",
          "&:hover": {
            border: "1px solid transparent",
            bgcolor: showAll ? hoverColor : OFF_GREY_HOVER,
          },
        }}
      >
        {showAll
          ? VisibilityIcon && <VisibilityIcon sx={{ fontSize: 16 }} />
          : VisibilityOffIcon && <VisibilityOffIcon sx={{ fontSize: 16 }} />}
        {label}
      </ButtonBase>
    </Tooltip>
  );
}
