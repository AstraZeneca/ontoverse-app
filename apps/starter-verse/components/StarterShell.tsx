"use client";

import type { ReactNode } from "react";
import Box from "@mui/material/Box";
import CssBaseline from "@mui/material/CssBaseline";
import Typography from "@mui/material/Typography";
import {
  AppBar,
  AppMainContainer,
  AppShellProvider,
  ConfigPanel,
  ConnectModal,
  DetailsPanel,
  Filter,
  RightDrawer,
  useAppShell,
  useOntoverseConfig,
} from "@ontoverse/ui";

/** A tiny, config-driven brand mark for the top-left of the app bar. */
function BrandLogo() {
  const config = useOntoverseConfig();
  return (
    <Typography variant="h6" sx={{ fontWeight: 700, letterSpacing: 0.5 }}>
      {config.brand?.primary ?? "Ontoverse"}
    </Typography>
  );
}

function StarterShellInner({
  children,
}: Readonly<{ children: (drawerOpen: boolean) => ReactNode }>) {
  const shell = useAppShell();

  return (
    <Box sx={{ display: "flex" }}>
      <CssBaseline />
      <AppBar left={<BrandLogo />} />

      <AppMainContainer>{children(shell.drawerOpen)}</AppMainContainer>

      {/* Generic filter + details — no domain adapters, all defaults. */}
      <RightDrawer
        top={<Filter />}
        bottom={
          <DetailsPanel
            emptyState={
              <Typography variant="body2" color="text.secondary" sx={{ p: 2 }}>
                Select an item, a collection, or a connection to see details.
              </Typography>
            }
          />
        }
      />

      <ConnectModal />

      {/* Config surfaces stay hidden unless the URL has ?config=true. */}
      <ConfigPanel
        open={shell.configPanelOpen}
        onClose={shell.closeConfigPanel}
        subtitle="Config: MEDIUM"
      />
    </Box>
  );
}

export default function StarterShell({
  children,
}: Readonly<{ children: (drawerOpen: boolean) => ReactNode }>) {
  return (
    <AppShellProvider>
      <StarterShellInner>{children}</StarterShellInner>
    </AppShellProvider>
  );
}
