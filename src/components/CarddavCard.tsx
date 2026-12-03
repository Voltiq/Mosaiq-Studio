/*
 * The live address book: a CardDAV server on this PC that mail apps subscribe
 * to once (Thunderbird, eM Client, Evolution, Outlook with CalDav Synchronizer…).
 * It runs in Rust; this card switches it on, shows where it is and how to add it.
 */

import { useEffect, useState } from "react";
import { BookUser, CircleCheck, ClipboardCopy, Eye, EyeOff, KeyRound, TriangleAlert } from "lucide-react";
import { copyText } from "../lib/actions";
import * as api from "../lib/api";
import { t } from "../lib/i18n";
import { toast } from "../lib/toast";
import type { DavStatus } from "../lib/types";
import { cx } from "../lib/utils";
import { ago } from "./AppsPage";
import { ConfirmDialog } from "./Dialogs";
import { Toggle } from "./SettingsDialog";
import { Button, IconButton } from "./ui/Button";
import { SectionMessage, Spinner } from "./ui/Feedback";
import type { ReactNode } from "react";

async function copy(text: string, what: string) {
  if (await copyText(text)) toast({ kind: "success", title: t("{0} copied", what) });
  else toast({ kind: "error", title: t("Couldn't copy to the clipboard") });
}

function Credential({ label, value, secret }: { label: string; value: string; secret?: boolean }) {
  const [shown, setShown] = useState(false);
  return (
    <div className="dav-cred">
      <span className="dav-cred-label">{label}</span>
      <code className="dav-cred-value">{secret && !shown ? "•".repeat(Math.min(value.length, 23)) : value}</code>
      <span className="dav-cred-actions">
        {secret && (
          <IconButton spacing="compact" icon={shown ? EyeOff : Eye} onClick={() => setShown(!shown)} label={shown ? t("Hide") : t("Show")} />
        )}
        <IconButton spacing="compact" icon={ClipboardCopy} onClick={() => void copy(value, label)} label={t("Copy")} />
      </span>
    </div>
  );
}

export function CarddavCard({ showDialog }: { showDialog: (d: ReactNode) => void }) {
  const [dav, setDav] = useState<DavStatus | null>(null);
  const [busy, setBusy] = useState(false);
  const [port, setPort] = useState("");

  useEffect(() => {
    let live = true;
    const load = () =>
      api
        .carddavStatus()
        .then((s) => {
          if (!live) return;
          setDav(s);
          setPort((p) => p || String(s.port));
        })
        .catch(() => undefined);
    void load();
    // "Last visit" follows the mail apps' calls.
    const id = window.setInterval(load, 10_000);
    return () => {
      live = false;
      window.clearInterval(id);
    };
  }, []);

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
  let state: ReactNode;
  if (!dav || busy)
    state = (
      <span className="app-state">
        <Spinner size={14} /> {t("Looking…")}
      </span>
    );
  else if (dav.error)
    state = (
      <span className="app-state is-error">
        <TriangleAlert size={14} aria-hidden="true" /> {t("Not running")}
      </span>
    );
  else if (!on) state = <span className="app-state">{t("Off")}</span>;
  else
    state = (
      <span className="app-state is-ok">
        <CircleCheck size={14} aria-hidden="true" /> {t("Ready for mail apps")}
      </span>
    );

  return (
    <section className={cx("panel app-card", on && "is-on")} aria-labelledby="app-carddav">
      <header className="app-head">
        <span className="app-mark is-carddav" aria-hidden="true">
          <BookUser size={18} />
        </span>
        <div className="app-title">
          <h2 id="app-carddav">{t("Live address book")}</h2>
          {state}
        </div>
        <Toggle label={t("Share the lists with mail apps on this PC")} checked={on} disabled={!dav || busy} onChange={(v) => dav && void configure(v, dav.port, dav.perList)} />
      </header>
      <p className="app-text">
        {t("Mail apps that support CardDAV subscribe to it once and then keep up with every change by themselves, without a restart: Thunderbird, eM Client, Evolution, or Outlook with the CalDav Synchronizer add-on. Only apps on this PC can reach it, with the password below, and it is read-only there.")}
      </p>
      {dav && on && (
        <>
          <div className="dav-creds" role="group" aria-label={t("Live address book")}>
            <Credential label={t("Address")} value={dav.url} />
            <Credential label={t("User name")} value={dav.username} />
            <Credential label={t("Password")} value={dav.password} secret />
          </div>
          <div className="app-options">
            <label className="field">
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
            <div className="field dav-renew">
              <span className="field-label">{t("Password")}</span>
              <Button iconBefore={KeyRound} onClick={renewPassword}>
                {t("New password…")}
              </Button>
            </div>
            <div className="app-option-row">
              <div className="settings-label">
                {t("One address book per list as well")}
                <span className="settings-hint">{t("For apps that don't show contact groups, like Thunderbird: each list also becomes an address book of its own, with just its people.")}</span>
              </div>
              <Toggle label={t("One address book per list as well")} checked={dav.perList} disabled={busy} onChange={(v) => void configure(true, dav.port, v)} />
            </div>
          </div>
          <dl className="facts">
            <div className="fact">
              <dt>{t("Shared")}</dt>
              <dd>{`${dav.people === 1 ? t("1 person") : t("{0} people", dav.people)} · ${dav.books === 1 ? t("1 address book") : t("{0} address books", dav.books)}`}</dd>
            </div>
            <div className="fact">
              <dt>{t("Last visit")}</dt>
              <dd>{dav.lastSeen ? t("{0}, {1}", dav.lastClient ?? "?", ago(dav.lastSeen)) : t("No mail app yet")}</dd>
            </div>
          </dl>
        </>
      )}
      {dav?.error && (
        <SectionMessage appearance="danger" title={t("The live address book couldn't start")}>
          {api.errorText(dav.error)}
        </SectionMessage>
      )}
      {dav && on && (
        <div className="dav-guides">
          <p>
            <b>Thunderbird</b> {t("Address Book › New Address Book › Add CardDAV Address Book. Enter the user name and the address, then the password when asked. Thunderbird shows the people but not the groups: switch on one address book per list, or keep the Thunderbird sync above for its mailing lists.")}
          </p>
          <p>
            <b>eM Client</b> {t("Menu › Accounts › Add account › Contacts › CardDAV. Enter the address, user name and password. The lists come in as contact groups.")}
          </p>
          <p>
            <b>Outlook</b> {t("With the free CalDav Synchronizer add-on, choose a profile of type CardDAV with the address, user name and password, and a contacts folder of its own. The lists come in as contact groups.")}
          </p>
        </div>
      )}
      <p className="app-hint">{t("Mail apps keep their last copy while Mosaiq Studio is closed, and catch up when it's open again. Most check every few minutes; in Thunderbird, set how often under the address book's Properties.")}</p>
    </section>
  );
}
