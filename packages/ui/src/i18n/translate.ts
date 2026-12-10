import { interpolate } from "./interpolate";
import { DEFAULT_LOCALE, isLocale, type Locale } from "./locales";
import { de } from "./messages/de";
import { en } from "./messages/en";
import type { MessageKey, Messages, TranslateVars } from "./types";

export const catalogs: Record<Locale, Messages> = { en, de };

export type MessageOverlay = Partial<Record<string, Record<string, string>>>;

export interface TranslateOptions {
  locale?: string;
  /** Flat English/white-label overrides (`config.labels`). */
  labels?: Partial<Record<string, string>>;
  /** Per-locale verse overlays (`config.i18n`). */
  messages?: MessageOverlay;
  vars?: TranslateVars;
}

function isMessageKey(key: string): key is MessageKey {
  return Object.prototype.hasOwnProperty.call(catalogs.en, key);
}

function catalogValue(key: string, locale: Locale): string | undefined {
  if (!isMessageKey(key)) return undefined;
  return catalogs[locale][key];
}

/**
 * Resolve a chrome/app string:
 * locale overlay → English labels (English only) → locale catalog →
 * English overlay → English labels → English catalog → key.
 *
 * English `config.labels` therefore white-label the default locale without
 * blocking a translated catalog, and `config.i18n` can still override either.
 */
export function translate(key: string, options: TranslateOptions = {}): string {
  const locale = isLocale(options.locale) ? options.locale : DEFAULT_LOCALE;
  const raw =
    options.messages?.[locale]?.[key] ||
    (locale === DEFAULT_LOCALE ? options.labels?.[key] : undefined) ||
    catalogValue(key, locale) ||
    options.messages?.[DEFAULT_LOCALE]?.[key] ||
    options.labels?.[key] ||
    catalogValue(key, DEFAULT_LOCALE) ||
    key;
  return interpolate(raw, options.vars);
}

/** Use a translated value, or `fallback` when the key is missing from every catalog. */
export function translateOrFallback(
  key: string,
  fallback: string,
  options: TranslateOptions = {},
): string {
  const value = translate(key, options);
  return value === key ? fallback : value;
}
