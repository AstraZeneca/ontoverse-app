"use client";

import Box from "@mui/material/Box";
import { useT } from "../i18n/LocaleContext";

export interface FilterIndicatorProps {
  filteredItemsCount: number;
  totalItemsCount: number;
}

/** Thin divider showing "N of M" filtered/total items. */
export function FilterIndicator({
  filteredItemsCount,
  totalItemsCount,
}: Readonly<FilterIndicatorProps>) {
  const t = useT();
  return (
    <Box
      sx={{
        height: "1px",
        margin: "10px 0",
        display: "flex",
        position: "relative",
        flexDirection: "column",
        backgroundImage: "linear-gradient(to right, #fff, #8f8f8f, #fff)",
      }}
    >
      <Box
        sx={{
          top: "-6px",
          flex: "0 auto",
          padding: "0 5px",
          position: "absolute",
          fontSize: "10px",
          alignSelf: "center",
          background: "#fff",
        }}
      >
        {t("filterCountOf", {
          filtered: filteredItemsCount,
          total: totalItemsCount,
        })}
      </Box>
    </Box>
  );
}
