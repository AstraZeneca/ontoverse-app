"use client";

import { useMemo } from "react";
import type { ResolvedConnectionType } from "@ontoverse/core";
import { useT } from "./LocaleContext";

function connectionKey(id: string, field: "label" | "description" | "visibility"): string {
  return `connection.${id}.${field}`;
}

/**
 * Localized connection-type copy. Falls back to the config string when the
 * verse has not registered an overlay key.
 */
export function useConnectionText() {
  const t = useT();
  return useMemo(() => {
    const pick = (key: string, fallback: string) => {
      const value = t(key);
      return value === key ? fallback : value;
    };

    return {
      label: (id: string, fallback: string) => pick(connectionKey(id, "label"), fallback),
      description: (id: string, fallback = "") =>
        pick(connectionKey(id, "description"), fallback),
      visibility: (id: string, fallback = "") =>
        pick(connectionKey(id, "visibility"), fallback),
      of: (resolved: ResolvedConnectionType | undefined) => {
        if (!resolved) return { label: "", description: "", visibility: "" };
        return {
          label: pick(connectionKey(resolved.id, "label"), resolved.type.label),
          description: pick(
            connectionKey(resolved.id, "description"),
            resolved.type.description ?? "",
          ),
          visibility: pick(
            connectionKey(resolved.id, "visibility"),
            resolved.type.visibilityFilter?.label ?? "",
          ),
        };
      },
    };
  }, [t]);
}
