import { describe, it, expect } from "vitest";
import {
  ItemConnectionsList,
  LoadingIndicator,
  LocaleSwitcher,
  LOCALES,
  collectItemConnections,
  matchesQueryByFields,
  translate,
} from "./index";

// Lightweight smoke test (no DOM renderer wired up yet): assert the public
// component export resolves to a callable React component.
describe("@ontoverse/ui exports", () => {
  it("exports LoadingIndicator as a component function", () => {
    expect(typeof LoadingIndicator).toBe("function");
    expect(typeof ItemConnectionsList).toBe("function");
    expect(typeof collectItemConnections).toBe("function");
    expect(typeof matchesQueryByFields).toBe("function");
  });

  it("exports the locale helpers", () => {
    expect(typeof LocaleSwitcher).toBe("function");
    expect(typeof translate).toBe("function");
    expect(LOCALES).toEqual(["en", "de"]);
  });
});
