"use client";

import { useId, type JSX } from "react";
import type { Locale } from "./locales";

interface FlagProps {
  width: number;
  height: number;
}

function UnitedKingdomFlag({ width, height }: Readonly<FlagProps>) {
  // Clip-path ids must be unique per instance or every flag on the page shares one.
  const id = useId();
  const outline = `${id}-outline`;
  const saltire = `${id}-saltire`;
  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 60 30"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <clipPath id={outline}>
        <path d="M0,0 v30 h60 v-30 z" />
      </clipPath>
      <clipPath id={saltire}>
        <path d="M30,15 h30 v15 z v15 h-30 z h-30 v-15 z v-15 h30 z" />
      </clipPath>
      <g clipPath={`url(#${outline})`}>
        <path d="M0,0 v30 h60 v-30 z" fill="#012169" />
        <path d="M0,0 L60,30 M60,0 L0,30" stroke="#fff" strokeWidth="6" />
        <path
          d="M0,0 L60,30 M60,0 L0,30"
          clipPath={`url(#${saltire})`}
          stroke="#C8102E"
          strokeWidth="4"
        />
        <path d="M30,0 v30 M0,15 h60" stroke="#fff" strokeWidth="10" />
        <path d="M30,0 v30 M0,15 h60" stroke="#C8102E" strokeWidth="6" />
      </g>
    </svg>
  );
}

function EuropeFlag({ width, height }: Readonly<FlagProps>) {
  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 5 3"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <rect width="5" height="1" y="0" fill="#000" />
      <rect width="5" height="1" y="1" fill="#DD0000" />
      <rect width="5" height="1" y="2" fill="#FFCE00" />
    </svg>
  );
}

const FLAGS: Record<Locale, (props: FlagProps) => JSX.Element> = {
  en: UnitedKingdomFlag,
  de: EuropeFlag,
};

/** Country flag for a locale, cropped to a uniform 3:2 box. */
export function LocaleFlag({
  locale,
  width = 24,
}: Readonly<{ locale: Locale; width?: number }>) {
  const Flag = FLAGS[locale];
  return <Flag width={width} height={Math.round((width * 2) / 3)} />;
}
