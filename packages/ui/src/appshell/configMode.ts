"use client";

import { useEffect, useState } from "react";

/**
 * Read the intentional `?config=true` gate from a URL search string. Config
 * surfaces (the settings/config panel + its toggle) stay hidden unless this is
 * present — a deliberate, opt-in editor mode. Pure so it is unit-testable.
 */
export function readConfigFlagFromSearch(search: string): boolean {
  try {
    return new URLSearchParams(search).get("config") === "true";
  } catch {
    return false;
  }
}

/**
 * Client-side hook returning whether `?config=true` is in the current URL.
 * Starts false (SSR-safe) and resolves after mount.
 */
export function useConfigQueryFlag(): boolean {
  const [flag, setFlag] = useState(false);
  useEffect(() => {
    if (typeof window === "undefined") return;
    setFlag(readConfigFlagFromSearch(window.location.search));
  }, []);
  return flag;
}
