/*
 * Making or changing a smart list: which lists its people come from, which
 * lists keep people out, and conditions on their details. The number of
 * people who match shows while you choose.
 */

import { useMemo, useRef, useState } from "react";
import { Plus, Sparkles, X } from "lucide-react";
import { colorVar } from "../lib/colors";
import { t } from "../lib/i18n";
import { evaluate, fieldLabel, opLabel, refreshSmart } from "../lib/smart";
import type { Condition, Library, MailList, RuleField, RuleOp, SmartRule } from "../lib/types";
import { EXTRA_FIELDS } from "../lib/types";
import { compareNames, cx } from "../lib/utils";
import { fieldValues } from "./ContactDialog";
import { Modal } from "./Modal";
import { Button, IconButton } from "./ui/Button";
import { Select } from "./ui/Select";

const FIELDS: RuleField[] = ["company", "department", "domain", "name", "email", "phone", "notes"];
const OPS: RuleOp[] = ["is", "isNot", "contains", "notContains", "empty", "notEmpty"];

function Pills({ lists, chosen, onToggle, label }: { lists: MailList[]; chosen: string[]; onToggle: (id: string) => void; label: string }) {
  return (
    <div className="smart-pills" role="group" aria-label={label}>
      {lists.map((l) => {
        const on = chosen.includes(l.id);
        return (
          <button key={l.id} type="button" className={cx("smart-pill", on && "is-on")} aria-pressed={on} onClick={() => onToggle(l.id)}>
            <span className="dot" style={{ background: colorVar(l.color) }} />
            <span className="smart-pill-name">{l.name}</span>
            <span className="smart-pill-num">{l.members.length}</span>
          </button>
        );
      })}
      {!lists.length && <span className="smart-none">{t("No other lists yet.")}</span>}
    </div>
  );
}

export function SmartListDialog({
  library,
  list,
  defaultName,
  onSave,
  onClose,
}: {
  library: Library;
  /** The smart list being changed; null to make a new one. */
  list: MailList | null;
  defaultName: string;
  onSave: (name: string, rule: SmartRule) => void;
  onClose: () => void;
}) {
  const [name, setName] = useState(list?.name ?? defaultName);
  const [rule, setRule] = useState<SmartRule>(list?.rule ?? { from: [], match: "any", without: [], where: [] });
  const nameRef = useRef<HTMLInputElement>(null);
  const others = useMemo(() => library.lists.filter((l) => l.id !== list?.id).sort((a, b) => compareNames(a.name, b.name)), [library.lists, list?.id]);

  // Who the rule gives right now, with the other smart lists worked out as they stand.
  const preview = useMemo(() => {
    const lib = refreshSmart(library);
    const byId = new Map(lib.lists.map((l) => [l.id, l]));
    const ids = evaluate(lib, rule, (id) => (id === list?.id ? [] : (byId.get(id)?.members ?? null)));
    const contacts = new Map(lib.contacts.map((c) => [c.id, c]));
    return ids.map((id) => contacts.get(id)!).filter(Boolean);
  }, [library, rule, list?.id]);

  const values = useMemo(() => {
    const out: Partial<Record<RuleField, string[]>> = {};
    for (const f of EXTRA_FIELDS) out[f] = fieldValues(library.contacts, f);
    const domains = new Map<string, number>();
    for (const c of library.contacts) {
      const d = c.email.split("@")[1]?.toLowerCase();
      if (d) domains.set(d, (domains.get(d) ?? 0) + 1);
    }
    out.domain = [...domains.entries()].sort((a, b) => b[1] - a[1]).map(([d]) => d);
    return out;
  }, [library.contacts]);

  const toggle = (key: "from" | "without", id: string) => {
    const has = rule[key].includes(id);
    const next = has ? rule[key].filter((x) => x !== id) : [...rule[key], id];
    // A list can't be both a source and kept out.
    const other = key === "from" ? "without" : "from";
    setRule({ ...rule, [key]: next, [other]: rule[other].filter((x) => x !== id) });
  };
  const setCond = (i: number, patch: Partial<Condition>) => setRule({ ...rule, where: rule.where.map((c, k) => (k === i ? { ...c, ...patch } : c)) });

  return (
    <Modal
      title={
        <span className="import-title">
          <Sparkles size={18} aria-hidden="true" />
          {list ? t("Edit smart list") : t("New smart list")}
        </span>
      }
      size="large"
      className="smart-dialog"
      onClose={onClose}
      initialFocus={nameRef}
      footer={
        <>
          <span className="footer-start smart-count" aria-live="polite">
            {preview.length === 1 ? t("1 person matches") : t("{0} people match", preview.length)}
            {preview.length > 0 && (
              <span className="smart-sample">
                {" · "}
                {preview
                  .slice(0, 4)
                  .map((c) => c.name || c.email)
                  .join(", ")}
                {preview.length > 4 ? " …" : ""}
              </span>
            )}
          </span>
          <Button onClick={onClose}>{t("Cancel")}</Button>
          <Button
            appearance="primary"
            iconBefore={Sparkles}
            disabled={!name.trim()}
            onClick={() => {
              onClose();
              onSave(name.trim(), { ...rule, where: rule.where.filter((c) => c.op === "empty" || c.op === "notEmpty" || c.value.trim()) });
            }}
          >
            {list ? t("Save") : t("Create smart list")}
          </Button>
        </>
      }
    >
      <p className="dialog-text">
        {t("A smart list keeps itself up to date: whoever fits the rule is in it, whoever stops fitting leaves. It goes to your mail apps like any other list.")}
      </p>
      <label className="field">
        <span className="field-label">{t("Name")}</span>
        <input ref={nameRef} className="text-input" value={name} onChange={(e) => setName(e.target.value)} />
      </label>

      <section className="smart-step">
        <div className="smart-step-head">
          <span className="field-label">{t("People from")}</span>
          {rule.from.length > 1 && (
            <div className="segmented" role="radiogroup" aria-label={t("People from")}>
              {(["any", "all"] as const).map((m) => (
                <button key={m} type="button" role="radio" aria-checked={rule.match === m} className={cx("segment", rule.match === m && "is-selected")} onClick={() => setRule({ ...rule, match: m })}>
                  {m === "any" ? t("any of these lists") : t("all of these lists")}
                </button>
              ))}
            </div>
          )}
          {!rule.from.length && <span className="smart-hint">{t("None chosen: everyone in your address book")}</span>}
        </div>
        <Pills lists={others} chosen={rule.from} onToggle={(id) => toggle("from", id)} label={t("People from")} />
      </section>

      <section className="smart-step">
        <div className="smart-step-head">
          <span className="field-label">{t("But not if they're in")}</span>
        </div>
        <Pills lists={others} chosen={rule.without} onToggle={(id) => toggle("without", id)} label={t("But not if they're in")} />
      </section>

      <section className="smart-step">
        <div className="smart-step-head">
          <span className="field-label">{t("And only if")}</span>
          {!rule.where.length && <span className="smart-hint">{t("No conditions")}</span>}
        </div>
        {rule.where.map((c, i) => (
          <div key={i} className="smart-cond">
            <Select label={t("Field")} value={c.field} options={FIELDS.map((f) => ({ value: f, label: fieldLabel(f) }))} onChange={(field) => setCond(i, { field })} />
            <Select label={t("Condition")} value={c.op} options={OPS.map((o) => ({ value: o, label: opLabel(o) }))} onChange={(op) => setCond(i, { op })} />
            {c.op === "empty" || c.op === "notEmpty" ? (
              <span />
            ) : (
              <>
                <input
                  className="text-input"
                  value={c.value}
                  aria-label={t("Value")}
                  placeholder={t("Value")}
                  list={values[c.field]?.length ? `smart-values-${i}` : undefined}
                  onChange={(e) => setCond(i, { value: e.target.value })}
                />
                {values[c.field]?.length ? (
                  <datalist id={`smart-values-${i}`}>
                    {values[c.field]!.slice(0, 200).map((v) => (
                      <option key={v} value={v} />
                    ))}
                  </datalist>
                ) : null}
              </>
            )}
            <IconButton icon={X} label={t("Remove condition")} spacing="compact" onClick={() => setRule({ ...rule, where: rule.where.filter((_, k) => k !== i) })} />
          </div>
        ))}
        <Button
          spacing="compact"
          appearance="subtle"
          iconBefore={Plus}
          className="smart-add"
          onClick={() => setRule({ ...rule, where: [...rule.where, { field: values.company?.length ? "company" : "domain", op: "is", value: "" }] })}
        >
          {t("Add a condition")}
        </Button>
      </section>
    </Modal>
  );
}
