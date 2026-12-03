import { describe, expect, it } from "vitest";
import { ringFromSegmentRects } from "./labelVisibilityRing";

const RECTS = {
  items: { left: 10, right: 50 },
  all: { left: 50, right: 136 },
  collections: { left: 136, right: 180 },
};
const TRACK_LEFT = 8;

describe("ringFromSegmentRects", () => {
  it("hugs the items segment", () => {
    expect(ringFromSegmentRects("items", RECTS, TRACK_LEFT)).toEqual({
      left: 2,
      width: 40,
    });
  });

  it("hugs the collections segment", () => {
    expect(ringFromSegmentRects("collections", RECTS, TRACK_LEFT)).toEqual({
      left: 128,
      width: 44,
    });
  });

  it("spans items through collections when showing all labels", () => {
    expect(ringFromSegmentRects("all", RECTS, TRACK_LEFT)).toEqual({
      left: 2,
      width: 170,
    });
  });
});
