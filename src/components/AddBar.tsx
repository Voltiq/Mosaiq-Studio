import { forwardRef, useImperativeHandle, useMemo, useRef, useState } from "react";
import { CornerDownLeft, UserPlus } from "lucide-react";
import { isValidEmail, parseAddresses, type Parsed } from "../lib/address";
import { t } from "../lib/i18n";
import { cx } from "../lib/utils";

export interface AddBarHandle {
  focus: () => void;
}

/**
 * The field at the top of a list: type one address or paste a hundred, in
 * any form, and Enter adds them. While typing it says what it found.
 */
export const AddBar = forwardRef<AddBarHandle, { onAdd: (people: Parsed[]) => void; listName: string }>(function AddBar({ onAdd, listName }, ref) {
  const [text, setText] = useState("");
  const area = useRef<HTMLTextAreaElement>(null);
  useImperativeHandle(ref, () => ({ focus: () => area.current?.focus() }), []);

  const found = useMemo(() => parseAddresses(text), [text]);
  const valid = found.filter((p) => isValidEmail(p.email));
  const invalid = found.length - valid.length;

  function add() {
    if (!found.length) return;
    onAdd(found);
    setText("");
    resize("");
  }

  function resize(value: string) {
    const el = area.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = value ? `${Math.min(el.scrollHeight, 132)}px` : "";
  }

  return (
    <div className={cx("addbar", text && "has-text")}>
      <UserPlus size={17} className="addbar-icon" aria-hidden="true" />
      <textarea
        ref={area}
        rows={1}
        value={text}
        placeholder={t("Add addresses: type or paste them, any format: anna@firma.de, Ben Meier <ben@firma.de>…")}
        aria-label={t("Add addresses to {0}", listName)}
        spellCheck={false}
        onChange={(e) => {
          setText(e.target.value);
          resize(e.target.value);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            add();
          } else if (e.key === "Escape" && text) {
            e.stopPropagation();
            setText("");
            resize("");
          }
        }}
      />
      {text && (
        <span className={cx("addbar-found", !found.length && "is-none")} aria-live="polite">
          {found.length === 0
            ? t("No address yet")
            : invalid
              ? t("{0} addresses, {1} look wrong", found.length, invalid)
              : found.length === 1
                ? t("1 address")
                : t("{0} addresses", found.length)}
        </span>
      )}
      <button type="button" className="btn btn-primary btn-compact addbar-add" disabled={!found.length} onClick={add} data-tooltip={t("Add")} data-tooltip-kbd="Enter">
        <CornerDownLeft size={15} aria-hidden="true" />
        <span className="btn-label">{t("Add")}</span>
      </button>
    </div>
  );
});
