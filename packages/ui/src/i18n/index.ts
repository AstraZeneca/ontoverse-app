export { LOCALES, DEFAULT_LOCALE, LOCALE_NATIVE_NAMES, isLocale } from "./locales";
export type { Locale } from "./locales";
export { interpolate } from "./interpolate";
export { translate, translateOrFallback } from "./translate";
export type { MessageOverlay } from "./translate";
export { catalogs } from "./translate";
export { LocaleProvider, useLocale, useT } from "./LocaleContext";
export { LocaleSwitcher } from "./LocaleSwitcher";
export { LocaleFlag } from "./LocaleFlag";
export { useConnectionText } from "./connectionText";
export {
  ZOOM_GROUP_MESSAGE_KEYS,
  translateZoomMarkerLabel,
} from "./zoomLabels";
export type { MessageKey, Messages, TranslateFn, TranslateVars } from "./types";
