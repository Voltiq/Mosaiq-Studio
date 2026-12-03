/*
 * Everything about one person: name, address, company, department, phone
 * and notes. A change here applies in every list they're in.
 */

import { useRef, useState } from "react";
import { UserRound } from "lucide-react";
import { isValidEmail } from "../lib/address";
import { t } from "../lib/i18n";
import type { ContactPatch } from "../lib/library";
import { fieldLabel } from "../lib/smart";
import type { Contact, ExtraField, MailList } from "../lib/types";
import { colorVar } from "../lib/colors";
import { Modal } from "./Modal";
import { Button } from "./ui/Button";

export function ContactDialog({
  contact,
  lists,
  suggestions,
  onSave,
  onClose,
}: {
  contact: Contact;
  /** The lists they're in, shown for context. */
  lists: MailList[];
  /** Values others already have, offered while typing (company, department). */
  suggestions: Partial<Record<ExtraField, string[]>>;
  onSave: (patch: ContactPatch) => void;
  onClose: () => void;
}) {
  const [v, setV] = useState({
    name: contact.name,
    email: contact.email,
    company: contact.company ?? "",
    department: contact.department ?? "",
    phone: contact.phone ?? "",
    notes: contact.notes ?? "",
  });
  const first = useRef<HTMLInputElement>(null);
  const emailOk = isValidEmail(v.email);

  function save() {
    if (!v.email.trim()) return;
    const patch: ContactPatch = {};
    for (const k of Object.keys(v) as (keyof typeof v)[]) {
      const before = (k === "name" || k === "email" ? contact[k] : contact[k] ?? "").trim();
      if (v[k].trim() !== before) patch[k] = v[k];
    }
    onClose();
    if (Object.keys(patch).length) onSave(patch);
  }

  const field = (k: "company" | "department" | "phone", type = "text") => (
    <label className="field">
      <span className="field-label">{fieldLabel(k)}</span>
      <input
        className="text-input"
        type={type}
        value={v[k]}
        list={suggestions[k]?.length ? `contact-${k}` : undefined}
        onChange={(e) => setV({ ...v, [k]: e.target.value })}
      />
      {suggestions[k]?.length ? (
        <datalist id={`contact-${k}`}>
          {suggestions[k]!.slice(0, 200).map((s) => (
            <option key={s} value={s} />
          ))}
        </datalist>
      ) : null}
    </label>
  );

  return (
    <Modal
      title={
        <span className="import-title">
          <UserRound size={18} aria-hidden="true" />
          {contact.name || contact.email}
        </span>
      }
      size="medium"
      onClose={onClose}
      initialFocus={first}
      footer={
        <>
          <span className="footer-start contact-lists">
            {lists.slice(0, 4).map((l) => (
              <span key={l.id} className="list-chip">
                <span className="dot" style={{ background: colorVar(l.color) }} />
                <span className="list-chip-name">{l.name}</span>
              </span>
            ))}
            {lists.length > 4 && <span className="list-chip is-more">+{lists.length - 4}</span>}
          </span>
          <Button onClick={onClose}>{t("Cancel")}</Button>
          <Button appearance="primary" disabled={!v.email.trim()} onClick={save}>
            {t("Save")}
          </Button>
        </>
      }
    >
      <form
        className="contact-form"
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
      >
        <label className="field">
          <span className="field-label">{t("Name")}</span>
          <input ref={first} className="text-input" value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} />
        </label>
        <label className="field">
          <span className="field-label">{t("Email address")}</span>
          <input className="text-input" value={v.email} aria-invalid={!emailOk} onChange={(e) => setV({ ...v, email: e.target.value })} />
          {!emailOk && v.email.trim() && <span className="field-error">{t("This doesn't look like a valid email address")}</span>}
        </label>
        {field("company")}
        {field("department")}
        {field("phone", "tel")}
        <label className="field contact-notes">
          <span className="field-label">{fieldLabel("notes")}</span>
          <textarea className="text-input" rows={3} value={v.notes} onChange={(e) => setV({ ...v, notes: e.target.value })} />
        </label>
        <p className="contact-hint">{lists.length > 1 ? t("Changes apply in all {0} lists this person is in.", lists.length) : t("Changes apply wherever this person is.")}</p>
        <button type="submit" hidden />
      </form>
    </Modal>
  );
}

/** Values the contacts already have for a field, most used first, for suggestions and filters. */
export function fieldValues(contacts: Contact[], field: ExtraField): string[] {
  const counts = new Map<string, { value: string; n: number }>();
  for (const c of contacts) {
    const v = c[field]?.trim();
    if (!v) continue;
    const key = v.toLowerCase();
    const e = counts.get(key) ?? { value: v, n: 0 };
    e.n++;
    counts.set(key, e);
  }
  return [...counts.values()].sort((a, b) => b.n - a.n || a.value.localeCompare(b.value)).map((e) => e.value);
}
