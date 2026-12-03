/*
 * A list's history: who joined and who left, newest first, with the step
 * that did it. Any point can be brought back: the list then looks as it did
 * before that change (and everything after it).
 */

import { useMemo, useState } from "react";
import { History, RotateCcw, UserMinus, UserPlus } from "lucide-react";
import { historyOf } from "../lib/history";
import { locale, t, te } from "../lib/i18n";
import type { HistoryEntry, Library, MailList } from "../lib/types";
import { Modal } from "./Modal";
import { Button } from "./ui/Button";
import { EmptyState } from "./ui/Feedback";

function when(time: number): string {
  return new Date(time).toLocaleString(locale(), { dateStyle: "medium", timeStyle: "short" });
}

function names(people: { name: string; email: string }[], max = 6): string {
  const shown = people.slice(0, max).map((p) => p.name || p.email);
  return shown.join(", ") + (people.length > max ? t(" and {0} more", people.length - max) : "");
}

function Entry({ e, onRestore }: { e: HistoryEntry; onRestore: () => void }) {
  const [open, setOpen] = useState(false);
  const total = (e.added?.length ?? 0) + (e.removed?.length ?? 0);
  return (
    <li className="history-entry">
      <div className="history-when">
        <span>{when(e.time)}</span>
        {e.label && <span className="history-label">{te(e.label)}</span>}
      </div>
      <div className="history-what">
        {!!e.added?.length && (
          <p className="history-line is-added">
            <UserPlus size={14} aria-hidden="true" />
            <span>
              <b>{e.added.length === 1 ? t("1 added") : t("{0} added", e.added.length)}</b> {open ? names(e.added, 1000) : names(e.added)}
            </span>
          </p>
        )}
        {!!e.removed?.length && (
          <p className="history-line is-removed">
            <UserMinus size={14} aria-hidden="true" />
            <span>
              <b>{e.removed.length === 1 ? t("1 removed") : t("{0} removed", e.removed.length)}</b> {open ? names(e.removed, 1000) : names(e.removed)}
            </span>
          </p>
        )}
        {total > 6 && !open && (
          <button type="button" className="link-btn" onClick={() => setOpen(true)}>
            {t("Show everyone")}
          </button>
        )}
      </div>
      <Button spacing="compact" appearance="subtle" iconBefore={RotateCcw} onClick={onRestore} tooltip={t("The list goes back to how it was before this change, and the changes after it are undone too.")}>
        {t("Go back to before")}
      </Button>
    </li>
  );
}

export function HistoryDialog({ library, list, onRestore, onClose }: { library: Library; list: MailList; onRestore: (entry: HistoryEntry) => void; onClose: () => void }) {
  const entries = useMemo(() => historyOf(library, list.id).slice().reverse(), [library, list.id]);
  return (
    <Modal
      title={
        <span className="import-title">
          <History size={18} aria-hidden="true" />
          {t("History of “{0}”", list.name)}
        </span>
      }
      size="large"
      className="history-dialog"
      onClose={onClose}
      footer={
        <>
          <span className="footer-start history-note">{t("Going back is a change like any other: Ctrl+Z undoes it.")}</span>
          <Button onClick={onClose}>{t("Close")}</Button>
        </>
      }
    >
      {entries.length ? (
        <ol className="history-list">
          {entries.map((e, i) => (
            <Entry
              key={`${e.time}-${i}`}
              e={e}
              onRestore={() => {
                onClose();
                onRestore(e);
              }}
            />
          ))}
        </ol>
      ) : (
        <EmptyState icon={History} title={t("Nothing yet")} compact>
          {t("From now on, every time someone joins or leaves this list, it's noted here with the date.")}
        </EmptyState>
      )}
    </Modal>
  );
}
