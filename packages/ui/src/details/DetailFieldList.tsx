"use client";

import Box from "@mui/material/Box";
import Link from "@mui/material/Link";
import Typography from "@mui/material/Typography";
import type { ReactNode } from "react";

export interface DetailField {
  label: string;
  value: ReactNode;
}

function renderValue(value: ReactNode): ReactNode {
  if (typeof value === "string" && /^https?:\/\//i.test(value)) {
    return (
      <Link href={value} target="_blank" rel="noopener noreferrer" variant="body2">
        {value}
      </Link>
    );
  }
  return value;
}

/** Definition-list rendering of label/value pairs (empty values are dropped). */
export function DetailFieldList({ fields }: Readonly<{ fields: DetailField[] }>) {
  const visible = fields.filter(
    (f) => f.value != null && f.value !== "" && f.value !== false,
  );
  if (!visible.length) return null;

  return (
    <Box component="dl" sx={{ m: 0 }}>
      {visible.map(({ label, value }) => (
        <Box
          key={label}
          sx={{
            display: "grid",
            gridTemplateColumns: "minmax(72px, 38%) 1fr",
            columnGap: 1.5,
            alignItems: "baseline",
            py: 0.85,
            borderBottom: "1px solid",
            borderColor: "divider",
            "&:last-of-type": { borderBottom: "none" },
          }}
        >
          <Typography component="dt" variant="caption" color="text.secondary" sx={{ fontWeight: 600, m: 0 }}>
            {label}
          </Typography>
          <Typography component="dd" variant="body2" sx={{ m: 0, wordBreak: "break-word" }}>
            {renderValue(value)}
          </Typography>
        </Box>
      ))}
    </Box>
  );
}
