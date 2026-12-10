"use client";

import { Children } from "react";
import Autocomplete from "@mui/material/Autocomplete";
import Box from "@mui/material/Box";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import WorkspacesOutlinedIcon from "@mui/icons-material/WorkspacesOutlined";
import PersonOutlineIcon from "@mui/icons-material/PersonOutline";
import { resolveMuiIcon } from "../lib/resolveMuiIcon";
import {
  connectableFilterOptions,
  type ConnectableOption,
} from "./useConnectableNodes";

const WorkspacesOutlined = resolveMuiIcon(WorkspacesOutlinedIcon);
const PersonOutline = resolveMuiIcon(PersonOutlineIcon);

export interface ConnectableNodePickerProps {
  label: string;
  placeholder?: string;
  options: ConnectableOption[];
  value: ConnectableOption | null;
  onChange: (value: ConnectableOption | null) => void;
  /** Group headings are only meaningful when there is more than one kind. */
  grouped?: boolean;
}

/**
 * The From/To picker shared by the connect dialog and the connection editor.
 *
 * Every option is rendered as name + hierarchy path with a per-kind icon: names
 * alone are frequently ambiguous (many identically-named departments, possible
 * namesakes), and the icon makes an option's kind readable without relying on
 * the reader having scrolled past the group heading.
 */
export function ConnectableNodePicker({
  label,
  placeholder,
  options,
  value,
  onChange,
  grouped = false,
}: Readonly<ConnectableNodePickerProps>) {
  return (
    <Autocomplete
      options={options}
      value={value}
      onChange={(_, next) => onChange(next)}
      getOptionLabel={(option) => option.label}
      getOptionKey={(option) => `key${option.id}`}
      filterOptions={connectableFilterOptions}
      isOptionEqualToValue={(a, b) => a.id === b.id}
      // Two-line options need more room than the (often narrow) input. MUI sizes
      // the popup to the input, so widen it to a floor without unanchoring it.
      slotProps={{
        popper: {
          placement: "bottom-start",
          sx: { minWidth: "min(360px, 92vw)" },
        },
      }}
      groupBy={grouped ? (option) => option.group : undefined}
      renderGroup={
        grouped
          ? (params) => (
              <li key={params.key}>
                <Box
                  sx={{
                    position: "sticky",
                    top: -8,
                    zIndex: 1,
                    px: 2,
                    py: 0.75,
                    bgcolor: "background.paper",
                    borderBottom: "1px solid",
                    borderColor: "divider",
                  }}
                >
                  <Typography
                    variant="caption"
                    sx={{ fontWeight: 700, color: "text.secondary" }}
                  >
                    {/* Count what is actually listed, so it stays truthful while filtering. */}
                    {`${params.group} \u00b7 ${Children.count(params.children)}`}
                  </Typography>
                </Box>
                <Box component="ul" sx={{ p: 0, m: 0, listStyle: "none" }}>
                  {params.children}
                </Box>
              </li>
            )
          : undefined
      }
      renderOption={(props, option) => {
        const { key, ...liProps } = props as typeof props & { key?: string };
        const Icon = option.isCollection ? WorkspacesOutlined : PersonOutline;
        return (
          <Box
            component="li"
            key={key ?? option.id}
            {...liProps}
            sx={{ display: "flex", alignItems: "flex-start", gap: 1.25 }}
          >
            {Icon ? (
              <Icon
                fontSize="small"
                sx={{
                  mt: 0.25,
                  flex: "0 0 auto",
                  color: option.isCollection ? "primary.main" : "text.disabled",
                }}
              />
            ) : null}
            <Box sx={{ minWidth: 0 }}>
              <Typography variant="body2" sx={{ lineHeight: 1.35 }}>
                {option.label}
              </Typography>
              {option.context ? (
                <Typography
                  variant="caption"
                  color="text.secondary"
                  sx={{ display: "block", lineHeight: 1.3 }}
                >
                  {option.context}
                </Typography>
              ) : null}
            </Box>
          </Box>
        );
      }}
      renderInput={(params) => (
        <TextField {...params} label={label} placeholder={placeholder} size="small" />
      )}
    />
  );
}
