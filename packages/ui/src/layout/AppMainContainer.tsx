"use client";

import { styled } from "@mui/material/styles";
import Toolbar from "@mui/material/Toolbar";
import type { ReactNode } from "react";
import { useAppShell } from "../appshell/AppShellContext";
import { DRAWER_WIDTH } from "./constants";

const Main = styled("main", {
  shouldForwardProp: (prop) => prop !== "open" && prop !== "drawerWidth",
})<{ open?: boolean; drawerWidth: number }>(({ theme, open, drawerWidth }) => ({
  flexGrow: 1,
  minWidth: 0,
  transition: theme.transitions.create("margin", {
    easing: theme.transitions.easing.sharp,
    duration: theme.transitions.duration.leavingScreen,
  }),
  marginRight: -drawerWidth,
  ...(open && {
    transition: theme.transitions.create("margin", {
      easing: theme.transitions.easing.easeOut,
      duration: theme.transitions.duration.enteringScreen,
    }),
    marginRight: 0,
  }),
}));

export interface AppMainContainerProps {
  children: ReactNode;
  /** Overrides the drawer-open state (defaults to the AppShell drawer state). */
  open?: boolean;
  drawerWidth?: number;
  /** Render the top-bar offset spacer so content sits below the fixed AppBar (default true). */
  offsetTopBar?: boolean;
}

/**
 * Content region that slides left to make room for the right drawer. Reads the
 * drawer state from the AppShell unless an explicit `open` is provided.
 */
export function AppMainContainer({
  children,
  open,
  drawerWidth = DRAWER_WIDTH,
  offsetTopBar = true,
}: Readonly<AppMainContainerProps>) {
  const shell = useAppShell();
  const isOpen = open ?? shell.drawerOpen;
  return (
    <Main open={isOpen} drawerWidth={drawerWidth}>
      {offsetTopBar ? <Toolbar /> : null}
      {children}
    </Main>
  );
}
