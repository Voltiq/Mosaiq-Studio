/*
 * Checking addresses before a mailing: addresses that can't be right,
 * domains that look misspelt (gmial.com), and, on request, domains that
 * don't exist or take no mail (looked up in the DNS: only the domain names
 * leave the PC). Each problem can be fixed or removed from here.
 */

import { useMemo, useState } from "react";
import { CircleCheck, Globe, MailX, ShieldCheck, Trash2, TriangleAlert, Wand2 } from "lucide-react";
import { isValidEmail, suggestFix } from "../lib/address";
import * as api from "../lib/api";
import { t } from "../lib/i18n";
import type { Contact, DomainCheck } from "../lib/types";
import { Modal } from "./Modal";
import { Button } from "./ui/Button";
import { SectionMessage, Spinner } from "./ui/Feedback";

const domainOf = (email: string) => email.trim().toLowerCase().split("@")[1] ?? "";

/** Remembered while the app runs, so checking again is quick. */
const cache = new Map<string, DomainCheck["status"]>();

function Row({ c, children }: { c: Contact; children?: React.ReactNode }) {
  return (
    <li className="check-row-item">
      <span className="check-who">
        <span className="check-email">{c.email}</span>
        {c.name && <span className="check-name">{c.name}</span>}
      </span>
      <span className="check-actions">{children}</span>
    </li>
  );
}

export function CheckDialog({
  title,
  contacts,
  removeLabel,
  onFix,
  onRemove,
  onClose,
}: {
  title: string;
  contacts: Contact[];
  /** "Remove from this list" or "Remove from every list". */
  removeLabel: string;
  onFix: (fixes: { id: string; email: string }[]) => void;
  onRemove: (ids: string[]) => void;
  onClose: () => void;
}) {
  const [done, setDone] = useState<Set<string>>(new Set());
  const [checks, setChecks] = useState<Map<string, DomainCheck["status"]> | null>(() => {
    const domains = new Set(contacts.map((c) => domainOf(c.email)));
    return [...domains].every((d) => cache.has(d)) && domains.size ? new Map([...domains].map((d) => [d, cache.get(d)!])) : null;
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const left = contacts.filter((c) => !done.has(c.id));
  const invalid = left.filter((c) => !isValidEmail(c.email));
  const typos = useMemo(
    () => left.filter((c) => isValidEmail(c.email)).map((c) => ({ c, fix: suggestFix(c.email) })).filter((x): x is { c: Contact; fix: string } => !!x.fix),
    [left],
  );
  const domains = useMemo(() => [...new Set(contacts.filter((c) => isValidEmail(c.email)).map((c) => domainOf(c.email)))], [contacts]);
  const typoIds = new Set(typos.map((x) => x.c.id));
  const bad = checks ? left.filter((c) => isValidEmail(c.email) && !typoIds.has(c.id) && ["missing", "noMail"].includes(checks.get(domainOf(c.email)) ?? "")) : [];
  const unknown = checks ? domains.filter((d) => checks.get(d) === "unknown").length : 0;

  async function lookUp() {
    setBusy(true);
    setError(null);
    try {
      const r = await api.checkDomains(domains);
      for (const x of r) cache.set(x.domain, x.status);
      setChecks(new Map(r.map((x) => [x.domain, x.status])));
    } catch (e) {
      setError(api.errorText(e));
    } finally {
      setBusy(false);
    }
  }

  const fix = (items: { c: Contact; fix: string }[]) => {
    onFix(items.map((x) => ({ id: x.c.id, email: x.fix })));
    setDone(new Set([...done, ...items.map((x) => x.c.id)]));
  };
  const remove = (cs: Contact[]) => {
    onRemove(cs.map((c) => c.id));
    setDone(new Set([...done, ...cs.map((c) => c.id)]));
  };

  const allGood = !invalid.length && !typos.length && (!checks || !bad.length);

  return (
    <Modal
      title={
        <span className="import-title">
          <ShieldCheck size={18} aria-hidden="true" />
          {title}
        </span>
      }
      size="large"
      className="check-dialog"
      onClose={onClose}
      footer={
        <>
          <span className="footer-start check-summary">
            {contacts.length === 1 ? t("1 address checked") : t("{0} addresses checked", contacts.length)}
            {checks ? ` · ${domains.length === 1 ? t("1 domain looked up") : t("{0} domains looked up", domains.length)}` : ""}
          </span>
          <Button onClick={onClose}>{t("Close")}</Button>
        </>
      }
    >
      {!checks && (
        <div className="check-lookup">
          <Globe size={18} aria-hidden="true" />
          <div>
            <b>{t("Do the domains take mail?")}</b>
            <span>{t("Asks your network's name server (DNS) whether each of the {0} domains exists and has a mail server. Only the domain names leave this PC, never the addresses.", domains.length)}</span>
          </div>
          <Button appearance="primary" loading={busy} disabled={!domains.length} onClick={() => void lookUp()}>
            {t("Look up")}
          </Button>
        </div>
      )}
      {error && <SectionMessage appearance="danger" title={t("The domains couldn't be looked up")}>{error}</SectionMessage>}
      {busy && (
        <p className="check-busy">
          <Spinner size={14} /> {t("Looking up {0} domains…", domains.length)}
        </p>
      )}

      {allGood && (
        <div className="check-good">
          <CircleCheck size={20} aria-hidden="true" />
          {checks ? t("Every address looks right, and every domain takes mail.") : t("No address looks wrong.")}
        </div>
      )}

      {typos.length > 0 && (
        <section className="check-section">
          <header>
            <Wand2 size={15} aria-hidden="true" />
            <h3>{typos.length === 1 ? t("1 probably mistyped") : t("{0} probably mistyped", typos.length)}</h3>
            <Button spacing="compact" onClick={() => fix(typos)}>
              {t("Correct all")}
            </Button>
          </header>
          <ul>
            {typos.map((x) => (
              <Row key={x.c.id} c={x.c}>
                <Button spacing="compact" appearance="subtle" iconBefore={Wand2} onClick={() => fix([x])}>
                  {t("Change to {0}", x.fix)}
                </Button>
              </Row>
            ))}
          </ul>
        </section>
      )}

      {invalid.length > 0 && (
        <section className="check-section">
          <header>
            <TriangleAlert size={15} aria-hidden="true" />
            <h3>{invalid.length === 1 ? t("1 not a valid address") : t("{0} not valid addresses", invalid.length)}</h3>
            <Button spacing="compact" appearance="danger" iconBefore={Trash2} onClick={() => remove(invalid)}>
              {t("Remove all")}
            </Button>
          </header>
          <ul>
            {invalid.map((c) => (
              <Row key={c.id} c={c}>
                <Button spacing="compact" appearance="subtle" iconBefore={Trash2} onClick={() => remove([c])} tooltip={removeLabel}>
                  {t("Remove")}
                </Button>
              </Row>
            ))}
          </ul>
        </section>
      )}

      {bad.length > 0 && (
        <section className="check-section">
          <header>
            <MailX size={15} aria-hidden="true" />
            <h3>{bad.length === 1 ? t("1 address whose domain takes no mail") : t("{0} addresses whose domain takes no mail", bad.length)}</h3>
            <Button spacing="compact" appearance="danger" iconBefore={Trash2} onClick={() => remove(bad)}>
              {t("Remove all")}
            </Button>
          </header>
          <ul>
            {bad.map((c) => (
              <Row key={c.id} c={c}>
                <span className="check-why">{checks?.get(domainOf(c.email)) === "missing" ? t("Domain doesn't exist") : t("No mail server")}</span>
                <Button spacing="compact" appearance="subtle" iconBefore={Trash2} onClick={() => remove([c])} tooltip={removeLabel}>
                  {t("Remove")}
                </Button>
              </Row>
            ))}
          </ul>
        </section>
      )}

      {unknown > 0 && (
        <p className="check-busy">{unknown === 1 ? t("1 domain couldn't be checked (no answer from the name server).") : t("{0} domains couldn't be checked (no answer from the name server).", unknown)}</p>
      )}
    </Modal>
  );
}
