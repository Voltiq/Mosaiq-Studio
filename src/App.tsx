import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { BookOpen, FileUp, Keyboard, Moon, Redo2, Sun, SunMoon, Undo2 } from "lucide-react";
import { getCurrentWebview } from "@tauri-apps/api/webview";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { configureActions, pickImport, readImport } from "./lib/actions";
import * as api from "./lib/api";
import { t } from "./lib/i18n";
import { applyAccent, applyMotion, applyZoom, loadPrefs, PAGES, savePrefs, type Page, type Prefs } from "./lib/settings";
import { load, redo, saveNow, undo, useStore } from "./lib/store";
import { configureSync, startSync, useSync } from "./lib/sync";
import { applyTheme, loadThemePreference, saveThemePreference, watchSystemTheme } from "./lib/theme";
import { toast } from "./lib/toast";
import type { ImportFile, ThemePreference } from "./lib/types";
import { findUpdateQuietly, installUpdate, type Update } from "./lib/updates";
import { isEditableTarget, MOD } from "./lib/utils";
import { AppsPage, ago } from "./components/AppsPage";
import { ContactsPage } from "./components/ContactsPage";
import { GroupImportDialog, type GroupSource } from "./components/GroupImportDialog";
import { ImportDialog } from "./components/ImportDialog";
import { ListsPage, type Requests } from "./components/ListsPage";
import { ManualDialog } from "./components/Manual";
import { Nav, PAGE_INFO } from "./components/Nav";
import { SettingsDialog } from "./components/SettingsDialog";
import { ShortcutsDialog } from "./components/ShortcutsDialog";
import { TitleBar } from "./components/TitleBar";
import { Toasts } from "./components/Toasts";
import { UpdateDialog } from "./components/UpdateDialog";
import { IconButton } from "./components/ui/Button";
import { Spinner } from "./components/ui/Feedback";
import { Menu, type MenuRequest } from "./components/ui/Menu";
import { TooltipLayer } from "./components/ui/Tooltip";

const COMPACT = "mosaiq-studio.navCompact";
const NO_REQUESTS: Requests = { newList: 0, search: 0, listSearch: 0, focusAdd: 0, rename: 0, copyAll: 0, write: 0 };

export default function App() {
  const store = useStore();
  const sync = useSync();
  const [prefs, setPrefsState] = useState<Prefs>(loadPrefs);
  const [page, setPage] = useState<Page>("lists");
  const [listId, setListIdState] = useState<string | null>(prefs.openLastList ? prefs.lastList : null);
  const [themePref, setThemePref] = useState<ThemePreference>(loadThemePreference);
  const [menu, setMenu] = useState<MenuRequest | null>(null);
  const [dialog, setDialog] = useState<ReactNode>(null);
  const [settings, setSettings] = useState(false);
  const [shortcuts, setShortcuts] = useState(false);
  const [manual, setManual] = useState(false);
  const [importing, setImporting] = useState<{ file: ImportFile; into: string | null } | null>(null);
  const [groupImport, setGroupImport] = useState<GroupSource | null>(null);
  const [requests, setRequests] = useState<Requests>(NO_REQUESTS);
  const [contactSearch, setContactSearch] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [compact, setCompact] = useState(() => {
    try {
      return localStorage.getItem(COMPACT) === "1";
    } catch {
      return false;
    }
  });

  const setPrefs = useCallback((p: Partial<Prefs>) => {
    setPrefsState((old) => {
      const next = { ...old, ...p };
      savePrefs(next);
      return next;
    });
  }, []);

  const setListId = useCallback(
    (id: string | null) => {
      setListIdState(id);
      setPrefs({ lastList: id });
    },
    [setPrefs],
  );

  const request = useCallback((key: keyof Requests) => setRequests((r) => ({ ...r, [key]: r[key] + 1 })), []);

  // ----- Start: the library, then the mail apps -----
  useEffect(() => {
    void load().then(startSync);
  }, []);

  // Save whatever is pending before the window closes.
  useEffect(() => {
    if (!api.inTauri()) return;
    const un = getCurrentWindow().onCloseRequested(async () => {
      await saveNow();
    });
    return () => {
      void un.then((f) => f()).catch(() => {});
    };
  }, []);

  useEffect(() => {
    applyAccent(prefs.accent);
  }, [prefs.accent]);

  useEffect(() => {
    void applyZoom(prefs.zoom);
  }, [prefs.zoom]);

  useEffect(() => {
    applyMotion(prefs.reduceMotion);
  }, [prefs.reduceMotion]);

  useEffect(() => {
    configureActions({ subject: prefs.emailSubject, exportDate: prefs.exportDate });
  }, [prefs.emailSubject, prefs.exportDate]);

  useEffect(() => {
    configureSync({ delaySeconds: prefs.syncDelay, alerts: prefs.syncAlerts });
  }, [prefs.syncDelay, prefs.syncAlerts]);

  useEffect(() => {
    void applyTheme(themePref);
    saveThemePreference(themePref);
    if (themePref !== "system") return;
    return watchSystemTheme(() => void applyTheme("system"));
  }, [themePref]);

  useEffect(() => {
    try {
      localStorage.setItem(COMPACT, compact ? "1" : "0");
    } catch {
      // Not remembered.
    }
  }, [compact]);

  // ----- Updates: a few seconds after start and every 6 hours, as in Inq, Logiq and Tasq Studio -----
  const [offered, setOffered] = useState<Update | null>(null);
  const promptRef = useRef(prefs.updatePrompt);
  promptRef.current = prefs.updatePrompt;
  useEffect(() => {
    const preview = import.meta.env.DEV && new URLSearchParams(location.search).has("update");
    if (preview) {
      void import("./lib/mock").then((m) => setOffered(m.mockUpdate()));
      return;
    }
    if (!api.inTauri() || import.meta.env.DEV) return;
    const asked = new Set<string>();
    const look = () =>
      findUpdateQuietly().then((u) => {
        if (!u || asked.has(u.version)) return;
        asked.add(u.version);
        if (promptRef.current) {
          setOffered(u);
          return;
        }
        toast({
          kind: "info",
          title: t("Mosaiq Studio {0} is available", u.version),
          description: t("It installs on its own, then Mosaiq Studio starts again."),
          action: {
            label: t("Install and restart"),
            run: () => void installUpdate(u).catch((e) => toast({ kind: "error", title: t("Couldn't install the update"), description: api.errorText(e) })),
          },
        });
      });
    const first = window.setTimeout(look, 5000);
    const every = window.setInterval(look, 6 * 3600_000);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(every);
    };
  }, []);

  // ----- Import -----
  const startImport = useCallback(async (into: string | null) => {
    const file = await pickImport();
    if (file) setImporting({ file, into });
  }, []);

  // Files dropped on the window.
  useEffect(() => {
    if (!api.inTauri()) return;
    const un = getCurrentWebview().onDragDropEvent(async (e) => {
      const p = e.payload;
      if (p.type === "enter" || p.type === "over") setDragging(true);
      else if (p.type === "leave") setDragging(false);
      else if (p.type === "drop") {
        setDragging(false);
        const path = p.paths[0];
        if (!path) return;
        if (p.paths.length > 1) toast({ kind: "info", title: t("One file at a time"), description: t("Importing the first: {0}", path) });
        const file = await readImport(path);
        if (file) setImporting({ file, into: null });
      }
    });
    return () => {
      void un.then((f) => f()).catch(() => {});
    };
  }, []);

  const doUndo = useCallback(() => {
    const label = undo();
    toast(label ? { kind: "info", title: t("Undone: {0}", label) } : { kind: "info", title: t("Nothing to undo") });
  }, []);
  const doRedo = useCallback(() => {
    const label = redo();
    toast(label ? { kind: "info", title: t("Redone: {0}", label) } : { kind: "info", title: t("Nothing to redo") });
  }, []);

  // ----- Keyboard shortcuts -----
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (document.querySelector(".blanket")) return;
      const mod = e.ctrlKey || e.metaKey;
      const key = e.key.toLowerCase();
      const editing = isEditableTarget(e.target);
      if (e.key === "F1") {
        e.preventDefault();
        setManual(true);
      } else if (mod && (e.key === "/" || e.code === "Slash")) {
        e.preventDefault();
        setShortcuts(true);
      } else if (mod && e.key >= "1" && e.key <= "3") {
        e.preventDefault();
        setPage(PAGES[Number(e.key) - 1]);
      } else if (mod && key === "n") {
        e.preventDefault();
        setPage("lists");
        request("newList");
      } else if (mod && key === "i") {
        e.preventDefault();
        void startImport(page === "lists" ? listId : null);
      } else if (mod && e.shiftKey && key === "f") {
        e.preventDefault();
        setPage("lists");
        request("listSearch");
      } else if (mod && key === "f") {
        e.preventDefault();
        if (page === "contacts") setContactSearch((n) => n + 1);
        else {
          setPage("lists");
          request("search");
        }
      } else if (mod && key === "l") {
        e.preventDefault();
        setPage("lists");
        request("focusAdd");
      } else if (mod && e.shiftKey && key === "c" && page === "lists") {
        e.preventDefault();
        request("copyAll");
      } else if (mod && e.key === "Enter" && page === "lists") {
        e.preventDefault();
        request("write");
      } else if (e.key === "F2" && page === "lists" && !editing) {
        e.preventDefault();
        request("rename");
      } else if (mod && e.key === ",") {
        e.preventDefault();
        setSettings(true);
      } else if (mod && !e.shiftKey && key === "z" && !editing) {
        e.preventDefault();
        doUndo();
      } else if (mod && (key === "y" || (e.shiftKey && key === "z")) && !editing) {
        e.preventDefault();
        doRedo();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [page, listId, request, startImport, doUndo, doRedo]);

  const nextTheme: Record<ThemePreference, ThemePreference> = { dark: "light", light: "system", system: "dark" };
  const ThemeIcon = themePref === "dark" ? Moon : themePref === "light" ? Sun : SunMoon;
  const themeLabel = themePref === "dark" ? t("Theme: dark") : themePref === "light" ? t("Theme: light") : t("Theme: follow Windows");

  const lib = store.library;
  const currentList = lib.lists.find((l) => l.id === listId);
  const here = page === "lists" && currentList ? currentList.name : PAGE_INFO[page].label();
  const anyOn = (sync.prefs.outlook && sync.outlookStatus?.installed) || sync.prefs.thunderbird;
  const busy = sync.outlook.busy || sync.thunderbird.busy;
  const syncError = (sync.prefs.outlook && sync.outlook.error) || (sync.prefs.thunderbird && sync.thunderbird.error);
  const lastSync = useMemo(
    () => Math.max(sync.prefs.outlook ? (sync.outlook.last ?? 0) : 0, sync.prefs.thunderbird ? (sync.thunderbird.last ?? 0) : 0) || null,
    [sync],
  );

  return (
    <div className="app">
      <TitleBar
        location={here}
        extra={
          <>
            <IconButton icon={BookOpen} label={t("Manual")} shortcut="F1" spacing="compact" className="titlebar-tool" onClick={() => setManual(true)} />
            <IconButton icon={Keyboard} label={t("Keyboard shortcuts")} shortcut={`${MOD}+/`} spacing="compact" className="titlebar-tool" onClick={() => setShortcuts(true)} />
            <IconButton icon={ThemeIcon} label={themeLabel} spacing="compact" className="titlebar-tool" onClick={() => setThemePref(nextTheme[themePref])} />
          </>
        }
      />
      <div className="shell">
        <Nav
          page={page}
          onPage={setPage}
          onSettings={() => setSettings(true)}
          compact={compact}
          onCompact={setCompact}
          badges={{
            lists: lib.lists.length || null,
            contacts: lib.contacts.length || null,
            apps: syncError ? <span className="nav-dot is-error" aria-label={t("A sync failed")} /> : anyOn ? <span className="nav-dot is-on" aria-label={t("On")} /> : null,
          }}
        />
        <main className="main">
          <div className="page-host" key={page}>
            {page === "lists" ? (
              <ListsPage
                prefs={prefs}
                setPrefs={setPrefs}
                openMenu={setMenu}
                showDialog={setDialog}
                listId={listId}
                setListId={setListId}
                requests={requests}
                onImport={(into) => void startImport(into)}
                onImportFrom={setGroupImport}
              />
            ) : page === "contacts" ? (
              <ContactsPage
                prefs={prefs}
                openMenu={setMenu}
                showDialog={setDialog}
                searchRequest={contactSearch}
                onOpenList={(id) => {
                  setListId(id);
                  setPage("lists");
                }}
              />
            ) : (
              <AppsPage showDialog={setDialog} onImportFrom={setGroupImport} />
            )}
          </div>
          <footer className="appbar">
            <span className="appbar-stat">
              {t("Lists")} <b>{lib.lists.length}</b>
            </span>
            <span className="appbar-stat">
              {t("Addresses")} <b>{lib.contacts.length}</b>
            </span>
            {store.saveError && <span className="appbar-error">{t("Not saved")}</span>}
            <span className="appbar-spacer" />
            <button type="button" className="appbar-sync" onClick={() => setPage("apps")} data-tooltip={t("Mail apps")}>
              {busy ? (
                <>
                  <Spinner size={13} /> {t("Syncing…")}
                </>
              ) : syncError ? (
                <span className="is-error">{t("Sync failed")}</span>
              ) : anyOn ? (
                t("Mail apps synced {0}", ago(lastSync))
              ) : (
                t("Not connected to a mail app")
              )}
            </button>
            <IconButton icon={Undo2} label={store.past.length ? t("Undo: {0}", store.past[store.past.length - 1].label) : t("Undo")} shortcut={`${MOD}+Z`} spacing="compact" disabled={!store.past.length} onClick={doUndo} />
            <IconButton icon={Redo2} label={store.future.length ? t("Redo: {0}", store.future[store.future.length - 1].label) : t("Redo")} shortcut={`${MOD}+Y`} spacing="compact" disabled={!store.future.length} onClick={doRedo} />
          </footer>
        </main>
      </div>
      {dragging && (
        <div className="drop-zone app-drop" aria-hidden="true">
          <FileUp size={28} />
          {t("Drop to import")}
          <span>{t("Excel, CSV, vCard, LDIF or text")}</span>
        </div>
      )}
      {importing && (
        <ImportDialog
          file={importing.file}
          into={importing.into}
          onClose={() => setImporting(null)}
          onDone={(ids) => {
            setPage("lists");
            if (ids[0]) setListId(ids[0]);
          }}
        />
      )}
      {groupImport && (
        <GroupImportDialog
          source={groupImport}
          onClose={() => setGroupImport(null)}
          onDone={(ids) => {
            setPage("lists");
            if (ids[0]) setListId(ids[0]);
          }}
        />
      )}
      {settings && (
        <SettingsDialog
          prefs={prefs}
          setPrefs={setPrefs}
          theme={themePref}
          setTheme={setThemePref}
          compact={compact}
          setCompact={setCompact}
          onClose={() => setSettings(false)}
          onShortcuts={() => setShortcuts(true)}
          onManual={() => setManual(true)}
          onMailApps={() => setPage("apps")}
        />
      )}
      {shortcuts && <ShortcutsDialog onClose={() => setShortcuts(false)} />}
      {manual && <ManualDialog onClose={() => setManual(false)} />}
      {dialog}
      {offered && <UpdateDialog update={offered} onQuiet={() => setPrefs({ updatePrompt: false })} onClose={() => setOffered(null)} />}
      {menu && <Menu request={menu} onClose={() => setMenu(null)} />}
      <TooltipLayer />
      <Toasts />
    </div>
  );
}
