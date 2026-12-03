import { useMemo, useState } from "react";
import { ChevronDown, ChevronRight, CircleAlert, FileSpreadsheet, FileUp } from "lucide-react";
import { COLORS, nextColor } from "../lib/colors";
import { apply } from "../lib/edit";
import { build, columnLetter, fileTables, guessFor, splitSummary, width, type Mapping } from "../lib/importer";
import { t } from "../lib/i18n";
import * as L from "../lib/library";
import { useStore } from "../lib/store";
import { EXTRA_FIELDS, type ExtraField, type ImportFile } from "../lib/types";
import { fieldLabel } from "../lib/smart";
import { cx } from "../lib/utils";
import { Modal } from "./Modal";
import { Button } from "./ui/Button";
import { Select } from "./ui/Select";

type Dest = "new" | "existing" | "split";

/**
 * Bringing addresses in from a file: which sheet, which columns, and where
 * they go (a new list, an existing one, or one list per value of a column),
 * with a live preview of what will be imported.
 */
export function ImportDialog({ file, into, onClose, onDone }: { file: ImportFile; into: string | null; onClose: () => void; onDone: (listIds: string[]) => void }) {
  const { library } = useStore();
  const targets = library.lists.filter((l) => !l.rule);
  const tables = useMemo(() => fileTables(file), [file]);
  const firstWithRows = Math.max(0, tables.findIndex((tb) => tb.rows.length > 0));
  const [m, setM] = useState<Mapping>(() => guessFor(file, tables, firstWithRows));
  const [dest, setDest] = useState<Dest>(() => (into ? "existing" : m.split >= 0 ? "split" : "new"));
  const [target, setTarget] = useState<string>(into ?? targets[0]?.id ?? "");
  const [details, setDetails] = useState(() => EXTRA_FIELDS.some((f) => m.extra[f] >= 0));
  const defaultName = (i: number) => (tables.length > 1 && file.kind === "sheet" ? `${file.name} – ${tables[i]?.name ?? ""}` : file.name);
  const [newName, setNewName] = useState(() => defaultName(firstWithRows));
  const [nameTouched, setNameTouched] = useState(false);

  const table = tables[m.table] ?? { name: "", rows: [] };
  const cols = width(table);
  const built = useMemo(() => build(table, { ...m, split: dest === "split" ? m.split : -1 }), [table, m, dest]);
  const groups = useMemo(() => (dest === "split" ? splitSummary(built.rows) : []), [built, dest]);
  const withoutList = dest === "split" ? built.rows.filter((r) => !r.lists.length).length : 0;

  const colLabel = (i: number) => {
    const head = m.header ? table.rows[0]?.[i] : "";
    const sample = table.rows.slice(m.header ? 1 : 0).find((r) => (r[i] ?? "").trim())?.[i] ?? "";
    const text = (head || sample || "").trim();
    return `${columnLetter(i)}${text ? ` · ${text.length > 32 ? `${text.slice(0, 31)}…` : text}` : ""}`;
  };
  const colOptions = Array.from({ length: cols }, (_, i) => ({ value: i, label: colLabel(i) }));
  const noneOption = { value: -1, label: t("None") };

  function chooseTable(i: number) {
    const g = guessFor(file, tables, i);
    setM(g);
    if (EXTRA_FIELDS.some((f) => g.extra[f] >= 0)) setDetails(true);
    if (!nameTouched) setNewName(defaultName(i));
    if (!into) setDest(g.split >= 0 ? "split" : "new");
  }

  function run() {
    const used = library.lists.map((l) => l.color);
    const r = L.importRows(
      library,
      built.rows,
      dest === "existing"
        ? { kind: "existing", id: target }
        : dest === "new"
          ? { kind: "new", name: newName.trim() || file.name, color: nextColor(used) }
          : { kind: "split", fallback: newName.trim() || file.name, colors: rotate(nextColor(used)) },
    );
    const parts = [
      r.created > 1 ? t("{0} new lists", r.created) : "",
      r.already ? t("{0} were already there", r.already) : "",
      built.invalid.length ? t("{0} invalid skipped", built.invalid.length) : "",
      r.blocked ? t("{0} unsubscribed left out", r.blocked) : "",
    ].filter(Boolean);
    apply(r.lib, t("Import"), {
      title: built.rows.length - r.blocked === 1 ? t("1 address imported") : t("{0} addresses imported", built.rows.length - r.blocked),
      description: parts.join(" · ") || undefined,
    });
    onClose();
    onDone(r.lists);
  }

  const canImport = built.rows.length > 0 && (dest !== "existing" || targets.some((l) => l.id === target)) && (dest !== "split" || m.split >= 0);

  return (
    <Modal
      title={
        <span className="import-title">
          <FileSpreadsheet size={18} aria-hidden="true" />
          {t("Import “{0}”", file.name)}
        </span>
      }
      size="large"
      className="import-dialog"
      onClose={onClose}
      footer={
        <>
          <span className="footer-start import-summary" aria-live="polite">
            {built.rows.length === 1 ? t("1 address ready") : t("{0} addresses ready", built.rows.length)}
            {built.invalid.length > 0 && <span className="text-danger"> · {t("{0} invalid", built.invalid.length)}</span>}
            {built.duplicates > 0 && <span> · {built.duplicates === 1 ? t("1 duplicate") : t("{0} duplicates", built.duplicates)}</span>}
            {built.empty > 0 && <span> · {built.empty === 1 ? t("1 row without an address") : t("{0} rows without an address", built.empty)}</span>}
          </span>
          <Button onClick={onClose}>{t("Cancel")}</Button>
          <Button appearance="primary" iconBefore={FileUp} disabled={!canImport} onClick={run}>
            {built.rows.length === 1 ? t("Import 1 address") : t("Import {0} addresses", built.rows.length)}
          </Button>
        </>
      }
    >
      <div className="import-grid">
        {tables.length > 1 && (
          <label className="field">
            <span className="field-label">{t("Sheet")}</span>
            <Select
              label={t("Sheet")}
              value={m.table}
              options={tables.map((tb, i) => ({ value: i, label: `${tb.name} (${tb.rows.length})` }))}
              onChange={chooseTable}
            />
          </label>
        )}
        <label className="field">
          <span className="field-label">{t("Email address in")}</span>
          <Select label={t("Email address in")} value={m.email} options={colOptions} onChange={(email) => setM({ ...m, email })} />
        </label>
        <label className="field">
          <span className="field-label">{t("Name in")}</span>
          <Select label={t("Name in")} value={m.name} options={[noneOption, ...colOptions]} onChange={(name) => setM({ ...m, name, name2: name < 0 ? -1 : m.name2 })} />
        </label>
        <label className="field">
          <span className="field-label">{t("Plus (e.g. last name)")}</span>
          <Select label={t("Plus (e.g. last name)")} value={m.name2} options={[noneOption, ...colOptions]} onChange={(name2) => setM({ ...m, name2 })} />
        </label>
        <label className="check-row import-header">
          <input type="checkbox" checked={m.header} onChange={(e) => setM({ ...m, header: e.target.checked })} />
          {t("The first row holds column names")}
        </label>
        <button type="button" className="import-more" aria-expanded={details} onClick={() => setDetails(!details)}>
          {details ? <ChevronDown size={14} aria-hidden="true" /> : <ChevronRight size={14} aria-hidden="true" />}
          {t("Company, department, phone and notes")}
          {!details && EXTRA_FIELDS.some((f) => m.extra[f] >= 0) && (
            <span className="import-more-found">{EXTRA_FIELDS.filter((f) => m.extra[f] >= 0).map((f) => fieldLabel(f)).join(", ")}</span>
          )}
        </button>
        {details &&
          EXTRA_FIELDS.map((f: ExtraField) => (
            <label key={f} className="field">
              <span className="field-label">{t("{0} in", fieldLabel(f))}</span>
              <Select label={t("{0} in", fieldLabel(f))} value={m.extra[f]} options={[noneOption, ...colOptions]} onChange={(col) => setM({ ...m, extra: { ...m.extra, [f]: col } })} />
            </label>
          ))}
      </div>

      <fieldset className="import-dest">
        <legend className="field-label">{t("Import into")}</legend>
        <div className="segmented" role="radiogroup" aria-label={t("Import into")}>
          {(
            [
              ["new", t("A new list")],
              ["existing", t("An existing list")],
              ["split", t("One list per value of a column")],
            ] as [Dest, string][]
          ).map(([d, label]) => (
            <button
              key={d}
              type="button"
              role="radio"
              aria-checked={dest === d}
              disabled={d === "existing" && !targets.length}
              className={cx("segment", dest === d && "is-selected")}
              onClick={() => {
                setDest(d);
                if (d === "split" && m.split < 0)
                  setM({ ...m, split: m.extra.department >= 0 ? m.extra.department : ([...Array(cols).keys()].find((i) => i !== m.email && i !== m.name && i !== m.name2) ?? 0) });
              }}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="import-dest-row">
          {dest === "new" && (
            <input
              className="text-input"
              value={newName}
              aria-label={t("Name of the new list")}
              placeholder={t("Name of the new list")}
              onChange={(e) => {
                setNewName(e.target.value);
                setNameTouched(true);
              }}
            />
          )}
          {dest === "existing" && (
            <Select
              label={t("List")}
              value={target}
              options={targets.map((l) => ({ value: l.id, label: `${l.name} (${l.members.length})` }))}
              onChange={setTarget}
            />
          )}
          {dest === "split" && (
            <>
              <Select label={t("Lists from column")} value={m.split} options={colOptions} onChange={(split) => setM({ ...m, split })} />
              <span className="import-split-note">
                {groups.length === 0
                  ? t("That column is empty.")
                  : t("{0} lists: {1}", groups.length, groups.slice(0, 6).map((g) => `${g.name} (${g.count})`).join(", ") + (groups.length > 6 ? ", …" : ""))}
              </span>
              {withoutList > 0 && (
                <label className="import-fallback">
                  <span>{t("{0} without a value go into", withoutList)}</span>
                  <input className="text-input" value={newName} aria-label={t("List for rows without a value")} onChange={(e) => {
                    setNewName(e.target.value);
                    setNameTouched(true);
                  }} />
                </label>
              )}
            </>
          )}
        </div>
      </fieldset>

      <div className="import-preview" role="table" aria-label={t("Preview")}>
        <div className="ip-row ip-head" role="row">
          <span role="columnheader">{t("Row")}</span>
          <span role="columnheader">{t("Name")}</span>
          <span role="columnheader">{t("Email address")}</span>
          {dest === "split" && <span role="columnheader">{t("Lists")}</span>}
        </div>
        <div className="ip-body">
          {built.preview.length === 0 ? (
            <p className="ip-empty">{t("No addresses found in this column. Choose the column that holds them.")}</p>
          ) : (
            built.preview.slice(0, 150).map((p, i) => (
              <div key={i} className={cx("ip-row", !p.valid && "is-invalid", dest === "split" && "has-lists")} role="row">
                <span className="mono">{p.line}</span>
                <span className={cx("cell-text", !p.name && "muted")}>{p.name || "—"}</span>
                <span className="cell-text">
                  {!p.valid && <CircleAlert size={13} aria-label={t("Invalid")} />}
                  {p.email}
                </span>
                {dest === "split" && <span className="cell-text">{p.lists.join(", ") || "—"}</span>}
              </div>
            ))
          )}
        </div>
      </div>
    </Modal>
  );
}

function rotate(first: string): string[] {
  const i = COLORS.indexOf(first as (typeof COLORS)[number]);
  return [...COLORS.slice(Math.max(0, i)), ...COLORS.slice(0, Math.max(0, i))];
}
