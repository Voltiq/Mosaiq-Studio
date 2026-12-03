import { useMemo, useRef, useState, type ReactNode } from "react";
import { Check, Search } from "lucide-react";
import { colorVar } from "../lib/colors";
import { t } from "../lib/i18n";
import type { MailList } from "../lib/types";
import { compareNames, cx } from "../lib/utils";
import { Modal } from "./Modal";
import { Button } from "./ui/Button";

/** A question with Cancel as the safe default. */
export function ConfirmDialog({
  title,
  children,
  confirmLabel,
  danger,
  onConfirm,
  onClose,
  check,
}: {
  title: string;
  children: ReactNode;
  confirmLabel: string;
  danger?: boolean;
  onConfirm: (checked: boolean) => void;
  onClose: () => void;
  /** An optional tick box, such as "Don't ask again". */
  check?: string;
}) {
  const cancel = useRef<HTMLButtonElement>(null);
  const [checked, setChecked] = useState(false);
  return (
    <Modal
      title={title}
      role="alertdialog"
      onClose={onClose}
      initialFocus={cancel}
      footer={
        <>
          <Button ref={cancel} onClick={onClose}>
            {t("Cancel")}
          </Button>
          <Button
            appearance={danger ? "danger" : "primary"}
            onClick={() => {
              onClose();
              onConfirm(checked);
            }}
          >
            {confirmLabel}
          </Button>
        </>
      }
    >
      <div className="dialog-text">{children}</div>
      {check && (
        <label className="check-row">
          <input type="checkbox" checked={checked} onChange={(e) => setChecked(e.target.checked)} />
          {check}
        </label>
      )}
    </Modal>
  );
}

/** Choose a list (to copy or move addresses into, say), or start a new one. */
export function ListPicker({
  title,
  lists,
  exclude,
  actionLabel,
  onPick,
  onNew,
  onClose,
}: {
  title: string;
  lists: MailList[];
  exclude?: string;
  actionLabel: string;
  onPick: (id: string) => void;
  onNew?: (name: string) => void;
  onClose: () => void;
}) {
  const [q, setQ] = useState("");
  const [chosen, setChosen] = useState<string | null>(null);
  const shown = useMemo(
    () =>
      lists
        // Smart lists fill themselves: nobody can be put into one by hand.
        .filter((l) => !l.rule && l.id !== exclude && l.name.toLowerCase().includes(q.trim().toLowerCase()))
        .sort((a, b) => compareNames(a.name, b.name)),
    [lists, exclude, q],
  );
  const exact = lists.some((l) => l.name.trim().toLowerCase() === q.trim().toLowerCase());
  const go = () => {
    if (chosen) {
      onClose();
      onPick(chosen);
    } else if (q.trim() && !exact && onNew) {
      onClose();
      onNew(q.trim());
    }
  };
  return (
    <Modal
      title={title}
      onClose={onClose}
      footer={
        <>
          <Button onClick={onClose}>{t("Cancel")}</Button>
          <Button appearance="primary" disabled={!chosen && !(q.trim() && !exact && onNew)} onClick={go}>
            {!chosen && q.trim() && !exact && onNew ? t("Create “{0}”", q.trim()) : actionLabel}
          </Button>
        </>
      }
    >
      <div className="search-input">
        <Search size={15} aria-hidden="true" />
        <input
          className="text-input"
          placeholder={onNew ? t("Find a list, or name a new one") : t("Find a list")}
          aria-label={t("Find a list")}
          value={q}
          autoFocus
          onChange={(e) => {
            setQ(e.target.value);
            setChosen(null);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              if (!chosen && shown.length === 1) {
                onClose();
                onPick(shown[0].id);
              } else go();
            } else if (e.key === "ArrowDown" && shown.length) {
              e.preventDefault();
              setChosen(shown[0].id);
              (document.querySelector(".picker-row") as HTMLElement | null)?.focus();
            }
          }}
        />
      </div>
      <div className="picker" role="listbox" aria-label={t("Lists")}>
        {shown.map((l) => (
          <button
            key={l.id}
            type="button"
            role="option"
            aria-selected={chosen === l.id}
            className={cx("picker-row", chosen === l.id && "is-on")}
            onClick={() => setChosen(l.id)}
            onDoubleClick={() => {
              onClose();
              onPick(l.id);
            }}
            onKeyDown={(e) => {
              const rows = [...document.querySelectorAll<HTMLElement>(".picker-row")];
              const i = rows.indexOf(e.currentTarget);
              if (e.key === "ArrowDown" || e.key === "ArrowUp") {
                e.preventDefault();
                const next = rows[i + (e.key === "ArrowDown" ? 1 : -1)];
                if (next) {
                  next.focus();
                  next.click();
                }
              } else if (e.key === "Enter") {
                e.preventDefault();
                onClose();
                onPick(l.id);
              }
            }}
          >
            <span className="dot" style={{ background: colorVar(l.color) }} />
            <span className="cell-text">{l.name}</span>
            <span className="picker-count">{l.members.length}</span>
            {chosen === l.id && <Check size={15} aria-hidden="true" />}
          </button>
        ))}
        {!shown.length && <p className="picker-empty">{onNew && q.trim() ? t("No list called “{0}” yet.", q.trim()) : t("No lists found.")}</p>}
      </div>
    </Modal>
  );
}
