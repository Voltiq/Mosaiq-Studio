/*
 * Translation, as in Inq and Uplinq Studio. English is the language the
 * interface is written in; the English text is also the key.
 * `t("Scan {0}", path)` gives the text in the language in use, or the
 * English when a translation is missing. Placeholders are numbered:
 * t("{0} of {1}", 3, 12).
 *
 * The language is fixed when the app starts (from Settings, or from
 * Windows), because labels are also built once when the modules load.
 * Changing it in Settings applies at the next start.
 */

import { cs } from "./cs";
import { de } from "./de";
import { es } from "./es";
import { fr } from "./fr";
import { hu } from "./hu";
import { it } from "./it";
import { nl } from "./nl";
import { pl } from "./pl";
import { pt } from "./pt";
import { ptBR } from "./pt-BR";
import { ru } from "./ru";
import { sv } from "./sv";

export type Language = "en" | "de" | "es" | "fr" | "it" | "pl" | "cs" | "hu" | "nl" | "sv" | "ru" | "pt" | "pt-BR";
export type LanguageChoice = Language | "system";
export const LANGUAGES: Language[] = ["en", "de", "es", "fr", "it", "pl", "cs", "hu", "nl", "sv", "ru", "pt", "pt-BR"];

/** Each language in its own words, for the choice in Settings. */
export const LANGUAGE_NAMES: { code: Language; name: string }[] = [
  { code: "en", name: "English" },
  { code: "de", name: "Deutsch" },
  { code: "es", name: "Español" },
  { code: "fr", name: "Français" },
  { code: "it", name: "Italiano" },
  { code: "nl", name: "Nederlands" },
  { code: "pl", name: "Polski" },
  { code: "cs", name: "Čeština" },
  { code: "hu", name: "Magyar" },
  { code: "sv", name: "Svenska" },
  { code: "pt", name: "Português (Portugal)" },
  { code: "pt-BR", name: "Português (Brasil)" },
  { code: "ru", name: "Русский" },
];

/** Where the language choice is kept; read here directly so it's known before anything renders. */
const KEY = "mosaiq-studio.language";

export function languageChoice(): LanguageChoice {
  try {
    const saved = localStorage.getItem(KEY);
    if (LANGUAGES.includes(saved as Language)) return saved as Language;
  } catch {
    // Storage unavailable: follow Windows.
  }
  return "system";
}

export function saveLanguageChoice(choice: LanguageChoice) {
  try {
    if (choice === "system") localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, choice);
  } catch {
    // Not fatal: the choice just won't be remembered.
  }
}

function detect(): Language {
  const choice = languageChoice();
  if (choice !== "system") return choice;
  return fromLocale(typeof navigator === "undefined" ? "en" : navigator.language);
}

/** The language for a locale like "pt-BR", "de-AT" or "sv". */
export function fromLocale(tag: string): Language {
  const lower = tag.toLowerCase();
  if (lower.startsWith("pt")) return lower === "pt-br" ? "pt-BR" : "pt";
  const two = lower.slice(0, 2);
  return LANGUAGES.includes(two as Language) ? (two as Language) : "en";
}

let language: Language = detect();
const tables: Record<Language, Record<string, string>> = { en: {}, de, es, fr, it, pl, cs, hu, nl, sv, ru, pt, "pt-BR": ptBR };

if (typeof document !== "undefined") document.documentElement.lang = language;

export function currentLanguage(): Language {
  return language;
}

/** The locale dates and numbers are written in: the interface's, not whatever Windows is set to. */
export function locale(): string {
  return {
    en: "en-GB",
    de: "de-DE",
    es: "es-ES",
    fr: "fr-FR",
    it: "it-IT",
    pl: "pl-PL",
    cs: "cs-CZ",
    hu: "hu-HU",
    nl: "nl-NL",
    sv: "sv-SE",
    ru: "ru-RU",
    pt: "pt-PT",
    "pt-BR": "pt-BR",
  }[language];
}

/** For tests. */
export function setLanguage(l: Language) {
  language = l;
}

export function t(text: string, ...args: (string | number | null | undefined)[]): string {
  const found = tables[language][text] ?? text;
  return args.length ? found.replace(/\{(\d+)\}/g, (_, i) => String(args[Number(i)] ?? "")) : found;
}

/**
 * Text that comes from the Rust side (errors, cleanup categories). It is
 * written in English; sentences the table knows are shown translated, with
 * their numbers, paths and quoted names put back in. Unknown text stays English.
 */
export function te(text: string): string {
  if (language === "en" || !text) return text;
  const table = tables[language];
  const direct = table[text];
  if (direct) return direct;

  // "C:\ has no Recycle Bin" matches the key "{0} has no Recycle Bin": paths, sizes,
  // numbers and quoted names are placeholders.
  const args: string[] = [];
  const key = text.replace(/“[^”]*”|[A-Za-z]:\\[^\s,;)]*|\d+(?:[.,]\d+)?(?: (?:bytes|KB|MB|GB|TB|Ko|Mo|Go|To))?/g, (m) => {
    args.push(m);
    return `{${args.length - 1}}`;
  });
  const found = table[key];
  if (found) return found.replace(/\{(\d+)\}/g, (_, i) => args[Number(i)] ?? "");

  // Details from Windows at the end, "… (Access is denied. (os error 5))": the sentence
  // is translated, the details stay as they came.
  const colon = /^([^:]{3,}): (.+)$/s.exec(text);
  if (colon) {
    const head = table[`${colon[1]}: {0}`];
    if (head) return head.replace("{0}", colon[2]);
  }
  return text;
}
