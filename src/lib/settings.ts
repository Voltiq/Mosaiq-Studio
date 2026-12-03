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
  /** Open the last list again at start (otherwise the first in the sidebar). */
  openLastList: boolean;
  /** The whole window larger or smaller, in percent. */
  zoom: number;
  /** No sliding and fading. */
  reduceMotion: boolean;
  /** Flag domains that look mistyped (gmial.com) in the tables. */
  showTypos: boolean;
  /** Put into the subject when an email to a list is opened. */
  emailSubject: string;
  /** Today's date in the names of exported files. */
  exportDate: boolean;
  /** Seconds to wait after a change before the mail apps are synced. */
  syncDelay: number;
  /** A message when an automatic sync fails (manual syncs always say how they went). */
  syncAlerts: boolean;
}

/** The Graphiq accent choices. */
export const ACCENTS = [
  { name: "Violet", value: "#6457F0" },
  { name: "Blue", value: "#2563EB" },
  { name: "Raspberry", value: "#C2336A" },
  { name: "Teal", value: "#0E7C64" },
  { name: "Amber", value: "#C2780C" },
  { name: "Graphite", value: "#5B6472" },
];

export const ZOOMS = [90, 100, 110, 125];
export const SYNC_DELAYS = [1, 5, 15, 60];

export const DEFAULT_PREFS: Prefs = {
  accent: ACCENTS[0].value,
  separator: "; ",
  sendField: "bcc",
  listSort: "manual",
  confirmDelete: true,
  updatePrompt: true,
  lastList: null,
  openLastList: true,
  zoom: 100,
  reduceMotion: false,
  showTypos: true,
  emailSubject: "",
  exportDate: false,
  syncDelay: 1,
  syncAlerts: true,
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
      openLastList: s.openLastList !== false,
      zoom: ZOOMS.includes(s.zoom) ? s.zoom : d.zoom,
      reduceMotion: s.reduceMotion === true,
      showTypos: s.showTypos !== false,
      emailSubject: typeof s.emailSubject === "string" ? s.emailSubject.slice(0, 200) : "",
      exportDate: s.exportDate === true,
      syncDelay: SYNC_DELAYS.includes(s.syncDelay) ? s.syncDelay : d.syncDelay,
      syncAlerts: s.syncAlerts !== false,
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

/** Sizes the whole window like Ctrl+Plus in a browser; in the browser preview, with CSS. */
export async function applyZoom(percent: number) {
  const factor = percent / 100;
  if (typeof window !== "undefined" && "__TAURI_INTERNALS__" in window) {
    try {
      const { getCurrentWebview } = await import("@tauri-apps/api/webview");
      await getCurrentWebview().setZoom(factor);
      return;
    } catch {
      // Fall back to CSS below.
    }
  }
  (document.documentElement.style as CSSStyleDeclaration & { zoom: string }).zoom = factor === 1 ? "" : String(factor);
}

export function applyMotion(reduce: boolean) {
  document.documentElement.classList.toggle("reduce-motion", reduce);
}

/** Back to how Mosaiq Studio started out (the list open now stays open). */
export function resetPrefs(current: Prefs): Prefs {
  return { ...DEFAULT_PREFS, lastList: current.lastList };
}
