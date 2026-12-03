"use client";

import { useState, type ReactNode } from "react";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Checkbox from "@mui/material/Checkbox";
import Divider from "@mui/material/Divider";
import ListItemText from "@mui/material/ListItemText";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import Tooltip from "@mui/material/Tooltip";
import ArrowDropDownIconRaw from "@mui/icons-material/ArrowDropDown";
import { resolveMuiIcon } from "../lib/resolveMuiIcon";
import { APP_BAR_PILL_SX } from "../layout/appBarPill";

const ArrowDropDownIcon = resolveMuiIcon(ArrowDropDownIconRaw);

export interface ConnectionFilterOption {
  value: string;
  label: string;
  /** Shown as a badge; omit to hide it. */
  count?: number;
  /** Secondary line under the label. */
  description?: string;
}

export interface ConnectionFilterPillProps {
  options: ConnectionFilterOption[];
  /** Selected option values; empty means no restriction ("all"). */
  selected: string[];
  onChange: (next: string[]) => void;
  /** Pill text; the app summarises the selection (it owns the wording). */
  label: string;
  /** Label of the "all" row at the top of the menu. */
  allLabel: string;
  tooltip?: string;
  ariaLabel?: string;
  icon?: ReactNode;
}

function Badge({ count }: Readonly<{ count: number }>) {
  return (
    <Box
      component="span"
      sx={{
        ml: 1.5,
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

/**
 * Generic topbar pill + checkbox menu for an app-defined connection filter
 * (e.g. by creator). Presentational only: the app owns the options, the
 * selection state, and what the selection means (usually by calling
 * `setConnectionEdgePredicateOnAllGraphs`).
 */
export function ConnectionFilterPill({
  options,
  selected,
  onChange,
  label,
  allLabel,
  tooltip,
  ariaLabel,
  icon,
}: Readonly<ConnectionFilterPillProps>) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const allSelected = selected.length === 0;
  const total = options.reduce((sum, o) => sum + (o.count ?? 0), 0);
  const hasCounts = options.some((o) => o.count !== undefined);

  const toggle = (value: string) => {
    const next = selected.includes(value)
      ? selected.filter((v) => v !== value)
      : [...selected, value];
    // Everything ticked is the same view as no restriction.
    onChange(next.length === options.length ? [] : next);
  };

  return (
    <>
      <Tooltip title={tooltip ?? ""} placement="bottom">
        <ButtonBase
          onClick={(event) => setAnchor(event.currentTarget)}
          aria-haspopup="true"
          aria-expanded={anchor ? true : undefined}
          aria-label={ariaLabel ?? label}
          sx={{ ...APP_BAR_PILL_SX, display: "inline-flex", alignItems: "center", gap: 0.5, pr: 0.25 }}
        >
          {icon}
          {label}
          {ArrowDropDownIcon ? <ArrowDropDownIcon sx={{ fontSize: 18, opacity: 0.8 }} /> : null}
        </ButtonBase>
      </Tooltip>
      <Menu
        anchorEl={anchor}
        open={Boolean(anchor)}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
        transformOrigin={{ vertical: "top", horizontal: "right" }}
        slotProps={{ paper: { sx: { maxWidth: 380, maxHeight: 420 } } }}
      >
        <MenuItem onClick={() => onChange([])} dense>
          <Checkbox size="small" disableRipple checked={allSelected} sx={{ mr: 0.5, p: 0.5 }} />
          <ListItemText primary={allLabel} primaryTypographyProps={{ variant: "body2", fontWeight: 600 }} />
          {hasCounts ? <Badge count={total} /> : null}
        </MenuItem>
        <Divider sx={{ my: 0.5 }} />
        {options.map((option) => (
          <MenuItem key={option.value} onClick={() => toggle(option.value)} dense>
            <Checkbox
              size="small"
              disableRipple
              checked={!allSelected && selected.includes(option.value)}
              sx={{ mr: 0.5, p: 0.5 }}
            />
            <ListItemText
              primary={option.label}
              primaryTypographyProps={{ variant: "body2" }}
              secondary={option.description}
              secondaryTypographyProps={{ variant: "caption" }}
            />
            {option.count !== undefined ? <Badge count={option.count} /> : null}
          </MenuItem>
        ))}
      </Menu>
    </>
  );
}
