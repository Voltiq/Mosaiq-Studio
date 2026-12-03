import { execFileSync } from "node:child_process";
import { describe, expect, it } from "vitest";
import { cs } from "./cs";
import { de } from "./de";
import { es } from "./es";
import { fr } from "./fr";
import { hu } from "./hu";
import { fromLocale, LANGUAGE_NAMES, LANGUAGES, setLanguage, t, te } from "./i18n";
import { it as italian } from "./it";
import { nl } from "./nl";
import { pl } from "./pl";
import { pt } from "./pt";
import { ptBR } from "./pt-BR";
import { ru } from "./ru";
import { sv } from "./sv";

/** Strings that stay the same in every language: names, formats and the like. */
const SAME = /^(Mosaiq|Studio|Mosaiq Studio|Mosaiq Studio \{0\}|English|Deutsch|Español|Français|Excel|LDIF|vCard 3\.0|vCard 4\.0|Windows)$/;
const technical = (k: string) => SAME.test(k) || !/[A-Za-z]{3}/.test(k.replace(/\{\d+\}/g, ""));
const keys: string[] = JSON.parse(execFileSync("node", ["scripts/i18n-wrap.mjs", "--keys"], { encoding: "utf8" }));
const holes = (s: string) => [...new Set([...s.matchAll(/\{(\d+)\}/g)].map((m) => m[1]))].sort().join();

describe.each([
  ["German", de],
  ["Spanish", es],
  ["French", fr],
  ["Italian", italian],
  ["Dutch", nl],
  ["Polish", pl],
  ["Czech", cs],
  ["Hungarian", hu],
  ["Swedish", sv],
  ["Russian", ru],
  ["Portuguese", pt],
  ["Brazilian Portuguese", ptBR],
])("%s", (_, table) => {
  it("has every interface string", () => {
    expect(keys.length).toBeGreaterThan(350);
    const missing = keys.filter((k) => !(k in table) && !technical(k));
    expect(missing).toEqual([]);
  });

  it("keeps the placeholders of every string", () => {
    const wrong = Object.entries(table).filter(([en, own]) => holes(en) !== holes(own));
    expect(wrong.map(([en]) => en)).toEqual([]);
  });

  it("has the strings that only come from the Rust side, like German", () => {
    const missing = Object.keys(de).filter((k) => !(k in table));
    expect(missing).toEqual([]);
  });

  it("has a name for every accent colour", () => {
    for (const name of ["Violet", "Blue", "Raspberry", "Teal", "Amber", "Graphite"]) expect(table[name]).toBeTruthy();
  });

  it("translates the long sentences, not just the short words", () => {
    const untouched = Object.entries(table).filter(([en, own]) => en.length > 40 && en === own);
    expect(untouched.map(([en]) => en)).toEqual([]);
  });
});

describe("languages", () => {
  it("has a name for every language and picks it from the locale", () => {
    expect(LANGUAGE_NAMES.map((l) => l.code).sort()).toEqual([...LANGUAGES].sort());
    expect(fromLocale("pt-BR")).toBe("pt-BR");
    expect(fromLocale("pt-PT")).toBe("pt");
    expect(fromLocale("sv-SE")).toBe("sv");
    expect(fromLocale("de-AT")).toBe("de");
    expect(fromLocale("ja-JP")).toBe("en");
  });
});

describe("translation", () => {
  it("translates, fills in and falls back", () => {
    setLanguage("de");
    expect(t("Delete “{0}”?", "Team")).toBe("„Team“ löschen?");
    expect(t("Not in the table {0}", "x")).toBe("Not in the table x");
    setLanguage("en");
    expect(t("Delete “{0}”?", "Team")).toBe("Delete “Team”?");
  });

  it("translates messages from the Rust side", () => {
    setLanguage("de");
    expect(te("Close Thunderbird first, then try again.")).toBe("Schließen Sie zuerst Thunderbird und versuchen Sie es dann erneut.");
    expect(te("Couldn't read the spreadsheet: Zip error: invalid archive")).toBe("Die Tabelle konnte nicht gelesen werden: Zip error: invalid archive");
    expect(te("Something the table does not know")).toBe("Something the table does not know");
    setLanguage("fr");
    expect(te("Outlook didn't answer.")).toBe("Outlook n’a pas répondu.");
    setLanguage("es");
    expect(t("{0} addresses", 12)).toBe("12 direcciones");
    setLanguage("en");
    expect(te("Outlook didn't answer.")).toBe("Outlook didn't answer.");
  });
});
