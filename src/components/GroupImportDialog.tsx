import { useEffect, useMemo, useState } from "react";
import { FileUp, Mail, MailPlus, RefreshCw, Search, Users } from "lucide-react";
import { emailKey, isValidEmail } from "../lib/address";
import * as api from "../lib/api";
import { COLORS, nextColor } from "../lib/colors";
import { apply } from "../lib/edit";
import { t } from "../lib/i18n";
import * as L from "../lib/library";
import { useStore } from "../lib/store";
import type { SourceGroup } from "../lib/types";
import { cx } from "../lib/utils";
import { Modal } from "./Modal";
import { Button } from "./ui/Button";
import { SectionMessage, Spinner } from "./ui/Feedback";

export type GroupSource = "outlook" | "thunderbird";

/** "account > Kontakte > Arbeit" as the script writes it, with the arrows the interface uses. */
const prettyPath = (s: string) => s.replace(/\s+>\s+/g, " › ");

/**
 * Bringing existing contact groups (Outlook) or mailing lists (Thunderbird) in as lists:
 * every group found is shown with where it is and how many people it has; the ones ticked
 * become lists (or are added to a list of the same name).
 */
export function GroupImportDialog({ source, onClose, onDone }: { source: GroupSource; onClose: () => void; onDone: (listIds: string[]) => void }) {
  const { library } = useStore();
  const [groups, setGroups] = useState<SourceGroup[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [chosen, setChosen] = useState<Set<string>>(new Set());
  const [q, setQ] = useState("");
  const [loadCount, setLoadCount] = useState(0);
  const appName = source === "outlook" ? "Outlook" : "Thunderbird";

  useEffect(() => {
    let live = true;
    setGroups(null);
    setError(null);
    (source === "outlook" ? api.outlookGroups() : api.thunderbirdGroups())
      .then((g) => {
        if (!live) return;
        setGroups(g);
        // Groups with people in them are ticked to start with.
        setChosen(new Set(g.filter((x) => x.members.length).map((x) => x.id)));
      })
      .catch((e) => live && setError(api.errorText(e)));
    return () => {
      live = false;
    };
  }, [source, loadCount]);

  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return (groups ?? []).filter((g) => !needle || g.name.toLowerCase().includes(needle) || g.source.toLowerCase().includes(needle));
  }, [groups, q]);

  const existingNames = useMemo(() => new Set(library.lists.filter((l) => !l.rule).map((l) => l.name.trim().toLowerCase())), [library.lists]);
  const picked = (groups ?? []).filter((g) => chosen.has(g.id));
  const people = useMemo(() => {
    const set = new Set<string>();
    for (const g of picked) for (const m of g.members) if (isValidEmail(m.email)) set.add(emailKey(m.email));
    return set.size;
  }, [picked]);

  function toggle(id: string) {
    const next = new Set(chosen);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setChosen(next);
  }

  function run() {
    // One row per address, with every chosen group it is in; each group becomes (or joins) the list of its name.
    const rows = new Map<string, L.ImportRow>();
    let invalid = 0;
    const empty: string[] = [];
    for (const g of picked) {
      const name = g.name.trim() || t("Untitled list");
      if (!g.members.length) empty.push(name);
      for (const m of g.members) {
        if (!isValidEmail(m.email)) {
          invalid++;
          continue;
        }
        const key = emailKey(m.email);
        const row = rows.get(key) ?? { email: m.email.trim(), name: m.name.trim(), lists: [] };
        if (!row.name && m.name.trim()) row.name = m.name.trim();
        if (!row.lists.includes(name)) row.lists.push(name);
        rows.set(key, row);
      }
    }
    const start = nextColor(library.lists.map((l) => l.color));
    const colors = [...COLORS.slice(COLORS.indexOf(start as (typeof COLORS)[number])), ...COLORS];
    let r = L.importRows(library, [...rows.values()], { kind: "split", fallback: t("Untitled list"), colors });
    // A chosen group without people still becomes a list.
    let lib = r.lib;
    for (const name of empty) {
      if (!lib.lists.some((l) => !l.rule && l.name.trim().toLowerCase() === name.toLowerCase())) {
        const c = L.createList(lib, name, colors[(r.created + empty.indexOf(name)) % colors.length]);
        lib = c.lib;
        r = { ...r, lib, created: r.created + 1, lists: [...r.lists, c.id] };
      }
    }
    const parts = [
      r.created ? (r.created === 1 ? t("1 new list") : t("{0} new lists", r.created)) : "",
      r.already ? t("{0} were already there", r.already) : "",
      r.blocked ? t("{0} unsubscribed left out", r.blocked) : "",
      invalid ? t("{0} without a usable address", invalid) : "",
    ].filter(Boolean);
    const imported = rows.size - r.blocked;
    apply(r.lib, t("Import from {0}", appName), {
      title: imported === 1 ? t("1 address imported") : t("{0} addresses imported", imported),
      description: parts.join(" · ") || undefined,
    });
    onClose();
    onDone(r.lists);
  }

  const Icon = source === "outlook" ? Mail : MailPlus;

  return (
    <Modal
      title={
        <span className="import-title">
          <Icon size={18} aria-hidden="true" />
          {source === "outlook" ? t("Import contact groups from Outlook") : t("Import mailing lists from Thunderbird")}
        </span>
      }
      size="large"
      className="import-dialog"
      onClose={onClose}
      footer={
        <>
          <span className="footer-start import-summary" aria-live="polite">
            {groups && (picked.length === 1 ? t("1 group, {0} addresses", people) : t("{0} groups, {1} addresses", picked.length, people))}
          </span>
          <Button onClick={onClose}>{t("Cancel")}</Button>
          <Button appearance="primary" iconBefore={FileUp} disabled={!picked.length} onClick={run}>
            {picked.length === 1 ? t("Import 1 group") : t("Import {0} groups", picked.length)}
          </Button>
        </>
      }
    >
      {groups === null && !error && (
        <div className="group-loading">
          <Spinner size={18} />
          {source === "outlook" ? t("Looking through every account and contacts folder in Outlook…") : t("Looking through every Thunderbird address book…")}
        </div>
      )}
      {error && (
        <SectionMessage
          appearance="danger"
          title={source === "outlook" ? t("Couldn't read the contact groups") : t("Couldn't read the mailing lists")}
          actions={
            <Button spacing="compact" iconBefore={RefreshCw} onClick={() => setLoadCount((n) => n + 1)}>
              {t("Try again")}
            </Button>
          }
        >
          {error}
        </SectionMessage>
      )}
      {groups && groups.length === 0 && (
        <SectionMessage appearance="information" title={source === "outlook" ? t("No contact groups found") : t("No mailing lists found")}>
          {source === "outlook"
            ? t("Outlook has no contact groups apart from the ones Mosaiq Studio keeps there.")
            : t("The Thunderbird address books have no mailing lists apart from the ones Mosaiq Studio keeps there.")}
        </SectionMessage>
      )}
      {groups && groups.length > 0 && (
        <>
          <p className="dialog-hint">
            {t("Each group you tick becomes a list. A group with the same name as one of your lists is added to that list. Nothing is changed in {0}.", appName)}
          </p>
          <div className="group-tools">
            <div className="search-input">
              <Search size={15} aria-hidden="true" />
              <input className="text-input" value={q} placeholder={t("Find a group")} aria-label={t("Find a group")} onChange={(e) => setQ(e.target.value)} />
            </div>
            <Button spacing="compact" onClick={() => setChosen(new Set(groups.map((g) => g.id)))}>
              {t("Select all")}
            </Button>
            <Button spacing="compact" appearance="subtle" onClick={() => setChosen(new Set())}>
              {t("Select none")}
            </Button>
          </div>
          <div className="group-list" role="group" aria-label={t("Groups")}>
            {shown.map((g) => {
              const valid = g.members.filter((m) => isValidEmail(m.email)).length;
              const merges = existingNames.has(g.name.trim().toLowerCase());
              return (
                <label key={g.id} className={cx("group-row", chosen.has(g.id) && "is-on")}>
                  <input type="checkbox" checked={chosen.has(g.id)} onChange={() => toggle(g.id)} />
                  <span className="group-text">
                    <b>{g.name || t("Untitled list")}</b>
                    <span>{prettyPath(g.source)}</span>
                  </span>
                  {merges && <span className="lozenge lozenge-information">{t("Adds to your list")}</span>}
                  <span className="group-count" data-tooltip={valid < g.members.length ? t("{0} without a usable address", g.members.length - valid) : undefined}>
                    <Users size={13} aria-hidden="true" />
                    {valid}
                  </span>
                </label>
              );
            })}
            {!shown.length && <p className="picker-empty">{t("No group matches “{0}”.", q)}</p>}
          </div>
        </>
      )}
    </Modal>
  );
}
