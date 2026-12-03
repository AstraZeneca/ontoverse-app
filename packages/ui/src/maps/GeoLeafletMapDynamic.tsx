"use client";

import { useEffect, useState, type ComponentType } from "react";
import { CircularProgress, Box, Typography } from "@mui/material";
import { useT } from "../i18n/LocaleContext";
import type { GeoLeafletMapProps } from "./GeoLeafletMap";

function MapLoading() {
  const t = useT();
  return (
    <Box
      sx={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        height: "100%",
        minHeight: 320,
        gap: 1,
        bgcolor: "rgba(0,56,101,0.06)",
      }}
    >
      <CircularProgress size={28} />
      <Typography variant="body2" color="text.secondary">
        {t("loadingMap")}
      </Typography>
    </Box>
  );
}

export default function GeoLeafletMapDynamic(props: GeoLeafletMapProps) {
  const [MapComponent, setMapComponent] =
    useState<ComponentType<GeoLeafletMapProps> | null>(null);

  useEffect(() => {
    let cancelled = false;
    import("./GeoLeafletMap").then((mod) => {
      if (!cancelled) setMapComponent(() => mod.default);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  if (!MapComponent) return <MapLoading />;
  return <MapComponent {...props} />;
}
