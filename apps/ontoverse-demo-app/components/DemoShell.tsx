"use client";

import { Suspense, useCallback, useEffect, useMemo } from "react";
import Box from "@mui/material/Box";
import CssBaseline from "@mui/material/CssBaseline";
import IconButton from "@mui/material/IconButton";
import Typography from "@mui/material/Typography";
import Check from "@mui/icons-material/Check";
import DoneAll from "@mui/icons-material/DoneAll";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  formatZoomScaleValue,
  setShowAllOnAllGraphs,
  useSelectStore,
} from "@ontoverse/core";
import {
  AppBar,
  AppMainContainer,
  AppShellProvider,
  DetailsPanel,
  Filter,
  OntoverseMap,
  RightDrawer,
  VisualisationStack,
  useAppShell,
  useOntoverseContext,
  type ZoomTransform,
} from "@ontoverse/ui";
import Logo from "./Logo";

/**
 * Keeps the map's zoom position in the URL (`?x=&y=&k=`). Without x/y/k the zoom
 * is all zeros, which makes the map zoom to fit the whole graph on load.
 */
function useMapUrlSync() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const initialZoom = useMemo<ZoomTransform>(() => {
    const x = searchParams.get("x");
    const y = searchParams.get("y");
    const k = searchParams.get("k");
    return {
      x: x != null ? Number(x) : 0,
      y: y != null ? Number(y) : 0,
      k: k != null ? Number(k) : 0,
    };
  }, [searchParams]);

  const onZoomUrlUpdate = useCallback(
    (transform: ZoomTransform) => {
      const params = new URLSearchParams(searchParams.toString());
      params.set("x", transform.x.toString());
      params.set("y", transform.y.toString());
      params.set("k", formatZoomScaleValue(transform.k));
      router.replace(`${pathname}?${params.toString()}`);
    },
    [searchParams, router, pathname],
  );

  return { initialZoom, onZoomUrlUpdate };
}

/**
 * The package starts every graph in "connected nodes only" mode, which hides
 * every node of a graph without custom connections (like this demo's). Show the
 * whole graph. Rendered after the map so that, once graph data arrives, its frame
 * callback is queued behind the map's own graph build.
 */
function ShowAllNodes() {
  const { graphData } = useOntoverseContext();
  useEffect(() => {
    if (!graphData?.nodes?.length) return;
    const frame = requestAnimationFrame(() => setShowAllOnAllGraphs(true));
    return () => cancelAnimationFrame(frame);
  }, [graphData]);
  return null;
}

function Graph({ drawerOpen }: Readonly<{ drawerOpen: boolean }>) {
  const urlSync = useMapUrlSync();
  return (
    <>
      <VisualisationStack defaultActiveId="ontoverse-map" drawerOpen={drawerOpen}>
        <OntoverseMap id="ontoverse-map" label="Graph" supportsZoomControls {...urlSync} />
      </VisualisationStack>
      <ShowAllNodes />
    </>
  );
}

function SelectModeIndicator() {
  const multiSelect = useSelectStore((state) => state.multiSelect);
  return (
    <IconButton color="inherit" aria-label="select mode">
      {multiSelect ? <DoneAll /> : <Check />}
    </IconButton>
  );
}

function DemoShellInner() {
  const shell = useAppShell();
  return (
    <Box sx={{ display: "flex" }}>
      <CssBaseline />
      <AppBar left={<Logo />} right={<SelectModeIndicator />} showLocaleSwitch={false} />
      <AppMainContainer>
        <Suspense fallback={<Typography>Loading graph...</Typography>}>
          <Graph drawerOpen={shell.drawerOpen} />
        </Suspense>
      </AppMainContainer>
      <RightDrawer top={<Filter />} bottom={<DetailsPanel />} />
    </Box>
  );
}

export default function DemoShell() {
  return (
    <AppShellProvider>
      <DemoShellInner />
    </AppShellProvider>
  );
}
