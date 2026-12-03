/*
 * The live address book: a CardDAV server on this PC that mail apps subscribe
 * to once (Thunderbird, eM Client, Evolution, Outlook with CalDav Synchronizer…).
 * It runs in Rust; this panel switches it on, shows how to connect and how to
 * add it in each app.
 */

import { useCallback, useEffect, useState, type ReactNode } from "react";
import { BookUser, CircleCheck, ClipboardCopy, Eye, EyeOff, KeyRound, TriangleAlert } from "lucide-react";
import { copyText } from "../lib/actions";
import * as api from "../lib/api";
import { t } from "../lib/i18n";
import { toast } from "../lib/toast";
import type { DavStatus } from "../lib/types";
import { ago } from "./AppsPage";
import { AppHeader, Notes, Section, Stat, Stats } from "./AppParts";
import { ConfirmDialog } from "./Dialogs";
import { Toggle } from "./SettingsDialog";
import { Button, IconButton } from "./ui/Button";
import { SectionMessage, Spinner } from "./ui/Feedback";

async function copy(text: string, what: string) {
  if (await copyText(text)) toast({ kind: "success", title: t("{0} copied", what) });
  else toast({ kind: "error", title: t("Couldn't copy to the clipboard") });
}

/** The server's state, looked at every 10 seconds so "Last visit" follows the mail apps. */
export function useDav() {
  const [dav, setDav] = useState<DavStatus | null>(null);
  const load = useCallback(() => api.carddavStatus().then(setDav).catch(() => undefined), []);
  useEffect(() => {
    void load();
    const id = window.setInterval(() => void load(), 10_000);
    return () => window.clearInterval(id);
  }, [load]);
  return { dav, setDav };
}

/** The live address book's state in a few words, with its icon. */
export function DavState({ dav, busy }: { dav: DavStatus | null; busy?: boolean }) {
  if (!dav || busy)
    return (
      <span className="app-state">
        <Spinner size={14} /> {t("Looking…")}
      </span>
    );
  if (dav.error)
    return (
      <span className="app-state is-error">
        <TriangleAlert size={14} aria-hidden="true" /> {t("Not running")}
      </span>
    );
  if (!dav.enabled) return <span className="app-state">{t("Off")}</span>;
  return (
    <span className="app-state is-ok">
      <CircleCheck size={14} aria-hidden="true" /> {t("Ready for mail apps")}
    </span>
  );
}

function Credential({ label, value, secret }: { label: string; value: string; secret?: boolean }) {
  const [shown, setShown] = useState(false);
  return (
    <div className="dav-cred">
      <span className="dav-cred-label">{label}</span>
      <code className="dav-cred-value">{secret && !shown ? "•".repeat(12) : value}</code>
      <span className="dav-cred-actions">
        {secret && <IconButton spacing="compact" icon={shown ? EyeOff : Eye} onClick={() => setShown(!shown)} label={shown ? t("Hide") : t("Show")} />}
        <IconButton spacing="compact" icon={ClipboardCopy} onClick={() => void copy(value, label)} label={t("Copy")} />
      </span>
    </div>
  );
}

export function CarddavPanel({ dav, setDav, showDialog }: { dav: DavStatus | null; setDav: (d: DavStatus) => void; showDialog: (d: ReactNode) => void }) {
  const [busy, setBusy] = useState(false);
  const [port, setPort] = useState("");

  useEffect(() => {
    if (dav && !port) setPort(String(dav.port));
  }, [dav, port]);

  async function configure(enabled: boolean, portNo: number, perList: boolean) {
    setBusy(true);
    try {
      const s = await api.carddavConfigure(enabled, portNo, perList);
      setDav(s);
      setPort(String(s.port));
      if (s.error) toast({ kind: "error", title: t("The live address book couldn't start"), description: api.errorText(s.error) });
    } catch (e) {
      toast({ kind: "error", title: t("The live address book couldn't start"), description: api.errorText(e) });
      if (dav) setPort(String(dav.port));
    } finally {
      setBusy(false);
    }
  }

  function commitPort() {
    if (!dav) return;
    const n = Number(port.trim());
    if (!Number.isInteger(n) || n < 1024 || n > 65535) {
      toast({ kind: "error", title: t("Choose a port from 1024 to 65535.") });
      setPort(String(dav.port));
      return;
    }
    if (n !== dav.port) void configure(dav.enabled, n, dav.perList);
  }

  function renewPassword() {
    showDialog(
      <ConfirmDialog
        title={t("Make a new password?")}
        confirmLabel={t("New password")}
        onClose={() => showDialog(null)}
        onConfirm={async () => {
          try {
            setDav(await api.carddavNewPassword());
            toast({ kind: "success", title: t("New password made"), description: t("Enter it in every mail app that uses the live address book.") });
          } catch (e) {
            toast({ kind: "error", title: t("Couldn't make a new password"), description: api.errorText(e) });
          }
        }}
      >
        {t("Mail apps that use the old password can't reach the address book until you enter the new one there.")}
      </ConfirmDialog>,
    );
  }

  const on = !!dav?.enabled;

  return (
    <section className="panel app-detail" aria-labelledby="app-carddav">
      <AppHeader
        icon={BookUser}
        mark="is-carddav"
        title={t("Live address book")}
        state={<DavState dav={dav} busy={busy} />}
        toggle={<Toggle label={t("Share the lists with mail apps on this PC")} checked={on} disabled={!dav || busy} onChange={(v) => dav && void configure(v, dav.port, dav.perList)} />}
        actions={
          on && dav ? (
            <Button iconBefore={KeyRound} onClick={renewPassword}>
              {t("New password…")}
            </Button>
          ) : undefined
        }
      />
      <div className="ad-body">
        {dav?.error && (
          <SectionMessage appearance="danger" title={t("The live address book couldn't start")}>
            {api.errorText(dav.error)}
          </SectionMessage>
        )}
        {dav && on && (
          <Stats>
            <Stat label={t("Shared")}>
              {`${dav.people === 1 ? t("1 person") : t("{0} people", dav.people)} · ${dav.books === 1 ? t("1 address book") : t("{0} address books", dav.books)}`}
            </Stat>
            <Stat label={t("Last visit")}>{dav.lastSeen ? t("{0}, {1}", dav.lastClient ?? "?", ago(dav.lastSeen)) : t("No mail app yet")}</Stat>
          </Stats>
        )}
        <div className="ad-cols">
          <Section title={t("How it works")}>
            <p className="ad-text">
              {t("Mail apps that support CardDAV subscribe to it once and then keep up with every change by themselves, without a restart: Thunderbird, eM Client, Evolution, or Outlook with the CalDav Synchronizer add-on. Only apps on this PC can reach it, with the password below, and it is read-only there.")}
            </p>
          </Section>
          {dav && on && (
            <Section title={t("Connection details")}>
              <div className="dav-creds" role="group" aria-label={t("Connection details")}>
                <Credential label={t("Address")} value={dav.url} />
                <Credential label={t("User name")} value={dav.username} />
                <Credential label={t("Password")} value={dav.password} secret />
              </div>
            </Section>
          )}
        </div>
        {dav && on && (
          <div className="ad-cols">
            <Section title={t("Set it up in your mail app")}>
              <div className="ad-steps">
                <p>
                  <b>Thunderbird</b>
                  <span>
                    {t("Address Book › New Address Book › Add CardDAV Address Book. Enter the user name and the address, then the password when asked. Thunderbird shows the people but not the groups: switch on one address book per list, or keep the Thunderbird sync above for its mailing lists.")}
                  </span>
                </p>
                <p>
                  <b>eM Client</b>
                  <span>{t("Menu › Accounts › Add account › Contacts › CardDAV. Enter the address, user name and password. The lists come in as contact groups.")}</span>
                </p>
                <p>
                  <b>Outlook</b>
                  <span>
                    {t("With the free CalDav Synchronizer add-on, choose a profile of type CardDAV with the address, user name and password, and a contacts folder of its own. The lists come in as contact groups.")}
                  </span>
                </p>
              </div>
            </Section>
            <Section title={t("Options")}>
              <div className="ad-options">
                <div className="ad-option">
                  <div className="settings-label">
                    {t("One address book per list as well")}
                    <span className="settings-hint">{t("For apps that don't show contact groups, like Thunderbird: each list also becomes an address book of its own, with just its people.")}</span>
                  </div>
                  <Toggle label={t("One address book per list as well")} checked={dav.perList} disabled={busy} onChange={(v) => void configure(true, dav.port, v)} />
                </div>
                <label className="field ad-port">
                  <span className="field-label">{t("Port")}</span>
                  <input
                    className="text-input"
                    inputMode="numeric"
                    value={port}
                    aria-label={t("Port")}
                    onChange={(e) => setPort(e.target.value.replace(/\D/g, "").slice(0, 5))}
                    onBlur={commitPort}
                    onKeyDown={(e) => e.key === "Enter" && commitPort()}
                  />
                </label>
              </div>
            </Section>
          </div>
        )}
        <Section title={t("Good to know")}>
          <Notes
            items={[
              t("Mail apps keep their last copy while Mosaiq Studio is closed, and catch up when it's open again. Most check every few minutes; in Thunderbird, set how often under the address book's Properties."),
            ]}
          />
        </Section>
      </div>
    </section>
  );
}
