import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ArrowDown, ArrowUp, Pencil, Trash2, TriangleAlert, Wand2, X } from "lucide-react";
import { isValidEmail, suggestFix } from "../lib/address";
import { colorVar } from "../lib/colors";
import { t } from "../lib/i18n";
import type { Contact, MailList } from "../lib/types";
import { clamp, compareNames, cx, useRequest } from "../lib/utils";

const ROW = 38;

type SortKey = "added" | "name" | "email" | "org";

/** "Nordwind · Sales": company and department together. */
export function orgText(c: Contact): string {
  return [c.company, c.department].map((x) => x?.trim()).filter(Boolean).join(" · ");
}

export interface MemberTableProps {
  contacts: Contact[];
  listsOf: Map<string, MailList[]>;
  /** The list on show: its own chip is left out of "also in". Null on All contacts. */
  currentList: MailList | null;
  selected: Set<string>;
  onSelect: (ids: Set<string>) => void;
  onEdit: (id: string, patch: { name?: string; email?: string }) => void;
  /** Remove from this list (or from every list on All contacts). */
  onRemove: (ids: string[]) => void;
  onContextMenu: (e: { x: number; y: number }, ids: string[]) => void;
  empty: ReactNode;
  /** Bumped to move the keyboard focus into the table. */
  focusRequest?: number;
  removeLabel: string;
  /** Opens a person's details (company, phone…); without it, the pencil edits the name in place. */
  onDetails?: (id: string) => void;
  /** People come from a rule (smart list): nothing to remove by hand. */
  readOnly?: boolean;
  /** Mark domains that look mistyped (Settings › Lists and addresses). */
  showTypos?: boolean;
}

function initials(c: Contact): string {
  const source = c.name || c.email.split("@")[0];
  const words = source.split(/[\s._-]+/).filter(Boolean);
  return ((words[0]?.[0] ?? "") + (words.length > 1 ? words[words.length - 1][0] : (words[0]?.[1] ?? ""))).toUpperCase();
}

/** A stable hue for an avatar, from the address. */
function hue(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h % 360;
}

/**
 * The addresses of a list (or of every list) as a fast table: only the rows
 * on screen are drawn, so ten thousand addresses scroll as smoothly as ten.
 * Click selects (Ctrl and Shift add), double-click edits, Delete removes.
 */
export function MemberTable({ contacts, listsOf, currentList, selected, onSelect, onEdit, onRemove, onContextMenu, empty, focusRequest, removeLabel, onDetails, readOnly, showTypos = true }: MemberTableProps) {
  const [sort, setSort] = useState<{ key: SortKey; desc: boolean }>({ key: "added", desc: false });
  const [scroll, setScroll] = useState(0);
  const [height, setHeight] = useState(400);
  const [cursor, setCursor] = useState(0);
  const [anchor, setAnchor] = useState<number | null>(null);
  const [editing, setEditing] = useState<{ id: string; field: "name" | "email" } | null>(null);
  const bodyRef = useRef<HTMLDivElement>(null);

  const showOrg = useMemo(() => contacts.some((c) => c.company || c.department), [contacts]);
  const rows = useMemo(() => {
    if (sort.key === "added") return sort.desc ? [...contacts].reverse() : contacts;
    const key = sort.key;
    const value = (c: Contact) => (key === "name" ? c.name || "￿" : key === "org" ? orgText(c) || "￿" : c.email);
    const sorted = [...contacts].sort((a, b) => compareNames(value(a), value(b)));
    return sort.desc ? sorted.reverse() : sorted;
  }, [contacts, sort]);

  useLayoutEffect(() => {
    const el = bodyRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setHeight(el.clientHeight));
    ro.observe(el);
    setHeight(el.clientHeight);
    return () => ro.disconnect();
  }, []);

  useRequest(focusRequest ?? 0, () => bodyRef.current?.focus());

  useEffect(() => {
    setCursor((c) => clamp(c, 0, Math.max(0, rows.length - 1)));
  }, [rows.length]);

  const first = Math.max(0, Math.floor(scroll / ROW) - 6);
  const last = Math.min(rows.length, Math.ceil((scroll + height) / ROW) + 6);

  function reveal(i: number) {
    const el = bodyRef.current;
    if (!el) return;
    const top = i * ROW;
    if (top < el.scrollTop) el.scrollTop = top;
    else if (top + ROW > el.scrollTop + el.clientHeight) el.scrollTop = top + ROW - el.clientHeight;
  }

  function click(i: number, e: React.MouseEvent) {
    const id = rows[i].id;
    setCursor(i);
    if (e.shiftKey && anchor != null) {
      const [a, b] = [Math.min(anchor, i), Math.max(anchor, i)];
      const next = new Set(e.ctrlKey || e.metaKey ? selected : []);
      for (let k = a; k <= b; k++) next.add(rows[k].id);
      onSelect(next);
      return;
    }
    setAnchor(i);
    if (e.ctrlKey || e.metaKey) {
      const next = new Set(selected);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      onSelect(next);
    } else {
      onSelect(new Set([id]));
    }
  }

  function toggle(i: number) {
    const id = rows[i].id;
    const next = new Set(selected);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setAnchor(i);
    setCursor(i);
    onSelect(next);
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (editing || !rows.length) return;
    const page = Math.max(1, Math.floor(height / ROW) - 1);
    const move = (to: number) => {
      e.preventDefault();
      const i = clamp(to, 0, rows.length - 1);
      setCursor(i);
      reveal(i);
      if (e.shiftKey) {
        const a = anchor ?? cursor;
        const next = new Set<string>();
        for (let k = Math.min(a, i); k <= Math.max(a, i); k++) next.add(rows[k].id);
        if (anchor == null) setAnchor(a);
        onSelect(next);
      } else if (!e.ctrlKey) {
        setAnchor(i);
        onSelect(new Set([rows[i].id]));
      }
    };
    const mod = e.ctrlKey || e.metaKey;
    switch (e.key) {
      case "ArrowDown":
        return move(cursor + 1);
      case "ArrowUp":
        return move(cursor - 1);
      case "PageDown":
        return move(cursor + page);
      case "PageUp":
        return move(cursor - page);
      case "Home":
        return move(0);
      case "End":
        return move(rows.length - 1);
      case " ":
        e.preventDefault();
        toggle(cursor);
        return;
      case "Enter":
      case "F2":
        e.preventDefault();
        setEditing({ id: rows[cursor].id, field: "name" });
        return;
      case "Delete":
      case "Backspace": {
        e.preventDefault();
        const ids = selected.size ? [...selected] : [rows[cursor].id];
        onRemove(ids);
        return;
      }
      case "Escape":
        if (selected.size) {
          e.preventDefault();
          e.stopPropagation();
          onSelect(new Set());
        }
        return;
      case "a":
      case "A":
        if (mod) {
          e.preventDefault();
          onSelect(new Set(rows.map((r) => r.id)));
        }
        return;
      case "ContextMenu":
      case "F10":
        if (e.key === "ContextMenu" || e.shiftKey) {
          e.preventDefault();
          const el = bodyRef.current?.querySelector<HTMLElement>(`[data-index="${cursor}"]`);
          const r = el?.getBoundingClientRect();
          onContextMenu({ x: (r?.left ?? 100) + 40, y: (r?.bottom ?? 100) }, selected.size ? [...selected] : [rows[cursor].id]);
        }
    }
  }

  const header = (key: SortKey, label: string) => {
    const active = sort.key === key;
    return (
      <button
        type="button"
        className={cx("mt-th", active && "is-sorted")}
        onClick={() => setSort((s) => (s.key === key ? (s.desc ? { key: "added", desc: false } : { key, desc: true }) : { key, desc: false }))}
        aria-sort={active ? (sort.desc ? "descending" : "ascending") : "none"}
      >
        {label}
        {active && (sort.desc ? <ArrowDown size={13} aria-hidden="true" /> : <ArrowUp size={13} aria-hidden="true" />)}
      </button>
    );
  };

  const allSelected = rows.length > 0 && rows.every((r) => selected.has(r.id));
  const someSelected = !allSelected && rows.some((r) => selected.has(r.id));

  return (
    <div className={cx("mt", showOrg && "has-org")} role="grid" aria-rowcount={rows.length} aria-multiselectable="true">
      <div className="mt-head" role="row">
        <span className="mt-check">
          <input
            type="checkbox"
            aria-label={t("Select all")}
            checked={allSelected}
            ref={(el) => {
              if (el) el.indeterminate = someSelected;
            }}
            disabled={!rows.length}
            onChange={() => onSelect(allSelected ? new Set() : new Set(rows.map((r) => r.id)))}
          />
        </span>
        {header("name", t("Name"))}
        {header("email", t("Email address"))}
        {showOrg && header("org", t("Company"))}
        <span className="mt-th is-static">{currentList ? t("Also in") : t("Lists")}</span>
        <span />
      </div>
      <div
        ref={bodyRef}
        className="mt-body"
        tabIndex={0}
        aria-label={t("Addresses")}
        onScroll={(e) => setScroll(e.currentTarget.scrollTop)}
        onKeyDown={onKeyDown}
      >
        {rows.length === 0 ? (
          <div className="mt-empty">{empty}</div>
        ) : (
          <div style={{ height: rows.length * ROW, position: "relative" }}>
            {rows.slice(first, last).map((c, k) => {
              const i = first + k;
              const isSel = selected.has(c.id);
              const valid = isValidEmail(c.email);
              const fix = valid && showTypos ? suggestFix(c.email) : null;
              const lists = (listsOf.get(c.id) ?? []).filter((l) => l.id !== currentList?.id);
              return (
                <div
                  key={c.id}
                  data-index={i}
                  role="row"
                  aria-selected={isSel}
                  className={cx("mt-row", isSel && "is-selected", i === cursor && "is-cursor", !valid && "is-invalid")}
                  style={{ transform: `translateY(${i * ROW}px)` }}
                  onClick={(e) => click(i, e)}
                  onContextMenu={(e) => {
                    e.preventDefault();
                    const ids = isSel ? [...selected] : [c.id];
                    if (!isSel) onSelect(new Set([c.id]));
                    setCursor(i);
                    onContextMenu({ x: e.clientX, y: e.clientY }, ids);
                  }}
                >
                  <span className="mt-check" onClick={(e) => e.stopPropagation()}>
                    <input type="checkbox" aria-label={t("Select {0}", c.email)} checked={isSel} onChange={() => toggle(i)} tabIndex={-1} />
                  </span>
                  <span className="mt-cell mt-name" onDoubleClick={() => setEditing({ id: c.id, field: "name" })}>
                    <span className="avatar" style={{ ["--hue" as string]: hue(c.email.toLowerCase()) }} aria-hidden="true">
                      {initials(c)}
                    </span>
                    {editing?.id === c.id && editing.field === "name" ? (
                      <CellEditor value={c.name} placeholder={t("Name")} onDone={(v) => {
                        setEditing(null);
                        bodyRef.current?.focus();
                        if (v != null && v !== c.name) onEdit(c.id, { name: v });
                      }} onTab={() => setEditing({ id: c.id, field: "email" })} />
                    ) : (
                      <span className={cx("cell-text", !c.name && "muted")}>{c.name || t("No name")}</span>
                    )}
                  </span>
                  <span className="mt-cell mt-email" onDoubleClick={() => setEditing({ id: c.id, field: "email" })}>
                    {editing?.id === c.id && editing.field === "email" ? (
                      <CellEditor value={c.email} placeholder={t("Email address")} onDone={(v) => {
                        setEditing(null);
                        bodyRef.current?.focus();
                        if (v != null && v.trim() && v !== c.email) onEdit(c.id, { email: v });
                      }} />
                    ) : (
                      <>
                        <span className="cell-text">{c.email}</span>
                        {!valid && (
                          <span className="lozenge lozenge-danger mt-flag" data-tooltip={t("This doesn't look like a valid email address")}>
                            <TriangleAlert size={11} aria-hidden="true" />
                            {t("Invalid")}
                          </span>
                        )}
                        {fix && (
                          <button
                            type="button"
                            className="lozenge lozenge-warning mt-flag mt-fix"
                            data-tooltip={t("Change to {0}", fix)}
                            onClick={(e) => {
                              e.stopPropagation();
                              onEdit(c.id, { email: fix });
                            }}
                          >
                            <Wand2 size={11} aria-hidden="true" />
                            {fix.split("@")[1]}?
                          </button>
                        )}
                      </>
                    )}
                  </span>
                  {showOrg && (
                    <span className="mt-cell mt-org" onDoubleClick={() => onDetails?.(c.id)}>
                      <span className={cx("cell-text", !orgText(c) && "muted")} data-tooltip={c.phone ? `${orgText(c)}${orgText(c) ? " · " : ""}${c.phone}` : undefined}>
                        {orgText(c) || "—"}
                      </span>
                    </span>
                  )}
                  <span className="mt-cell mt-lists">
                    {lists.slice(0, 3).map((l) => (
                      <span key={l.id} className="list-chip" data-tooltip={l.name}>
                        <span className="dot" style={{ background: colorVar(l.color) }} />
                        <span className="list-chip-name">{l.name}</span>
                      </span>
                    ))}
                    {lists.length > 3 && (
                      <span className="list-chip is-more" data-tooltip={lists.slice(3).map((l) => l.name).join(", ")}>
                        +{lists.length - 3}
                      </span>
                    )}
                  </span>
                  <span className="mt-actions">
                    <button
                      type="button"
                      className="icon-btn icon-btn-subtle icon-btn-compact"
                      aria-label={onDetails ? t("Details") : t("Edit")}
                      data-tooltip={onDetails ? t("Details") : t("Edit")}
                      data-tooltip-kbd={onDetails ? undefined : "F2"}
                      tabIndex={-1}
                      onClick={(e) => {
                        e.stopPropagation();
                        if (onDetails) onDetails(c.id);
                        else setEditing({ id: c.id, field: "name" });
                      }}
                    >
                      <Pencil size={14} aria-hidden="true" />
                    </button>
                    {!readOnly && (
                    <button
                      type="button"
                      className="icon-btn icon-btn-subtle icon-btn-compact mt-remove"
                      aria-label={removeLabel}
                      data-tooltip={removeLabel}
                      data-tooltip-kbd="Del"
                      tabIndex={-1}
                      onClick={(e) => {
                        e.stopPropagation();
                        onRemove([c.id]);
                      }}
                    >
                      {currentList ? <X size={15} aria-hidden="true" /> : <Trash2 size={14} aria-hidden="true" />}
                    </button>
                    )}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

/** The text field a cell turns into while it's edited: Enter or leaving keeps, Escape cancels. */
function CellEditor({ value, placeholder, onDone, onTab }: { value: string; placeholder: string; onDone: (v: string | null) => void; onTab?: () => void }) {
  const ref = useRef<HTMLInputElement>(null);
  const done = useRef(false);
  useEffect(() => {
    ref.current?.focus();
    ref.current?.select();
  }, []);
  const finish = (v: string | null) => {
    if (done.current) return;
    done.current = true;
    onDone(v);
  };
  return (
    <input
      ref={ref}
      className="cell-editor"
      defaultValue={value}
      placeholder={placeholder}
      aria-label={placeholder}
      onClick={(e) => e.stopPropagation()}
      onDoubleClick={(e) => e.stopPropagation()}
      onKeyDown={(e) => {
        e.stopPropagation();
        if (e.key === "Enter") finish(e.currentTarget.value.trim());
        else if (e.key === "Escape") finish(null);
        else if (e.key === "Tab" && onTab && !e.shiftKey) {
          e.preventDefault();
          const v = e.currentTarget.value.trim();
          finish(v);
          onTab();
        }
      }}
      onBlur={(e) => finish(e.currentTarget.value.trim())}
    />
  );
}
