import { useEffect, useState, type ReactNode } from "react";
import { CircleCheck, Download, FileUp, FolderOpen, Mail, MailPlus, RefreshCw, Share2, Trash2, TriangleAlert } from "lucide-react";
import { exportTo, FORMATS } from "../lib/actions";
import * as api from "../lib/api";
import { locale, t } from "../lib/i18n";
import { useStore } from "../lib/store";
import { loadOutlookStores, outlookOptions, refreshStatus, setOutlookPlace, setPrefs, syncOutlook, syncThunderbird, useSync, type AppState } from "../lib/sync";
import { toast } from "../lib/toast";
import type { ExportFormat, OlLayout, OlStore } from "../lib/types";
import { cx } from "../lib/utils";
import { CarddavCard } from "./CarddavCard";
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

function StateLine({ state, on }: { state: AppState; on: boolean }) {
  if (state.busy)
    return (
      <span className="app-state">
        <Spinner size={14} /> {t("Syncing…")}
      </span>
    );
  if (state.error)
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

/** The accounts to choose from; until Outlook has been asked, just the current choice. */
function storeOptions(stores: OlStore[] | null, current: string): { value: string; label: string }[] {
  if (!stores) return [{ value: current, label: current ? t("Chosen account") : t("Default account") }];
  const def = stores.find((s) => s.isDefault);
  const out = [{ value: "", label: def ? t("{0} (default)", def.name) : t("Default account") }];
  for (const s of stores) if (!s.isDefault) out.push({ value: s.id, label: s.name });
  if (current && !stores.some((s) => s.id === current)) out.push({ value: current, label: t("Account no longer in Outlook") });
  return out;
}

export function AppsPage({ showDialog, onImportFrom }: { showDialog: (d: ReactNode) => void; onImportFrom: (source: GroupSource) => void }) {
  const sync = useSync();
  const { library } = useStore();
  const [checking, setChecking] = useState(false);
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

  async function recheck() {
    setChecking(true);
    await refreshStatus();
    setChecking(false);
  }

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
        {t("The contacts folder “Mosaiq Studio” goes to Outlook's Deleted Items, with the contact groups in it. Your own contacts are not touched, and your lists stay here.")}
      </ConfirmDialog>,
    );
  }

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
    <div className="page apps-page">
      <div className="page-header">
        <h1 className="page-title">{t("Mail apps")}</h1>
        <div className="page-actions">
          <Button iconBefore={RefreshCw} loading={checking} onClick={() => void recheck()}>
            {t("Look again")}
          </Button>
        </div>
      </div>
      <div className="apps-scroll">
        <p className="apps-intro">
          {t("Switch on the mail apps you use: your {0} lists then appear there as contact groups and stay up to date by themselves. Type a list's name in To, and the app fills in everyone.", total)}
        </p>
        <div className="apps-grid">
          <section className={cx("panel app-card", prefs.outlook && "is-on")} aria-labelledby="app-outlook">
            <header className="app-head">
              <span className="app-mark is-outlook" aria-hidden="true">
                <Mail size={18} />
              </span>
              <div className="app-title">
                <h2 id="app-outlook">Outlook</h2>
                {ol?.installed ? (
                  <StateLine state={sync.outlook} on={prefs.outlook} />
                ) : (
                  <span className="app-state">{ol ? t("Classic Outlook isn't installed") : t("Looking…")}</span>
                )}
              </div>
              <Toggle label={t("Keep Outlook up to date")} checked={prefs.outlook && !!ol?.installed} onChange={outlookOn} disabled={!ol?.installed} />
            </header>
            <p className="app-text">
              {prefs.outlookLayout === "main"
                ? t("Each list becomes a contact group, and each person in your lists a contact, in your Contacts folder. People you already have as a contact there are used as they are. Only what Mosaiq Studio made is ever changed.")
                : prefs.outlookLayout === "groups-main"
                  ? t("Each list becomes a contact group in your Contacts folder, so the new Outlook also lists it under “Your contact lists”. The people go into the contacts folder “Mosaiq Studio”. Only what Mosaiq Studio made is ever changed.")
                  : t("Each person in your lists becomes a contact, and each list a contact group, in the contacts folder “Mosaiq Studio”, which Outlook also shows as an address book. Only that folder is ever changed.")}
            </p>
            {ol?.installed && (
              <div className="app-options">
                <label className="field">
                  <span className="field-label">{t("Account")}</span>
                  <Select
                    label={t("Account")}
                    value={prefs.outlookStore}
                    options={storeOptions(sync.outlookStores, prefs.outlookStore)}
                    onChange={(outlookStore) => void setOutlookPlace({ outlookStore })}
                  />
                </label>
                <label className="field">
                  <span className="field-label">{t("Put the lists")}</span>
                  <Select
                    label={t("Put the lists")}
                    value={prefs.outlookLayout}
                    options={[
                      { value: "own" as OlLayout, label: t("In their own folder “Mosaiq Studio”") },
                      { value: "groups-main" as OlLayout, label: t("Groups in Contacts, people in “Mosaiq Studio”") },
                      { value: "main" as OlLayout, label: t("Everything in Contacts") },
                    ]}
                    onChange={(outlookLayout) => void setOutlookPlace({ outlookLayout })}
                  />
                </label>
                <div className="app-option-row">
                  <div className="settings-label">
                    {t("Categories in the lists' colours")}
                    <span className="settings-hint">{t("Each group and its people get a category named after the list, so you can sort and filter by list in Outlook.")}</span>
                  </div>
                  <Toggle label={t("Categories in the lists' colours")} checked={prefs.outlookCategories} onChange={(outlookCategories) => void setOutlookPlace({ outlookCategories })} />
                </div>
              </div>
            )}
            <dl className="facts">
              <div className="fact">
                <dt>{t("Where")}</dt>
                <dd>
                  {prefs.outlookLayout === "main"
                    ? t("People › Contacts")
                    : prefs.outlookLayout === "groups-main"
                      ? t("Groups: People › Contacts · people: People › Contacts › Mosaiq Studio")
                      : t("People › Contacts › Mosaiq Studio")}
                </dd>
              </div>
              <div className="fact">
                <dt>{t("Version")}</dt>
                <dd>{ol?.installed ? (ol.version ? t("Outlook {0} (classic)", ol.version === "16" ? "2016 – 365" : ol.version) : t("Classic")) : "—"}</dd>
              </div>
              <div className="fact">
                <dt>{t("Last synced")}</dt>
                <dd>{ago(sync.outlook.last)}</dd>
              </div>
            </dl>
            {sync.outlook.error && (
              <SectionMessage appearance="danger" title={t("Last sync failed")}>
                {sync.outlook.error}
              </SectionMessage>
            )}
            {sync.outlook.note && <SectionMessage appearance="warning">{sync.outlook.note}</SectionMessage>}
            {ol && !ol.installed && (
              <SectionMessage appearance="information" title={ol.newOutlook ? t("The new Outlook can't be synced") : undefined}>
                {t("Other apps can't add contact groups to the new Outlook for Windows. Use the classic Outlook (Microsoft 365 / Office), or export a CSV file for the new Outlook below.")}
              </SectionMessage>
            )}
            {ol?.installed && prefs.outlookLayout === "own" && (
              <p className="app-hint">
                {t("The new Outlook shows the lists when you type their name in To, and the people under People › Mosaiq Studio; it lists only contact lists from your main Contacts folder under “Your contact lists”.")}
              </p>
            )}
            {ol?.installed && (
              <p className="app-hint">
                {t("Changes reach Outlook within seconds; the suggestions in To of the new Outlook can take a few minutes longer. A list you delete can still be suggested there for up to 14 days, as Exchange keeps deleted items that long: to clear it now, open Deleted Items › Recover items deleted from this folder, select them and delete them.")}
              </p>
            )}
            {ol?.installed && (
              <p className="app-hint">
                {t("Outlook may ask once whether Mosaiq Studio may access it; choose Allow. It doesn't have to be open: it starts in the background for a sync.")}
              </p>
            )}
            <div className="app-actions">
              <Button iconBefore={RefreshCw} loading={sync.outlook.busy} disabled={!ol?.installed || !total} onClick={() => void syncOutlook()}>
                {t("Sync now")}
              </Button>
              <Button iconBefore={FileUp} disabled={!ol?.installed} onClick={() => onImportFrom("outlook")}>
                {t("Import contact groups…")}
              </Button>
              <Button appearance="subtle" iconBefore={Trash2} disabled={!ol?.installed || sync.outlook.busy} onClick={removeOutlook}>
                {t("Remove from Outlook")}
              </Button>
            </div>
          </section>

          <section className={cx("panel app-card", prefs.thunderbird && "is-on")} aria-labelledby="app-thunderbird">
            <header className="app-head">
              <span className="app-mark is-thunderbird" aria-hidden="true">
                <MailPlus size={18} />
              </span>
              <div className="app-title">
                <h2 id="app-thunderbird">Thunderbird</h2>
                {tb?.installed ? (
                  <StateLine state={sync.thunderbird} on={prefs.thunderbird} />
                ) : (
                  <span className="app-state">{tb ? t("Thunderbird isn't installed") : t("Looking…")}</span>
                )}
              </div>
              <Toggle label={t("Keep Thunderbird up to date")} checked={prefs.thunderbird && !!tb?.installed} onChange={thunderbirdOn} disabled={!tb?.installed} />
            </header>
            <p className="app-text">
              {t("Mosaiq Studio adds its own address book, “Mosaiq Studio”, with one mailing list per list. It is read-only in Thunderbird, so your lists are only edited here.")}
            </p>
            {tb && tb.profiles.length > 0 && (
              <div className="profiles" role="group" aria-label={t("Thunderbird profiles")}>
                <span className="field-label">{t("Profiles")}</span>
                {tb.profiles.map((p) => (
                  <div key={p.path} className="profile-row">
                    <label className="check-row">
                      <input type="checkbox" checked={prefs.profiles.includes(p.path)} onChange={(e) => toggleProfile(p.path, e.target.checked)} />
                      <span className="profile-name">{p.name}</span>
                      {p.default && <Lozenge appearance="information">{t("Default")}</Lozenge>}
                      {p.connected && <Lozenge appearance="success">{t("Address book added")}</Lozenge>}
                    </label>
                    {p.connected && (
                      <Button spacing="compact" appearance="subtle" iconBefore={Trash2} onClick={() => void removeThunderbird(p.path, p.name)} disabled={sync.thunderbird.busy}>
                        {t("Remove")}
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            )}
            <dl className="facts">
              <div className="fact">
                <dt>{t("Last synced")}</dt>
                <dd>{ago(sync.thunderbird.last)}</dd>
              </div>
            </dl>
            {tb?.running && prefs.thunderbird && (
              <SectionMessage appearance="warning">{t("Thunderbird is open: it shows the changes after its next start.")}</SectionMessage>
            )}
            {sync.thunderbird.error && (
              <SectionMessage appearance="danger" title={t("Last sync failed")}>
                {sync.thunderbird.error}
              </SectionMessage>
            )}
            {tb && !tb.installed && (
              <SectionMessage appearance="information">{t("No Thunderbird profile was found on this PC. Using Thunderbird elsewhere? Export an LDIF file below.")}</SectionMessage>
            )}
            <div className="app-actions">
              <Button iconBefore={RefreshCw} loading={sync.thunderbird.busy} disabled={!tb?.installed || !prefs.profiles.length || !total} onClick={() => void syncThunderbird()}>
                {t("Sync now")}
              </Button>
              <Button iconBefore={FileUp} disabled={!tb?.installed} onClick={() => onImportFrom("thunderbird")}>
                {t("Import mailing lists…")}
              </Button>
              {tb?.profiles.some((p) => p.connected) && tb.running && (
                <span className="app-hint">{t("To remove the address book, close Thunderbird first.")}</span>
              )}
            </div>
          </section>

          <CarddavCard showDialog={showDialog} />

          <section className="panel app-card app-others" aria-labelledby="app-others">
            <header className="app-head">
              <span className="app-mark" aria-hidden="true">
                <Share2 size={18} />
              </span>
              <div className="app-title">
                <h2 id="app-others">{t("Every other mail app")}</h2>
                <span className="app-state">{t("Export once, import there")}</span>
              </div>
            </header>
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
            <p className="app-hint">
              <FolderOpen size={13} aria-hidden="true" /> {t("Exports hold every list. To export a single list, use Export on that list.")}
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
