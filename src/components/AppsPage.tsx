/*
 * Mail apps: the apps on the left, each with its state at a glance; the one
 * chosen on the right, always in the same order: what it is and whether it's
 * on, a row of facts, how it works next to its options, then good to know.
 */

import { useEffect, useState, type ReactNode } from "react";
import { BookUser, CircleCheck, Download, FileUp, Mail, MailPlus, RefreshCw, Share2, Trash2, TriangleAlert, type LucideIcon } from "lucide-react";
import { exportTo, FORMATS } from "../lib/actions";
import * as api from "../lib/api";
import { locale, t } from "../lib/i18n";
import { useStore } from "../lib/store";
import { loadOutlookStores, outlookOptions, refreshStatus, setOutlookPlace, setPrefs, syncOutlook, syncThunderbird, useSync, type AppState } from "../lib/sync";
import { toast } from "../lib/toast";
import { ALL_ACCOUNTS, type DavStatus, type ExportFormat, type OlLayout, type OlStore } from "../lib/types";
import { cx } from "../lib/utils";
import { AppHeader, Notes, Section, Stat, Stats } from "./AppParts";
import { CarddavPanel, DavState, useDav } from "./CarddavCard";
import { ConfirmDialog } from "./Dialogs";
import type { GroupSource } from "./GroupImportDialog";
import { Toggle } from "./SettingsDialog";
import { Button } from "./ui/Button";
import { Lozenge, SectionMessage, Spinner } from "./ui/Feedback";
import { Select } from "./ui/Select";

/** "2 minutes ago", in the interface's language. */
export function ago(time: number | null): string {
  if (!time) return t("never");
  const s = Math.round((time - Date.now()) / 1000);
  const rtf = new Intl.RelativeTimeFormat(locale(), { numeric: "auto" });
  if (Math.abs(s) < 45) return rtf.format(0, "second");
  if (Math.abs(s) < 3600) return rtf.format(Math.round(s / 60), "minute");
  if (Math.abs(s) < 86400) return rtf.format(Math.round(s / 3600), "hour");
  return rtf.format(Math.round(s / 86400), "day");
}

function useTick(ms: number) {
  const [, set] = useState(0);
  useEffect(() => {
    const id = window.setInterval(() => set((n) => n + 1), ms);
    return () => window.clearInterval(id);
  }, [ms]);
}

/** Whether an app is syncing, failed, off or up to date, with its icon. */
function StateLine({ state, on, missing }: { state: AppState; on: boolean; missing?: string | null }) {
  if (missing) return <span className="app-state">{missing}</span>;
  if (state.busy)
    return (
      <span className="app-state">
        <Spinner size={14} /> {t("Syncing…")}
      </span>
    );
  if (on && state.error)
    return (
      <span className="app-state is-error">
        <TriangleAlert size={14} aria-hidden="true" /> {t("Last sync failed")}
      </span>
    );
  if (!on) return <span className="app-state">{t("Off")}</span>;
  return (
    <span className="app-state is-ok">
      <CircleCheck size={14} aria-hidden="true" /> {t("Synced {0}", ago(state.last))}
    </span>
  );
}

const GUIDES: { app: () => string; format: ExportFormat; how: () => string }[] = [
  { app: () => t("Gmail and Google Contacts"), format: "google", how: () => t("contacts.google.com › Import › choose the file. Each list becomes a label you can type in To.") },
  { app: () => t("Apple Mail and iCloud"), format: "vcard3", how: () => t("Contacts app › File › Import, or icloud.com/contacts › Import vCard. Each list becomes a group.") },
  { app: () => t("New Outlook and Outlook.com"), format: "outlook", how: () => t("People › Manage contacts › Import contacts. Each list becomes a category.") },
  { app: () => t("eM Client, Mailbird, Spark and others"), format: "vcard3", how: () => t("Import the vCard file in the app's contacts. Most apps make each list a group.") },
  { app: () => t("Thunderbird on another PC"), format: "ldif", how: () => t("Address Book › Tools › Import › choose the LDIF file. Lists come in as mailing lists.") },
  { app: () => t("Excel"), format: "xlsx", how: () => t("One sheet per list, with name and address.") },
];

/** An account's name, with what kind it is when that matters for the new Outlook. */
function storeLabel(s: OlStore): string {
  if (!s.account) return s.exchange ? t("{0} (shared mailbox)", s.name) : t("{0} (data file)", s.name);
  return s.exchange ? s.name : t("{0} (this PC only)", s.name);
}

/** The accounts to choose from; until Outlook has been asked, just the current choice. */
function storeOptions(stores: OlStore[] | null, current: string): { value: string; label: string }[] {
  if (!stores) return [{ value: current, label: current === ALL_ACCOUNTS ? t("All accounts") : current ? t("Chosen account") : t("Default account") }];
  const def = stores.find((s) => s.isDefault);
  const accounts = stores.filter((s) => s.account);
  const out = [{ value: "", label: def ? t("{0} (default)", storeLabel(def)) : t("Default account") }];
  if (accounts.length > 1 || current === ALL_ACCOUNTS) out.push({ value: ALL_ACCOUNTS, label: t("All accounts ({0})", accounts.length) });
  for (const s of stores) if (!s.isDefault) out.push({ value: s.id, label: storeLabel(s) });
  if (current && current !== ALL_ACCOUNTS && !stores.some((s) => s.id === current)) out.push({ value: current, label: t("Account no longer in Outlook") });
  return out;
}

/** What the account choice means for the new Outlook, which suggests only lists of the account you write from. */
function accountHint(stores: OlStore[] | null, current: string): { text: string; warn: boolean } | null {
  if (!stores) return null;
  const local = (list: OlStore[]) => list.filter((s) => !s.exchange).map((s) => s.name);
  if (current === ALL_ACCOUNTS) {
    const here = local(stores.filter((s) => s.account));
    const text = t("The lists go into every account, so the new Outlook suggests them whichever account you write from.");
    return { text: here.length ? `${text} ${t("{0} keeps its contacts on this PC only: the new Outlook doesn't see them there.", here.join(", "))}` : text, warn: false };
  }
  const chosen = current ? stores.find((s) => s.id === current) : stores.find((s) => s.isDefault);
  if (!chosen) return null;
  if (!chosen.exchange)
    return {
      text: t("{0} keeps its contacts on this PC only: the new Outlook and Outlook on the web don't see lists there. Choose an Exchange or Microsoft 365 account, or All accounts.", chosen.name),
      warn: true,
    };
  if (!chosen.account)
    return { text: t("The new Outlook doesn't suggest lists from a shared mailbox. Choose one of your own accounts, or All accounts."), warn: true };
  if (!chosen.isDefault) return { text: t("The new Outlook suggests these lists only when you write from {0}. To have them in every account, choose All accounts.", chosen.name), warn: true };
  return null;
}

type AppId = "outlook" | "thunderbird" | "carddav" | "others";
const REMEMBER = "mosaiq-studio.appsPage";

/* ----- The list on the left ----- */

function AppItem({
  id,
  current,
  icon: Icon,
  mark,
  title,
  state,
  dot,
  onPick,
}: {
  id: AppId;
  current: AppId;
  icon: LucideIcon;
  mark?: string;
  title: string;
  state: ReactNode;
  dot: "on" | "error" | "off" | null;
  onPick: (id: AppId) => void;
}) {
  return (
    <button type="button" role="tab" aria-selected={current === id} className={cx("apps-item", current === id && "is-selected")} onClick={() => onPick(id)}>
      <span className={cx("app-mark apps-item-mark", mark)} aria-hidden="true">
        <Icon size={16} />
      </span>
      <span className="apps-item-text">
        <span className="apps-item-title">{title}</span>
        {state}
      </span>
      {dot && <span className={cx("apps-item-dot", `is-${dot}`)} aria-hidden="true" />}
    </button>
  );
}

/* ----- The page ----- */

export function AppsPage({ showDialog, onImportFrom }: { showDialog: (d: ReactNode) => void; onImportFrom: (source: GroupSource) => void }) {
  const sync = useSync();
  const { library } = useStore();
  const { dav, setDav } = useDav();
  const [checking, setChecking] = useState(false);
  const [current, setCurrent] = useState<AppId>(() => {
    try {
      const saved = localStorage.getItem(REMEMBER) as AppId | null;
      if (saved && ["outlook", "thunderbird", "carddav", "others"].includes(saved)) return saved;
    } catch {
      // Start with Outlook.
    }
    return "outlook";
  });
  useTick(30_000);

  useEffect(() => {
    void refreshStatus();
  }, []);

  const ol = sync.outlookStatus;
  // The account choice needs Outlook's list of accounts: looked up once Outlook is known to be there.
  useEffect(() => {
    if (ol?.installed) void loadOutlookStores();
  }, [ol?.installed]);
  const tb = sync.thunderbirdStatus;
  const prefs = sync.prefs;
  const total = library.lists.length;

  const pick = (id: AppId) => {
    setCurrent(id);
    try {
      localStorage.setItem(REMEMBER, id);
    } catch {
      // Remembered for now only.
    }
  };

  async function recheck() {
    setChecking(true);
    await refreshStatus();
    setChecking(false);
  }

  const olMissing = ol && !ol.installed ? t("Classic Outlook isn't installed") : !ol ? t("Looking…") : null;
  const tbMissing = tb && !tb.installed ? t("Thunderbird isn't installed") : !tb ? t("Looking…") : null;
  const olOn = prefs.outlook && !!ol?.installed;
  const tbOn = prefs.thunderbird && !!tb?.installed;
  const dotOf = (on: boolean, error: string | null): "on" | "error" | "off" => (on && error ? "error" : on ? "on" : "off");

  return (
    <div className="page apps-page">
      <div className="page-header">
        <h1 className="page-title">{t("Mail apps")}</h1>
        <div className="page-actions">
          <Button iconBefore={RefreshCw} loading={checking} onClick={() => void recheck()}>
            {t("Look again")}
          </Button>
        </div>
      </div>
      <div className="apps-layout">
        <nav className="panel apps-side" role="tablist" aria-label={t("Mail apps")} aria-orientation="vertical">
          <AppItem
            id="outlook"
            current={current}
            onPick={pick}
            icon={Mail}
            mark="is-outlook"
            title="Outlook"
            state={<StateLine state={sync.outlook} on={olOn} missing={olMissing} />}
            dot={ol?.installed ? dotOf(olOn, sync.outlook.error) : null}
          />
          <AppItem
            id="thunderbird"
            current={current}
            onPick={pick}
            icon={MailPlus}
            mark="is-thunderbird"
            title="Thunderbird"
            state={<StateLine state={sync.thunderbird} on={tbOn} missing={tbMissing} />}
            dot={tb?.installed ? dotOf(tbOn, sync.thunderbird.error) : null}
          />
          <AppItem
            id="carddav"
            current={current}
            onPick={pick}
            icon={BookUser}
            mark="is-carddav"
            title={t("Live address book")}
            state={<DavState dav={dav} />}
            dot={dav ? dotOf(dav.enabled, dav.error) : null}
          />
          <div className="apps-side-sep" role="presentation" />
          <AppItem
            id="others"
            current={current}
            onPick={pick}
            icon={Share2}
            title={t("Every other mail app")}
            state={<span className="app-state">{t("Export once, import there")}</span>}
            dot={null}
          />
          <p className="apps-side-foot">
            {t("Switch on the mail apps you use: your {0} lists then appear there as contact groups and stay up to date by themselves. Type a list's name in To, and the app fills in everyone.", total)}
          </p>
        </nav>
        <div className="apps-main" role="tabpanel" key={current}>
          {current === "outlook" ? (
            <OutlookPanel showDialog={showDialog} onImportFrom={onImportFrom} onOthers={() => pick("others")} />
          ) : current === "thunderbird" ? (
            <ThunderbirdPanel onImportFrom={onImportFrom} onOthers={() => pick("others")} onLive={() => pick("carddav")} />
          ) : current === "carddav" ? (
            <CarddavPanel dav={dav} setDav={setDav as (d: DavStatus) => void} showDialog={showDialog} />
          ) : (
            <OthersPanel total={total} />
          )}
        </div>
      </div>
    </div>
  );
}

/* ----- Outlook ----- */

function OutlookPanel({ showDialog, onImportFrom, onOthers }: { showDialog: (d: ReactNode) => void; onImportFrom: (s: GroupSource) => void; onOthers: () => void }) {
  const sync = useSync();
  const { library } = useStore();
  const ol = sync.outlookStatus;
  const prefs = sync.prefs;
  const total = library.lists.length;
  const installed = !!ol?.installed;
  const hint = accountHint(sync.outlookStores, prefs.outlookStore);
  const stores = sync.outlookStores;
  const accountName =
    prefs.outlookStore === ALL_ACCOUNTS
      ? t("All accounts ({0})", stores ? stores.filter((s) => s.account).length : "…")
      : ((prefs.outlookStore ? stores?.find((s) => s.id === prefs.outlookStore) : stores?.find((s) => s.isDefault))?.name ?? t("Default account"));

  function outlookOn(on: boolean) {
    setPrefs({ outlook: on });
    if (on) void syncOutlook();
  }

  function removeOutlook() {
    showDialog(
      <ConfirmDialog
        title={t("Remove the lists from Outlook?")}
        confirmLabel={t("Remove from Outlook")}
        danger
        onClose={() => showDialog(null)}
        onConfirm={async () => {
          setPrefs({ outlook: false });
          try {
            const r = await api.outlookRemove(outlookOptions());
            toast({ kind: "success", title: r.removed ? t("Removed from Outlook") : t("There was nothing to remove in Outlook") });
          } catch (e) {
            toast({ kind: "error", title: t("Couldn't remove the lists from Outlook"), description: api.errorText(e) });
          }
        }}
      >
        {prefs.outlookLayout === "own"
          ? t("The contacts folder “Mosaiq Studio” goes to Outlook's Deleted Items, with the contact groups in it. Your own contacts are not touched, and your lists stay here.")
          : prefs.outlookLayout === "groups-main"
            ? t("The contact groups are deleted permanently, and the contacts folder “Mosaiq Studio” with the people goes to Outlook's Deleted Items. Your own contacts are not touched, and your lists stay here.")
            : t("The contact groups and contacts Mosaiq Studio made are deleted permanently. Your own contacts are not touched, and your lists stay here.")}
      </ConfirmDialog>,
    );
  }

  const where =
    prefs.outlookLayout === "main"
      ? t("People › Contacts")
      : prefs.outlookLayout === "groups-main"
        ? t("Groups: People › Contacts · people: People › Contacts › Mosaiq Studio")
        : t("People › Contacts › Mosaiq Studio");
  const how =
    prefs.outlookLayout === "main"
      ? t("Each list becomes a contact group, and each person in your lists a contact, in your Contacts folder. People you already have as a contact there are used as they are. Only what Mosaiq Studio made is ever changed.")
      : prefs.outlookLayout === "groups-main"
        ? t("Each list becomes a contact group in your Contacts folder, so the new Outlook also lists it under “Your contact lists”. The people go into the contacts folder “Mosaiq Studio”. Only what Mosaiq Studio made is ever changed.")
        : t("Each person in your lists becomes a contact, and each list a contact group, in the contacts folder “Mosaiq Studio”, which Outlook also shows as an address book. Only that folder is ever changed.");

  return (
    <section className="panel app-detail" aria-labelledby="app-outlook">
      <AppHeader
        icon={Mail}
        mark="is-outlook"
        title="Outlook"
        state={<StateLine state={sync.outlook} on={prefs.outlook && installed} missing={ol && !installed ? t("Classic Outlook isn't installed") : !ol ? t("Looking…") : null} />}
        toggle={<Toggle label={t("Keep Outlook up to date")} checked={prefs.outlook && installed} onChange={outlookOn} disabled={!installed} />}
        actions={
          installed ? (
            <>
              <Button appearance="primary" iconBefore={RefreshCw} loading={sync.outlook.busy} disabled={!total} onClick={() => void syncOutlook()}>
                {t("Sync now")}
              </Button>
              <Button iconBefore={FileUp} onClick={() => onImportFrom("outlook")}>
                {t("Import contact groups…")}
              </Button>
              <span className="ad-actions-spacer" />
              <Button appearance="subtle" iconBefore={Trash2} disabled={sync.outlook.busy} onClick={removeOutlook}>
                {t("Remove from Outlook")}
              </Button>
            </>
          ) : undefined
        }
      />
      <div className="ad-body">
        {prefs.outlook && sync.outlook.error && (
          <SectionMessage appearance="danger" title={t("Last sync failed")}>
            {sync.outlook.error}
          </SectionMessage>
        )}
        {sync.outlook.note && <SectionMessage appearance="warning">{sync.outlook.note}</SectionMessage>}
        {ol && !installed && (
          <SectionMessage appearance="information" title={ol.newOutlook ? t("The new Outlook can't be synced") : undefined}>
            <p className="ad-text">
              {t("Other apps can't add contact groups to the new Outlook for Windows. Use the classic Outlook (Microsoft 365 / Office), or export a CSV file for the new Outlook below.")}
            </p>
            <Button spacing="compact" iconBefore={Share2} onClick={onOthers}>
              {t("Every other mail app")}
            </Button>
          </SectionMessage>
        )}
        {installed && (
          <Stats>
            <Stat label={t("Where")} wide>
              {where}
            </Stat>
            <Stat label={t("Account")}>{accountName}</Stat>
            <Stat label={t("Last synced")}>{ago(sync.outlook.last)}</Stat>
            <Stat label={t("Version")}>{ol?.version ? t("Outlook {0} (classic)", ol.version === "16" ? "2016 – 365" : ol.version) : t("Classic")}</Stat>
          </Stats>
        )}
        <div className="ad-cols">
          <Section title={t("How it works")}>
            <p className="ad-text">{how}</p>
          </Section>
          {installed && (
            <Section title={t("Options")}>
              <div className="ad-options">
                <label className="field">
                  <span className="field-label">{t("Account")}</span>
                  <Select label={t("Account")} value={prefs.outlookStore} options={storeOptions(sync.outlookStores, prefs.outlookStore)} onChange={(outlookStore) => void setOutlookPlace({ outlookStore })} />
                  {hint && <span className={cx("ad-hint", hint.warn && "is-warn")}>{hint.text}</span>}
                </label>
                <label className="field">
                  <span className="field-label">{t("Put the lists")}</span>
                  <Select
                    label={t("Put the lists")}
                    value={prefs.outlookLayout}
                    options={[
                      { value: "groups-main" as OlLayout, label: t("Groups in Contacts, people in “Mosaiq Studio”") },
                      { value: "main" as OlLayout, label: t("Everything in Contacts") },
                      { value: "own" as OlLayout, label: t("In their own folder “Mosaiq Studio” (classic Outlook only)") },
                    ]}
                    onChange={(outlookLayout) => void setOutlookPlace({ outlookLayout })}
                  />
                  {prefs.outlookLayout === "own" && (
                    <span className="ad-hint is-warn">
                      {t("The new Outlook, Outlook on the web and Teams only use contact lists in your main Contacts folder: there, lists in their own folder open empty.")}
                    </span>
                  )}
                </label>
                <div className="ad-option">
                  <div className="settings-label">
                    {t("Categories in the lists' colours")}
                    <span className="settings-hint">{t("Each group and its people get a category named after the list, so you can sort and filter by list in Outlook.")}</span>
                  </div>
                  <Toggle label={t("Categories in the lists' colours")} checked={prefs.outlookCategories} onChange={(outlookCategories) => void setOutlookPlace({ outlookCategories })} />
                </div>
              </div>
            </Section>
          )}
        </div>
        {installed && (
          <Section title={t("Good to know")}>
            <Notes
              items={[
                t("A new list goes to Outlook once it has addresses and you have stopped changing it for a few seconds, so it arrives complete."),
                t("Outlook may ask once whether Mosaiq Studio may access it; choose Allow. It doesn't have to be open: it starts in the background for a sync."),
                prefs.outlookLayout === "own"
                  ? t("The new Outlook shows the lists when you type their name in To, and the people under People › Mosaiq Studio; it lists only contact lists from your main Contacts folder under “Your contact lists”.")
                  : null,
                t("Changes reach Outlook within seconds; the suggestions in To of the new Outlook can take a few minutes longer. A list you delete can still be suggested there for up to 14 days, as Exchange keeps deleted items that long: to clear it now, open Deleted Items › Recover items deleted from this folder, select them and delete them."),
              ]}
            />
          </Section>
        )}
      </div>
    </section>
  );
}

/* ----- Thunderbird ----- */

function ThunderbirdPanel({ onImportFrom, onOthers, onLive }: { onImportFrom: (s: GroupSource) => void; onOthers: () => void; onLive: () => void }) {
  const sync = useSync();
  const { library } = useStore();
  const tb = sync.thunderbirdStatus;
  const prefs = sync.prefs;
  const total = library.lists.length;
  const installed = !!tb?.installed;
  const connected = tb?.profiles.filter((p) => p.connected).length ?? 0;

  function thunderbirdOn(on: boolean) {
    let profiles = prefs.profiles;
    if (on && !profiles.length && tb?.profiles.length) {
      profiles = [(tb.profiles.find((p) => p.default) ?? tb.profiles[0]).path];
    }
    setPrefs({ thunderbird: on, profiles });
    if (on) void syncThunderbird();
  }

  function toggleProfile(path: string, on: boolean) {
    const profiles = on ? [...prefs.profiles, path] : prefs.profiles.filter((p) => p !== path);
    setPrefs({ profiles, thunderbird: profiles.length ? prefs.thunderbird : false });
    if (on && prefs.thunderbird) void syncThunderbird();
  }

  async function removeThunderbird(path: string, name: string) {
    try {
      await api.thunderbirdDisconnect(path);
      const profiles = prefs.profiles.filter((p) => p !== path);
      setPrefs({ profiles, thunderbird: profiles.length ? prefs.thunderbird : false });
      toast({ kind: "success", title: t("Removed from Thunderbird"), description: t("Profile “{0}”", name) });
      void refreshStatus();
    } catch (e) {
      toast({ kind: "error", title: t("Couldn't remove the address book"), description: api.errorText(e) });
    }
  }

  return (
    <section className="panel app-detail" aria-labelledby="app-thunderbird">
      <AppHeader
        icon={MailPlus}
        mark="is-thunderbird"
        title="Thunderbird"
        state={<StateLine state={sync.thunderbird} on={prefs.thunderbird && installed} missing={tb && !installed ? t("Thunderbird isn't installed") : !tb ? t("Looking…") : null} />}
        toggle={<Toggle label={t("Keep Thunderbird up to date")} checked={prefs.thunderbird && installed} onChange={thunderbirdOn} disabled={!installed} />}
        actions={
          installed ? (
            <>
              <Button appearance="primary" iconBefore={RefreshCw} loading={sync.thunderbird.busy} disabled={!prefs.profiles.length || !total} onClick={() => void syncThunderbird()}>
                {t("Sync now")}
              </Button>
              <Button iconBefore={FileUp} onClick={() => onImportFrom("thunderbird")}>
                {t("Import mailing lists…")}
              </Button>
            </>
          ) : undefined
        }
      />
      <div className="ad-body">
        {tb?.running && prefs.thunderbird && <SectionMessage appearance="warning">{t("Thunderbird is open: it shows the changes after its next start.")}</SectionMessage>}
        {prefs.thunderbird && sync.thunderbird.error && (
          <SectionMessage appearance="danger" title={t("Last sync failed")}>
            {sync.thunderbird.error}
          </SectionMessage>
        )}
        {tb && !installed && (
          <SectionMessage appearance="information">
            <p className="ad-text">{t("No Thunderbird profile was found on this PC. Using Thunderbird elsewhere? Export an LDIF file below.")}</p>
            <Button spacing="compact" iconBefore={Share2} onClick={onOthers}>
              {t("Every other mail app")}
            </Button>
          </SectionMessage>
        )}
        {installed && (
          <Stats>
            <Stat label={t("Where")} wide>
              {t("Address Book › Mosaiq Studio")}
            </Stat>
            <Stat label={t("Address book added")}>{t("{0} of {1}", connected, tb?.profiles.length ?? 0)}</Stat>
            <Stat label={t("Last synced")}>{ago(sync.thunderbird.last)}</Stat>
          </Stats>
        )}
        <div className="ad-cols">
          <Section title={t("How it works")}>
            <p className="ad-text">{t("Mosaiq Studio adds its own address book, “Mosaiq Studio”, with one mailing list per list. It is read-only in Thunderbird, so your lists are only edited here.")}</p>
          </Section>
          {tb && tb.profiles.length > 0 && (
            <Section title={t("Profiles")}>
              <div className="profiles" role="group" aria-label={t("Thunderbird profiles")}>
                {tb.profiles.map((p) => (
                  <div key={p.path} className="profile-row">
                    <label className="check-row">
                      <input type="checkbox" checked={prefs.profiles.includes(p.path)} onChange={(e) => toggleProfile(p.path, e.target.checked)} />
                      <span className="profile-name">{p.name}</span>
                      {p.default && <Lozenge appearance="information">{t("Default")}</Lozenge>}
                      {p.connected && <Lozenge appearance="success">{t("Address book added")}</Lozenge>}
                    </label>
                    {p.connected && (
                      <Button spacing="compact" appearance="subtle" iconBefore={Trash2} onClick={() => void removeThunderbird(p.path, p.name)} disabled={sync.thunderbird.busy || tb.running}>
                        {t("Remove")}
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            </Section>
          )}
        </div>
        {installed && (
          <Section title={t("Good to know")}>
            <Notes
              items={[
                <>
                  {t("To see changes in Thunderbird without restarting it, add the live address book as well.")}{" "}
                  <button type="button" className="link-btn" onClick={onLive}>
                    {t("Set up the live address book")}
                  </button>
                </>,
                tb?.profiles.some((p) => p.connected) && tb.running ? t("To remove the address book, close Thunderbird first.") : null,
              ]}
            />
          </Section>
        )}
      </div>
    </section>
  );
}

/* ----- Every other mail app ----- */

function OthersPanel({ total }: { total: number }) {
  return (
    <section className="panel app-detail" aria-labelledby="app-others">
      <AppHeader icon={Share2} title={t("Every other mail app")} state={<span className="app-state">{t("Export once, import there")}</span>} />
      <div className="ad-body">
        <p className="ad-text">{t("Export your lists as a file, then import it in the other app. Each guide says where.")}</p>
        <div className="guides">
          {GUIDES.map((g) => {
            const f = FORMATS.find((x) => x.format === g.format);
            return (
              <div key={g.app()} className="guide">
                <div className="guide-text">
                  <b>{g.app()}</b>
                  <span>{g.how()}</span>
                </div>
                <Button spacing="compact" iconBefore={Download} disabled={!total} onClick={() => void exportTo(g.format, null, t("Mail lists"))} tooltip={f?.label()}>
                  {f?.ext.toUpperCase()}
                </Button>
              </div>
            );
          })}
        </div>
        <Notes items={[t("Exports hold every list. To export a single list, use Export on that list.")]} />
      </div>
    </section>
  );
}
