"use client";

import Box from "@mui/material/Box";
import FormControl from "@mui/material/FormControl";
import InputLabel from "@mui/material/InputLabel";
import ListItemIcon from "@mui/material/ListItemIcon";
import MenuItem from "@mui/material/MenuItem";
import Select, { type SelectChangeEvent } from "@mui/material/Select";
import Typography from "@mui/material/Typography";
import { useT } from "../i18n/LocaleContext";
import type { SortOption } from "./filterTypes";

const DIRECTION_GLYPH = { asc: "\u2191", desc: "\u2193" } as const;

export interface SortDropdownProps {
  options: SortOption[];
  valueId: string;
  onChange: (optionId: string) => void;
  label?: string;
}

/** Sort selector; the app supplies the available options. */
export function SortDropdown({
  options,
  valueId,
  onChange,
  label,
}: Readonly<SortDropdownProps>) {
  const t = useT();
  const resolvedLabel = label ?? t("filterSortBy");
  const selected = options.find((o) => o.id === valueId) ?? options[0];

  const handleChange = (event: SelectChangeEvent) => onChange(event.target.value);

  return (
    <FormControl variant="outlined" size="small" sx={{ height: 40 }}>
      <InputLabel id="ontoverse-sort-dropdown-label">{resolvedLabel}</InputLabel>
      <Select
        labelId="ontoverse-sort-dropdown-label"
        label={resolvedLabel}
        value={selected?.id ?? ""}
        onChange={handleChange}
        renderValue={() =>
          selected ? (
            <Box sx={{ display: "flex", alignItems: "center", mb: "-2px" }}>
              {selected.icon}
              <Box sx={{ mt: "2px" }}>{DIRECTION_GLYPH[selected.direction]}</Box>
            </Box>
          ) : null
        }
      >
        {options.map((option) => (
          <MenuItem value={option.id} key={option.id} sx={{ fontSize: "0.8rem" }}>
            <ListItemIcon>
              <Box display="flex" alignItems="center">
                {option.icon}
                {DIRECTION_GLYPH[option.direction]}
              </Box>
            </ListItemIcon>
            <Typography variant="inherit" noWrap>
              {option.label}
            </Typography>
          </MenuItem>
        ))}
      </Select>
    </FormControl>
  );
}
