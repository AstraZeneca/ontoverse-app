"use client";

import Box from "@mui/material/Box";
import MenuItem from "@mui/material/MenuItem";
import TextField from "@mui/material/TextField";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import { alpha } from "@mui/material/styles";
import type { ResolvedConnectionType } from "@ontoverse/core";
import { useT } from "../i18n/LocaleContext";
import { useConnectionText } from "../i18n/connectionText";

/** Segmented control stays readable up to this many types; more uses a select. */
const SEGMENTED_MAX = 4;
/** Swatch / tint when a type has no `selectedColor`. */
const DEFAULT_SWATCH = "#2563eb";

export interface ConnectionTypePickerProps {
  types: ResolvedConnectionType[];
  value: string;
  onChange: (id: string) => void;
}

function swatchColor(resolved: ResolvedConnectionType): string {
  return resolved.type.selectedColor ?? DEFAULT_SWATCH;
}

function ColorSwatch({ color }: Readonly<{ color: string }>) {
  return (
    <Box
      component="span"
      sx={{
        width: 10,
        height: 10,
        borderRadius: "50%",
        bgcolor: color,
        flex: "0 0 auto",
      }}
    />
  );
}

/**
 * Connection-type control for the create and edit dialogs. Hidden when only
 * one type is eligible. Two to four types use a full-width segmented toggle
 * (same language as the direction row); more types fall back to a select. The
 * colour matches how the connection is drawn on the graph, and the selected
 * type's description sits under the control so the choice is explained in place.
 */
export function ConnectionTypePicker({
  types,
  value,
  onChange,
}: Readonly<ConnectionTypePickerProps>) {
  const t = useT();
  const conn = useConnectionText();
  if (types.length < 2) return null;

  const selected = types.find((resolved) => resolved.id === value);
  const selectedCopy = conn.of(selected);

  if (types.length > SEGMENTED_MAX) {
    return (
      <TextField
        select
        fullWidth
        size="small"
        label={t("connectionType")}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        helperText={selectedCopy.description || " "}
        sx={{ mt: 1, mb: 0.5 }}
        SelectProps={{
          // The closed field shows just the dot and the name; the descriptions
          // belong in the open list where there is room to read them.
          renderValue: () =>
            selected ? (
              <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                <ColorSwatch color={swatchColor(selected)} />
                {selectedCopy.label}
              </Box>
            ) : null,
        }}
      >
        {types.map((resolved) => {
          const copy = conn.of(resolved);
          return (
            <MenuItem
              key={resolved.id}
              value={resolved.id}
              sx={{ display: "block", py: 0.75 }}
            >
              <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                <ColorSwatch color={swatchColor(resolved)} />
                <Typography variant="body2" fontWeight={600}>
                  {copy.label}
                </Typography>
              </Box>
              {copy.description ? (
                <Typography
                  variant="caption"
                  color="text.secondary"
                  sx={{ display: "block", pl: 2.25, whiteSpace: "normal" }}
                >
                  {copy.description}
                </Typography>
              ) : null}
            </MenuItem>
          );
        })}
      </TextField>
    );
  }

  return (
    <Box sx={{ mt: 1, mb: 0.5 }}>
      <ToggleButtonGroup
        exclusive
        fullWidth
        size="small"
        value={value}
        onChange={(_, next: string | null) => next && onChange(next)}
        aria-label={t("connectionType")}
      >
        {types.map((resolved) => {
          const color = swatchColor(resolved);
          const isSelected = resolved.id === value;
          const copy = conn.of(resolved);
          return (
            <Tooltip key={resolved.id} title={copy.description}>
              <ToggleButton
                value={resolved.id}
                aria-label={copy.label}
                sx={{
                  gap: 0.75,
                  textTransform: "none",
                  fontWeight: isSelected ? 600 : 500,
                  "&.Mui-selected": {
                    bgcolor: alpha(color, 0.12),
                    borderColor: alpha(color, 0.5),
                    color,
                    "&:hover": { bgcolor: alpha(color, 0.18) },
                  },
                }}
              >
                <ColorSwatch color={color} />
                {copy.label}
              </ToggleButton>
            </Tooltip>
          );
        })}
      </ToggleButtonGroup>
      {selectedCopy.description ? (
        <Typography
          variant="caption"
          color="text.secondary"
          sx={{ display: "block", mt: 0.5 }}
        >
          {selectedCopy.description}
        </Typography>
      ) : null}
    </Box>
  );
}
