"use client";

import type { ReactNode } from "react";
import Box from "@mui/material/Box";
import Chip from "@mui/material/Chip";
import IconButton from "@mui/material/IconButton";
import InputAdornment from "@mui/material/InputAdornment";
import TextField from "@mui/material/TextField";
import SearchIcon from "@mui/icons-material/Search";
import { resolveMuiIcon } from "../lib/resolveMuiIcon";
import { useT } from "../i18n/LocaleContext";

const Search = resolveMuiIcon(SearchIcon);

export interface SearchFilterChip {
  label: string;
  onRemove: () => void;
}

export interface SearchFieldProps {
  value: string;
  onChange: (query: string) => void;
  onSubmit?: () => void;
  label?: string;
  placeholder?: string;
  /** Optional chip shown inside the field (e.g. an active collection filter). */
  filterChip?: SearchFilterChip;
  /** Extra controls rendered after the search button (export, show-selected, etc.). */
  children?: ReactNode;
}

/** Domain-neutral search input with an optional active-filter chip and trailing actions. */
export function SearchField({
  value,
  onChange,
  onSubmit,
  label = "",
  placeholder,
  filterChip,
  children,
}: Readonly<SearchFieldProps>) {
  const t = useT();
  const resolvedPlaceholder = placeholder ?? t("filterSearchPlaceholder");
  return (
    <Box
      component="form"
      sx={{ display: "flex", padding: "0 0 4px 4px" }}
      noValidate
      autoComplete="off"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit?.();
      }}
    >
      <TextField
        sx={{
          flex: 1,
          minWidth: 0,
          "& .MuiInputBase-root": { minWidth: 0, alignItems: "center", flexWrap: "nowrap" },
          "& .MuiInputBase-input": { minWidth: 48, flex: 1 },
        }}
        color="primary"
        size="small"
        label={label}
        placeholder={resolvedPlaceholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        InputProps={{
          startAdornment: filterChip ? (
            <InputAdornment
              position="start"
              sx={{ maxWidth: 120, minWidth: 0, mr: 0.5, height: "auto", maxHeight: "none", alignSelf: "center" }}
            >
              <Chip
                size="small"
                color="secondary"
                label={filterChip.label}
                title={filterChip.label}
                onDelete={filterChip.onRemove}
                sx={{
                  maxWidth: "100%",
                  minWidth: 0,
                  height: 24,
                  "& .MuiChip-label": {
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                  },
                }}
              />
            </InputAdornment>
          ) : undefined,
        }}
      />
      <IconButton type="submit" aria-label={t("filterSearchAriaLabel")} color="primary">
        {Search ? <Search /> : null}
      </IconButton>
      {children}
    </Box>
  );
}
