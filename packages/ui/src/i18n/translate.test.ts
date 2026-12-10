import { describe, expect, it } from "vitest";
import { interpolate } from "./interpolate";
import { catalogs, translate } from "./translate";
import { LOCALES } from "./locales";
import { en } from "./messages/en";
import { translateZoomMarkerLabel } from "./zoomLabels";

describe("interpolate", () => {
  it("replaces named placeholders", () => {
    expect(interpolate("Hello {name}", { name: "Ada" })).toBe("Hello Ada");
  });

  it("leaves unknown placeholders intact", () => {
    expect(interpolate("Hello {name}", {})).toBe("Hello {name}");
  });

  it("returns the template when no vars are given", () => {
    expect(interpolate("Hello {name}")).toBe("Hello {name}");
  });
});

describe("translate", () => {
  it("returns English by default", () => {
    expect(translate("cancel")).toBe("Cancel");
  });

  it("returns the German catalog for de", () => {
    expect(translate("cancel", { locale: "de" })).toBe("Abbrechen");
  });

  it("falls back to English for an unknown locale", () => {
    expect(translate("cancel", { locale: "fr" })).toBe("Cancel");
  });

  it("uses English config.labels instead of the English catalog", () => {
    expect(
      translate("labelVisibilityItems", {
        locale: "en",
        labels: { labelVisibilityItems: "People" },
      }),
    ).toBe("People");
  });

  it("keeps the German catalog when only English labels are set", () => {
    expect(
      translate("labelVisibilityItems", {
        locale: "de",
        labels: { labelVisibilityItems: "People" },
      }),
    ).toBe("Nur Elemente");
  });

  it("prefers a locale overlay over the catalog and labels", () => {
    expect(
      translate("connectModalTitle", {
        locale: "de",
        labels: { connectModalTitle: "Create a connection" },
        messages: {
          de: { connectModalTitle: "Verbindung erstellen" },
        },
      }),
    ).toBe("Verbindung erstellen");
  });

  it("uses a verse overlay for keys that are not in the catalog", () => {
    expect(
      translate("connection.REFERS_TO.label", {
        locale: "de",
        messages: {
          de: { "connection.REFERS_TO.label": "Verweist auf" },
        },
      }),
    ).toBe("Verweist auf");
  });

  it("interpolates vars after resolving the string", () => {
    expect(
      translate("filterCountOf", { locale: "de", vars: { filtered: 3, total: 10 } }),
    ).toBe("3 von 10");
  });

  it("has the same keys in every catalog", () => {
    const keys = Object.keys(en).sort();
    for (const locale of LOCALES) {
      expect(Object.keys(catalogs[locale]).sort()).toEqual(keys);
    }
  });
});

describe("translateZoomMarkerLabel", () => {
  const t = (key: Parameters<typeof translate>[0], vars?: Record<string, string | number>) =>
    translate(key, { locale: "de", vars });

  it("maps core marker ids onto catalog strings", () => {
    expect(
      translateZoomMarkerLabel(
        { id: "leaf-item-labels-min", label: "Item labels (author / year)", level: 1 },
        t,
        () => "1×",
      ),
    ).toBe("Elementbeschriftungen (Autor / Jahr)");
  });

  it("interpolates collection level and custom scale", () => {
    expect(
      translateZoomMarkerLabel(
        { id: "collection-L2-min", label: "Topic L2 labels", level: 2 },
        t,
        () => "2×",
      ),
    ).toBe("Thema E2 Beschriftungen");
    expect(
      translateZoomMarkerLabel(
        { id: "custom-1.5", label: "Custom navigation · 1.50×", level: 1.5 },
        t,
        () => "1.50×",
      ),
    ).toBe("Eigene Navigation · 1.50×");
  });
});
