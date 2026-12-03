import type { en } from "./messages/en";

export type MessageKey = keyof typeof en;
export type Messages = Record<MessageKey, string>;

export type TranslateVars = Record<string, string | number>;

export type TranslateFn = (key: string, vars?: TranslateVars) => string;
