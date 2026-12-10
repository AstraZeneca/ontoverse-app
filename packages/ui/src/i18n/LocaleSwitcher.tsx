"use client";

import Box from "@mui/material/Box";
import ListItemIcon from "@mui/material/ListItemIcon";
import ListItemText from "@mui/material/ListItemText";
import MenuItem from "@mui/material/MenuItem";
import Select from "@mui/material/Select";
import { isLocale, LOCALE_NATIVE_NAMES, type Locale } from "./locales";
import { LocaleFlag } from "./LocaleFlag";
import { useLocale, useT } from "./LocaleContext";

function FlagBox({ locale }: Readonly<{ locale: Locale }>) {
  return (
    <Box
      component="span"
      sx={{ display: "inline-flex", borderRadius: "3px", overflow: "hidden", lineHeight: 0 }}
    >
      <LocaleFlag locale={locale} />
    </Box>
  );
}

/** Top-bar language dropdown: the current flag, opening a list of flags. */
export function LocaleSwitcher() {
  const { locale, setLocale, locales } = useLocale();
  const t = useT();

  return (
    <Select
      value={locale}
      onChange={(event) => {
        if (isLocale(event.target.value)) setLocale(event.target.value);
      }}
      renderValue={(value) => (isLocale(value) ? <FlagBox locale={value} /> : null)}
      variant="standard"
      disableUnderline
      IconComponent={() => null}
      inputProps={{ "aria-label": t("localeSwitcherLabel") }}
      title={LOCALE_NATIVE_NAMES[locale]}
      sx={{
        color: "inherit",
        "& .MuiSelect-select": {
          display: "flex",
          alignItems: "center",
          py: 0.5,
          pr: "0 !important",
        },
      }}
    >
      {locales.map((code) => (
        <MenuItem key={code} value={code} lang={code} dense>
          <ListItemIcon sx={{ minWidth: 36 }}>
            <FlagBox locale={code} />
          </ListItemIcon>
          <ListItemText primary={LOCALE_NATIVE_NAMES[code]} />
        </MenuItem>
      ))}
    </Select>
  );
}
