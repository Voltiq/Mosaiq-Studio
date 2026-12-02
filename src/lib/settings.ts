/*
 * Preferences kept between runs, under one key. The theme and language have
 * their own keys (theme.ts, i18n.ts) because they're read before anything renders.
 */

export type Page = "lists" | "contacts" | "apps";
export const PAGES: Page[] = ["lists", "contacts", "apps"];

export type ListSort = "manual" | "name" | "size" | "modified";

export interface Prefs {
  accent: string;
  /** Between addresses when they're copied: "; " suits Outlook, ", " most other apps. */
  separator: "; " | ", ";
  /** Where the addresses go when writing an email to a list. */
  sendField: "bcc" | "to";
  listSort: ListSort;
  /** Ask before deleting a list (Undo is always there). */
  confirmDelete: boolean;
  /** Ask in a dialog when a new version is out (otherwise a quiet notice). */
  updatePrompt: boolean;
  /** The last list open, shown again at start. */
  lastList: string | null;
}

/** The Graphiq accent choices. */
export const ACCENTS = [
  { name: "Violet", value: "#6457F0" },
  { name: "Blue", value: "#2563EB" },
  { name: "Raspberry", value: "#C2336A" },
  { name: "Teal", value: "#0E7C64" },
];

export const DEFAULT_PREFS: Prefs = {
  accent: ACCENTS[0].value,
  separator: "; ",
  sendField: "bcc",
  listSort: "manual",
  confirmDelete: true,
  updatePrompt: true,
  lastList: null,
};

const KEY = "mosaiq-studio.prefs";

export function loadPrefs(): Prefs {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? "{}");
    const d = DEFAULT_PREFS;
    return {
      accent: ACCENTS.some((a) => a.value === s.accent) ? s.accent : d.accent,
      separator: s.separator === ", " ? ", " : "; ",
      sendField: s.sendField === "to" ? "to" : "bcc",
      listSort: ["manual", "name", "size", "modified"].includes(s.listSort) ? s.listSort : d.listSort,
      confirmDelete: s.confirmDelete !== false,
      updatePrompt: s.updatePrompt !== false,
      lastList: typeof s.lastList === "string" ? s.lastList : null,
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

export function savePrefs(prefs: Prefs) {
  try {
    localStorage.setItem(KEY, JSON.stringify(prefs));
  } catch {
    // Not fatal: the settings just won't be remembered.
  }
}

export function applyAccent(accent: string) {
  document.documentElement.style.setProperty("--accent", accent);
}
