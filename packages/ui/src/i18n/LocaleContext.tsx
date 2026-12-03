"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { createTheme, ThemeProvider, useTheme } from "@mui/material/styles";
import { deDE, enUS } from "@mui/material/locale";
import type { Localization } from "@mui/material/locale";
import type { MessagesConfig } from "@ontoverse/core";
import { LOCALES, type Locale } from "./locales";
import {
  getLocaleSnapshot,
  getServerLocaleSnapshot,
  setStoredLocale,
  subscribeLocale,
} from "./localeStore";
import { translate } from "./translate";
import type { MessageOverlay } from "./translate";
import type { TranslateFn, TranslateVars } from "./types";

const MUI_LOCALES: Record<Locale, Localization> = {
  en: enUS,
  de: deDE,
};

export interface LocaleContextValue {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  labels?: MessagesConfig;
  messages?: MessageOverlay;
  t: TranslateFn;
}

const LocaleContext = createContext<LocaleContextValue | null>(null);

function MuiLocaleTheme({
  locale,
  children,
}: Readonly<{ locale: Locale; children: ReactNode }>) {
  const theme = useTheme();
  const localized = useMemo(
    () => createTheme(theme, MUI_LOCALES[locale]),
    [theme, locale],
  );
  return <ThemeProvider theme={localized}>{children}</ThemeProvider>;
}

export interface LocaleProviderProps {
  children: ReactNode;
  /** Per-verse white-label overrides (`config.labels`). */
  labels?: MessagesConfig;
  /** Per-locale verse overlays (`config.i18n`). */
  messages?: MessageOverlay;
}

export function LocaleProvider({
  children,
  labels,
  messages,
}: Readonly<LocaleProviderProps>) {
  const locale = useSyncExternalStore(
    subscribeLocale,
    getLocaleSnapshot,
    getServerLocaleSnapshot,
  );

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  const t = useCallback<TranslateFn>(
    (key, vars?: TranslateVars) => translate(key, { locale, labels, messages, vars }),
    [locale, labels, messages],
  );

  const value = useMemo<LocaleContextValue>(
    () => ({ locale, setLocale: setStoredLocale, labels, messages, t }),
    [locale, labels, messages, t],
  );

  return (
    <LocaleContext.Provider value={value}>
      <MuiLocaleTheme locale={locale}>{children}</MuiLocaleTheme>
    </LocaleContext.Provider>
  );
}

export function useLocale(): {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  locales: readonly Locale[];
} {
  const ctx = useContext(LocaleContext);
  return {
    locale: ctx?.locale ?? getServerLocaleSnapshot(),
    setLocale: ctx?.setLocale ?? setStoredLocale,
    locales: LOCALES,
  };
}

export function useT(): TranslateFn {
  const ctx = useContext(LocaleContext);
  const locale = ctx?.locale ?? getServerLocaleSnapshot();
  const labels = ctx?.labels;
  const messages = ctx?.messages;
  return useCallback(
    (key, vars?: TranslateVars) => translate(key, { locale, labels, messages, vars }),
    [locale, labels, messages],
  );
}
