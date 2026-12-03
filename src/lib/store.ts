/*
 * The library in memory, with undo and redo, saved shortly after every
 * change. Components read it with useStore(); changes go through commit().
 */

import { useSyncExternalStore } from "react";
import * as api from "./api";
import { t } from "./i18n";
import { record } from "./history";
import { EMPTY } from "./library";
import { refreshSmart } from "./smart";
import { toast } from "./toast";
import type { Library } from "./types";

const UNDO_LIMIT = 200;
const SAVE_DELAY = 250;

export interface State {
  library: Library;
  loaded: boolean;
  /** Earlier libraries, newest last, with what the change was called. */
  past: { lib: Library; label: string }[];
  future: { lib: Library; label: string }[];
  saving: boolean;
  saveError: string | null;
  /** Where the library is kept. */
  folder: string;
}

let state: State = { library: EMPTY, loaded: false, past: [], future: [], saving: false, saveError: null, folder: "" };
const listeners = new Set<() => void>();
const savedListeners = new Set<() => void>();

function set(patch: Partial<State>) {
  state = { ...state, ...patch };
  listeners.forEach((f) => f());
}

export const getState = () => state;

export function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

/** Called after every successful save: automatic syncs start from here. */
export function onSaved(fn: () => void) {
  savedListeners.add(fn);
  return () => {
    savedListeners.delete(fn);
  };
}

export function useStore(): State {
  return useSyncExternalStore(subscribe, getState);
}

export async function load() {
  try {
    const loaded = await api.loadLibrary();
    set({ library: refreshSmart(normalise(loaded.library)), loaded: true, folder: loaded.folder });
    if (loaded.warning) toast({ kind: "warning", title: t("Your lists were restored from a backup"), description: api.errorText(loaded.warning) });
  } catch (e) {
    set({ loaded: true });
    toast({ kind: "error", title: t("Couldn't open your lists"), description: api.errorText(e) });
  }
}

/** Fills in what an older or hand-edited file may lack. */
function normalise(lib: Library): Library {
  return {
    version: 1,
    contacts: (lib.contacts ?? []).filter((c) => c && c.id),
    lists: (lib.lists ?? []).filter((l) => l && l.id).map((l) => ({ ...l, members: [...new Set(l.members ?? [])] })),
    blocked: (lib.blocked ?? []).filter((b) => b && b.email),
    history: (lib.history ?? []).filter((e) => e && e.list),
  };
}

let saveTimer: number | undefined;
let saveRunning: Promise<void> | null = null;

function scheduleSave() {
  // Tests run without a window and save nothing.
  if (typeof window === "undefined") return;
  window.clearTimeout(saveTimer);
  saveTimer = window.setTimeout(() => void saveNow(), SAVE_DELAY);
}

/** Writes the library now (also before the window closes). */
export async function saveNow(): Promise<void> {
  window.clearTimeout(saveTimer);
  if (saveRunning) await saveRunning;
  const lib = state.library;
  set({ saving: true });
  saveRunning = api
    .saveLibrary(lib)
    .then(() => {
      set({ saving: false, saveError: null });
      savedListeners.forEach((f) => f());
    })
    .catch((e) => {
      const message = api.errorText(e);
      if (state.saveError !== message) toast({ kind: "error", title: t("Couldn't save your lists"), description: message });
      set({ saving: false, saveError: message });
    })
    .finally(() => {
      saveRunning = null;
    });
  await saveRunning;
}

/** A change to the library, undoable under `label`. */
export function commit(next: Library, label: string) {
  if (next === state.library) return;
  // Smart lists follow the change, and each list's history notes who joined or left.
  next = record(state.library, refreshSmart(next), label);
  const past = [...state.past, { lib: state.library, label }].slice(-UNDO_LIMIT);
  set({ library: next, past, future: [] });
  scheduleSave();
}

export function undo(): string | null {
  const last = state.past[state.past.length - 1];
  if (!last) return null;
  set({ library: last.lib, past: state.past.slice(0, -1), future: [...state.future, { lib: state.library, label: last.label }] });
  scheduleSave();
  return last.label;
}

export function redo(): string | null {
  const next = state.future[state.future.length - 1];
  if (!next) return null;
  set({ library: next.lib, future: state.future.slice(0, -1), past: [...state.past, { lib: state.library, label: next.label }] });
  scheduleSave();
  return next.label;
}

/** For tests. */
export function reset(lib: Library = EMPTY) {
  state = { library: lib, loaded: true, past: [], future: [], saving: false, saveError: null, folder: "" };
}
