import { beforeEach, describe, expect, it } from "vitest";
import { GRAPH_CONFIG } from "./GraphConfig";
import { GraphRuntime } from "./GraphRuntime";
import {
  captureIntoGraphRuntime,
  getActiveRuntime,
  runInGraphRuntime,
} from "./runtimeBridge";
import { useZoomStore } from "@/model/store/zoomStore";
import { useConnectionFilterStore } from "@/model/store/connectionFilterStore";

beforeEach(() => {
  useZoomStore.setState({ zoomLevel: 1, x: 0, y: 0, k: 1, smallNodesShown: false });
  useConnectionFilterStore.setState({
    showAll: false,
    connectedNodeIds: new Set<number>(),
    visibleCollectionIds: new Set<number>(),
  });
  GRAPH_CONFIG.showTopicCircles = false;
});

describe("runInGraphRuntime", () => {
  it("keeps zoom/config isolated per runtime and writes state back", () => {
    const rt1 = new GraphRuntime("g1");
    const rt2 = new GraphRuntime("g2");

    runInGraphRuntime(rt1, () => {
      GRAPH_CONFIG.showTopicCircles = true;
      useZoomStore.setState({ zoomLevel: 5 });
    });

    runInGraphRuntime(rt2, () => {
      GRAPH_CONFIG.showTopicCircles = false;
      useZoomStore.setState({ zoomLevel: 9 });
    });

    expect(rt1.zoomState.zoomLevel).toBe(5);
    expect(rt2.zoomState.zoomLevel).toBe(9);
    expect(rt1.config?.showTopicCircles).toBe(true);
    expect(rt2.config?.showTopicCircles).toBe(false);
  });

  it("hydrates the globals from the active runtime on entry", () => {
    const rt = new GraphRuntime("g");
    rt.zoomState = { ...rt.zoomState, zoomLevel: 7 };

    let observed = -1;
    runInGraphRuntime(rt, () => {
      observed = useZoomStore.getState().zoomLevel;
    });

    expect(observed).toBe(7);
  });

  it("restores the outer runtime after a nested pass", () => {
    const outer = new GraphRuntime("outer");
    const inner = new GraphRuntime("inner");
    outer.zoomState = { ...outer.zoomState, zoomLevel: 2 };
    inner.zoomState = { ...inner.zoomState, zoomLevel: 8 };

    let outerBefore = -1;
    let innerDuring = -1;
    let outerAfter = -1;

    runInGraphRuntime(outer, () => {
      outerBefore = useZoomStore.getState().zoomLevel;
      runInGraphRuntime(inner, () => {
        innerDuring = useZoomStore.getState().zoomLevel;
      });
      outerAfter = useZoomStore.getState().zoomLevel;
    });

    expect(outerBefore).toBe(2);
    expect(innerDuring).toBe(8);
    expect(outerAfter).toBe(2);
    expect(getActiveRuntime()).toBeNull();
  });

  it("preserves store actions after activation (partial merge)", () => {
    const rt = new GraphRuntime("g");
    runInGraphRuntime(rt, () => {
      useZoomStore.getState().setZoomLevel(3);
    });
    expect(typeof useZoomStore.getState().setZoomLevel).toBe("function");
    expect(rt.zoomState.zoomLevel).toBe(3);
  });

  it("captureIntoGraphRuntime snapshots the live globals", () => {
    const rt = new GraphRuntime("g");
    useZoomStore.setState({ zoomLevel: 42 });
    GRAPH_CONFIG.showTopicCircles = true;
    captureIntoGraphRuntime(rt);
    expect(rt.zoomState.zoomLevel).toBe(42);
    expect(rt.config?.showTopicCircles).toBe(true);
  });
});
