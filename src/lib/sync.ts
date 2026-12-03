/*
 * Keeping the mail apps up to date. Each app that is switched on is synced
 * a few seconds after a change has been saved (and once at start), one
 * sync at a time per app; a change during a sync starts another one after.
 */

import { useSyncExternalStore } from "react";
import * as api from "./api";
import { t } from "./i18n";
import { onSaved } from "./store";
import { toast } from "./toast";
import type { OlLayout, OlOptions, OlStatus, OlStore, TbStatus } from "./types";

export type App = "outlook" | "thunderbird";

export interface Prefs {
  outlook: boolean;
  thunderbird: boolean;
  /** Profile folders that get the address book. */
  profiles: string[];
  /** The Outlook account / data file the lists go into; empty for the default one. */
  outlookStore: string;
  outlookLayout: OlLayout;
  /** A category per list, in its colour, on its group and its people. */
  outlookCategories: boolean;
}

export interface AppState {
  busy: boolean;
  /** When the last sync finished well. */
  last: number | null;
  error: string | null;
  /** A note about the last sync, like "Thunderbird shows the changes after its next start." */
  note: string | null;
}

export interface SyncState {
  prefs: Prefs;
  outlook: AppState;
  thunderbird: AppState;
  outlookStatus: OlStatus | null;
  thunderbirdStatus: TbStatus | null;
  /** The Outlook accounts to choose from, once looked up. */
  outlookStores: OlStore[] | null;
}

const KEY = "mosaiq-studio.sync";
/** Wait this long after a save before syncing, so a burst of edits becomes one sync (Settings › Mail apps). */
const options = { delay: 1200, alerts: true };

export function configureSync(o: { delaySeconds?: number; alerts?: boolean }) {
  if (o.delaySeconds) options.delay = Math.max(1000, o.delaySeconds * 1000);
  if (o.alerts !== undefined) options.alerts = o.alerts;
}

function loadPrefs(): Prefs {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? "{}");
    return {
      outlook: s.outlook === true,
      thunderbird: s.thunderbird === true,
      profiles: Array.isArray(s.profiles) ? s.profiles.filter((p: unknown) => typeof p === "string") : [],
      outlookStore: typeof s.outlookStore === "string" ? s.outlookStore : "",
      outlookLayout: ["own", "groups-main", "main"].includes(s.outlookLayout) ? s.outlookLayout : "own",
      outlookCategories: s.outlookCategories === true,
    };
  } catch {
    return { outlook: false, thunderbird: false, profiles: [], outlookStore: "", outlookLayout: "own", outlookCategories: false };
  }
}

function loadLast(app: App): number | null {
  try {
    const v = Number(localStorage.getItem(`${KEY}.${app}.last`));
    return v > 0 ? v : null;
  } catch {
    return null;
  }
}

const idle = (app: App): AppState => ({ busy: false, last: loadLast(app), error: null, note: null });

let state: SyncState = {
  prefs: loadPrefs(),
  outlook: idle("outlook"),
  thunderbird: idle("thunderbird"),
  outlookStatus: null,
  thunderbirdStatus: null,
  outlookStores: null,
};

/** How the lists are written into Outlook, as the Rust side takes it. */
export function outlookOptions(p: Prefs = state.prefs): OlOptions {
  return { storeId: p.outlookStore, layout: p.outlookLayout, categories: p.outlookCategories };
}
const listeners = new Set<() => void>();

function set(patch: Partial<SyncState>) {
  state = { ...state, ...patch };
  listeners.forEach((f) => f());
}

function setApp(app: App, patch: Partial<AppState>) {
  set({ [app]: { ...state[app], ...patch } } as Partial<SyncState>);
}

export const getSync = () => state;

export function useSync(): SyncState {
  return useSyncExternalStore(
    (fn) => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    () => state,
  );
}

export function setPrefs(patch: Partial<Prefs>) {
  set({ prefs: { ...state.prefs, ...patch } });
  try {
    localStorage.setItem(KEY, JSON.stringify(state.prefs));
  } catch {
    // Not remembered.
  }
}

export async function refreshStatus() {
  const [ol, tb] = await Promise.all([api.outlookStatus().catch(() => null), api.thunderbirdStatus().catch(() => null)]);
  set({ outlookStatus: ol, thunderbirdStatus: tb });
  // Profiles that were chosen but are gone are dropped.
  if (tb && state.prefs.profiles.length) {
    const exist = state.prefs.profiles.filter((p) => tb.profiles.some((x) => x.path === p));
    if (exist.length !== state.prefs.profiles.length) setPrefs({ profiles: exist });
  }
}

const again: Record<App, boolean> = { outlook: false, thunderbird: false };

function finished(app: App, note: string | null) {
  const now = Date.now();
  try {
    localStorage.setItem(`${KEY}.${app}.last`, String(now));
  } catch {
    // Not remembered.
  }
  setApp(app, { busy: false, last: now, error: null, note });
}

function failed(app: App, e: unknown, quiet: boolean) {
  const message = api.errorText(e);
  const was = state[app].error;
  setApp(app, { busy: false, error: message });
  if (!quiet || (options.alerts && was !== message)) {
    toast({ kind: "error", title: app === "outlook" ? t("Couldn't sync with Outlook") : t("Couldn't sync with Thunderbird"), description: message });
  }
}

/** Writes every list to Outlook now. `quiet`: an automatic sync, which only speaks up about a new problem. */
export async function syncOutlook(quiet = false): Promise<boolean> {
  if (state.outlook.busy) {
    again.outlook = true;
    return false;
  }
  setApp("outlook", { busy: true });
  try {
    const r = await api.outlookSync(outlookOptions());
    const skipped = r.skipped.length ? t("Outlook couldn't use {0} addresses: {1}", r.skipped.length, r.skipped.slice(0, 5).join(", ")) : null;
    finished("outlook", skipped);
    if (!quiet) {
      toast({
        kind: skipped ? "warning" : "success",
        title: t("Outlook is up to date"),
        description: skipped ?? t("{0} new, {1} changed, {2} removed, {3} unchanged.", r.created, r.updated, r.removed, r.unchanged),
      });
    }
    return true;
  } catch (e) {
    failed("outlook", e, quiet);
    return false;
  } finally {
    if (again.outlook) {
      again.outlook = false;
      void syncOutlook(true);
    }
  }
}

export async function syncThunderbird(quiet = false): Promise<boolean> {
  const profiles = state.prefs.profiles;
  if (!profiles.length) return false;
  if (state.thunderbird.busy) {
    again.thunderbird = true;
    return false;
  }
  setApp("thunderbird", { busy: true });
  try {
    const r = await api.thunderbirdSync(profiles);
    const note = r.restart ? t("Thunderbird is open: it shows the changes after its next start.") : null;
    finished("thunderbird", note);
    if (!quiet) {
      toast({
        kind: "success",
        title: t("Thunderbird is up to date"),
        description: note ?? t("{0} lists with {1} addresses.", r.lists, r.members),
      });
    }
    void refreshStatus();
    return true;
  } catch (e) {
    failed("thunderbird", e, quiet);
    return false;
  } finally {
    if (again.thunderbird) {
      again.thunderbird = false;
      void syncThunderbird(true);
    }
  }
}

let timer: number | undefined;

/** After a save: the apps that are switched on are synced a moment later. */
function scheduleAuto() {
  if (!state.prefs.outlook && !state.prefs.thunderbird) return;
  window.clearTimeout(timer);
  timer = window.setTimeout(() => {
    if (state.prefs.outlook) void syncOutlook(true);
    if (state.prefs.thunderbird) void syncThunderbird(true);
  }, options.delay);
}

let started = false;

/** At start: look at what's installed, and sync once the apps that are on. */
export function startSync() {
  if (started) return;
  started = true;
  onSaved(scheduleAuto);
  void refreshStatus().then(() => {
    if (state.prefs.outlook && state.outlookStatus?.installed) void syncOutlook(true);
    if (state.prefs.thunderbird) void syncThunderbird(true);
  });
}

let storesLoading: Promise<void> | null = null;

/** Looks up the Outlook accounts once (it starts Outlook in the background, so only when asked). */
export function loadOutlookStores(force = false): Promise<void> {
  if (storesLoading && !force) return storesLoading;
  storesLoading = api
    .outlookStores()
    .then((stores) => set({ outlookStores: stores }))
    .catch(() => set({ outlookStores: [] }));
  return storesLoading;
}

/**
 * Changes where the lists go in Outlook. Within the same account the next sync moves what is
 * there; when the account changes, the lists are first taken out of the old one.
 */
export async function setOutlookPlace(patch: Partial<Pick<Prefs, "outlookStore" | "outlookLayout" | "outlookCategories">>) {
  const before = outlookOptions();
  setPrefs(patch);
  if (!state.prefs.outlook || !state.outlookStatus?.installed) return;
  if (before.storeId !== state.prefs.outlookStore) {
    setApp("outlook", { busy: true });
    try {
      await api.outlookRemove(before);
    } catch (e) {
      toast({ kind: "warning", title: t("Couldn't take the lists out of the previous Outlook account"), description: api.errorText(e) });
    }
    setApp("outlook", { busy: false });
  }
  void syncOutlook();
}
