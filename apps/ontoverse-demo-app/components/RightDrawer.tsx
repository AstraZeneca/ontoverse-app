import { useTheme } from "@mui/material/styles";
import Box from "@mui/material/Box";
import Drawer from "@mui/material/Drawer";
import Toolbar from "@mui/material/Toolbar";
import CssBaseline from "@mui/material/CssBaseline";
import Typography from "@mui/material/Typography";
import Divider from "@mui/material/Divider";
import IconButton from "@mui/material/IconButton";
import ChevronLeftIcon from "@mui/icons-material/ChevronLeft";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import GraphContainer from "./graphs/GraphContainer";
import ZoomSlider from "./ZoomSlider";
import { More, DoneAll, Check } from "@mui/icons-material";
import AppTopBar from "./layout/AppTopBar";
import MainContainer from "./layout/MainContainer";
import DrawerHeader, { DRAWER_WIDTH } from "./layout/DrawerHeader";
import Logo from "./Logo";
import { AppItemNode, AppBranchNode } from "@/lib/items/app-types";
import { NodeKind } from "@/model/GraphDataModel";
import { useEffect, useState, Suspense } from "react";
import { useSelection } from "@/lib/state/SelectionProvider";
import { useSelectStore } from "@/model/store/useSelection";
import DraggablePanels from "./DraggablePanels";

export default function RightDrawer() {
  const theme = useTheme();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const { state: nodesSelection } = useSelection();
  const { lastSelectedNodeData, clonesSelection } = nodesSelection;
  const multiSelect = useSelectStore((state) => state.multiSelect);

  const handleDrawerOpen = () => {
    setDrawerOpen(true);
  };

  const handleDrawerClose = () => {
    setDrawerOpen(false);
  };

  useEffect(() => {
    if (!drawerOpen && lastSelectedNodeData !== undefined) {
      setDrawerOpen(true);
    }
  }, [nodesSelection.lastSelectedNodeData]);

  return (
    <Box sx={{ display: "flex" }}>
      <CssBaseline />
      <AppTopBar position="fixed" open={drawerOpen}>
        <Toolbar>
          <Logo />
          <Typography variant="h6" noWrap sx={{ flexGrow: 1 }} component="div" />
          <IconButton color="inherit" aria-label="select mode">
            {multiSelect ? <DoneAll /> : <Check />}
          </IconButton>
          <IconButton
            color="inherit"
            aria-label="open drawer"
            edge="end"
            onClick={handleDrawerOpen}
            sx={{ ...(drawerOpen && { display: "none" }) }}
          >
            <More />
          </IconButton>
        </Toolbar>
      </AppTopBar>
      <MainContainer open={drawerOpen} sx={{ p: 0, minHeight: "100vh" }}>
        <DrawerHeader />
        <Suspense fallback={<Typography>Loading graph...</Typography>}>
          <GraphContainer />
        </Suspense>
        <Box
          sx={{
            position: "absolute",
            top: "100px",
            right: drawerOpen ? DRAWER_WIDTH + 20 + "px" : "20px",
          }}
        >
          <ZoomSlider />
        </Box>
      </MainContainer>
      <Drawer
        variant="persistent"
        anchor="right"
        open={drawerOpen}
        sx={{
          width: DRAWER_WIDTH,
          flexShrink: 0,
          "& .MuiDrawer-paper": {
            width: DRAWER_WIDTH,
            overflow: "unset",
          },
        }}
      >
        <DrawerHeader>
          <IconButton onClick={handleDrawerClose}>
            {theme.direction === "rtl" ? (
              <ChevronLeftIcon />
            ) : (
              <ChevronRightIcon />
            )}
          </IconButton>
        </DrawerHeader>
        <Divider />
        <DraggablePanels
          itemDetailsProps={
            lastSelectedNodeData &&
            lastSelectedNodeData.data?.id > 0 &&
            lastSelectedNodeData.data?.typeNumber !== NodeKind.Collection
              ? { d: lastSelectedNodeData.data as AppItemNode }
              : undefined
          }
          clonesSelection={clonesSelection as AppBranchNode[] | undefined}
        />
      </Drawer>
    </Box>
  );
}
