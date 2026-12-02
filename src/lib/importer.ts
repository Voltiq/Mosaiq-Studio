/*
 * Turning a table from a file into addresses: which column holds the
 * address, which the name, which the list, and whether the first row is a
 * header. Everything is guessed first and can be changed in the dialog.
 */

import { cleanName, emailKey, isValidEmail, parseAddresses } from "./address";
import type { ImportRow } from "./library";
import type { ImportFile, Table } from "./types";

export interface Mapping {
  table: number;
  header: boolean;
  email: number;
  /** -1: no name. */
  name: number;
  /** A second name column, joined to the first: first name + last name. -1: none. */
  name2: number;
  /** One list per value of this column. -1: none. */
  split: number;
}

const HAS_MAIL = /[^\s@<>(),;:"]+@[^\s@<>(),;:"]+\.[^\s@<>(),;:"]+/;
const FIRST = /^(first ?name|given ?name|vorname|prénom|prenom|nombre|nome|voornaam|förnamn)$/i;
const LAST = /^(last ?name|family ?name|surname|nachname|familienname|nom( de famille)?|apellidos?|cognome|achternaam|efternamn)$/i;
const FULL = /^(name|full ?name|display ?name|anzeigename|vollständiger name|kontakt|contact|nom complet|nombre completo|nom d'affichage|teilnehmer|person|empfänger|recipient)$/i;
const EMAIL = /(e-?mail|mail|courriel|correo|adresse|address)/i;
const LIST = /^(list|liste|lista|lists|listen|group|groups|gruppe|gruppen|groupe|groupes|grupo|grupos|verteiler|verteilerliste|distribution( list)?|mailing ?list|abteilung|department|département|departamento|category|categories|kategorie|kategorien|catégorie|categoría|labels?|team|teams|klasse|class|tags?)$/i;

/** The tables of a file; plain text becomes a table of name and address. */
export function fileTables(file: ImportFile): Table[] {
  if (file.kind === "text") {
    const rows = parseAddresses(file.text ?? "").map((p) => [p.name, p.email]);
    return [{ name: file.name, rows: [["Name", "Email"], ...rows] }];
  }
  return file.tables;
}

const norm = (s: string | undefined) => (s ?? "").trim().replace(/[_.:*]/g, " ").replace(/\s+/g, " ").trim();

/** A column's letter, as Excel names them: A, B, …, Z, AA… */
export function columnLetter(i: number): string {
  let s = "";
  for (let n = i + 1; n > 0; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + ((n - 1) % 26)) + s;
  return s;
}

export function width(table: Table): number {
  return table.rows.reduce((w, r) => Math.max(w, r.length), 0);
}

function mailShare(table: Table, col: number, from: number): number {
  const sample = table.rows.slice(from, from + 300);
  if (!sample.length) return 0;
  return sample.filter((r) => HAS_MAIL.test(r[col] ?? "")).length / sample.length;
}

/** The best guesses for a table. */
export function guessFor(file: ImportFile, tables: Table[], index: number): Mapping {
  const table = tables[index] ?? { name: "", rows: [] };
  const cols = width(table);
  const first = table.rows[0] ?? [];
  const header = first.length > 0 && !first.some((c) => HAS_MAIL.test(c)) && table.rows.slice(1, 30).some((r) => r.some((c) => HAS_MAIL.test(c)));
  const from = header ? 1 : 0;
  const heads = header ? first.map(norm) : [];

  let email = -1;
  let best = 0;
  for (let c = 0; c < cols; c++) {
    const share = mailShare(table, c, from) + (EMAIL.test(heads[c] ?? "") ? 0.05 : 0);
    if (share > best) {
      best = share;
      email = c;
    }
  }
  if (email < 0) email = heads.findIndex((h) => EMAIL.test(h));
  if (email < 0) email = 0;

  let name = heads.findIndex((h, i) => i !== email && FULL.test(h));
  let name2 = -1;
  const f = heads.findIndex((h) => FIRST.test(h));
  const l = heads.findIndex((h) => LAST.test(h));
  if (name < 0 && f >= 0) {
    name = f;
    name2 = l;
  } else if (name < 0 && l >= 0) {
    name = l;
  }
  if (name < 0 && !header && email > 0) {
    // No header: the column before the address, if it holds words.
    const before = table.rows.slice(0, 50).map((r) => r[email - 1] ?? "");
    if (before.filter((c) => c && !c.includes("@") && !/\d{3}/.test(c)).length > before.length / 2) name = email - 1;
  }

  let split = heads.findIndex((h, i) => i !== email && i !== name && i !== name2 && LIST.test(h));
  if ((file.kind === "vcard" || file.kind === "ldif") && cols >= 3) {
    split = table.rows.slice(1).some((r) => (r[2] ?? "").trim()) ? 2 : -1;
  }
  return { table: index, header, email, name, name2, split };
}

/** Values of a list cell: "Team; Board", Google's "Team ::: Board". */
export function splitValues(cell: string | undefined): string[] {
  return (cell ?? "")
    .split(/\s*(?:;|:::|\|)\s*/)
    .map((s) => s.trim())
    .filter((s) => s && !s.startsWith("* "));
}

export interface Built {
  rows: ImportRow[];
  /** Cells with text that isn't a valid address: line number (1-based, as in the file) and text. */
  invalid: { line: number; text: string }[];
  /** Rows without anything in the address column. */
  empty: number;
  /** Addresses that came more than once (kept once). */
  duplicates: number;
  /** The rows taken, for the preview: line, name, address, lists, valid. */
  preview: { line: number; name: string; email: string; lists: string[]; valid: boolean }[];
}

export function build(table: Table, m: Mapping, previewSize = 200): Built {
  const out: Built = { rows: [], invalid: [], empty: 0, duplicates: 0, preview: [] };
  const seen = new Map<string, ImportRow>();
  table.rows.forEach((row, i) => {
    if (m.header && i === 0) return;
    const line = i + 1;
    const cell = (row[m.email] ?? "").trim();
    if (!cell) {
      out.empty++;
      return;
    }
    const given = cleanName([m.name >= 0 ? row[m.name] : "", m.name2 >= 0 ? row[m.name2] : ""].filter(Boolean).join(" "));
    const lists = m.split >= 0 ? splitValues(row[m.split]) : [];
    const found = parseAddresses(cell);
    if (!found.length) {
      out.invalid.push({ line, text: cell });
      if (out.preview.length < previewSize) out.preview.push({ line, name: given, email: cell, lists, valid: false });
      return;
    }
    for (const p of found) {
      const name = found.length === 1 ? given || p.name : p.name || given;
      const valid = isValidEmail(p.email);
      if (out.preview.length < previewSize) out.preview.push({ line, name, email: p.email, lists, valid });
      if (!valid) {
        out.invalid.push({ line, text: p.email });
        continue;
      }
      const key = emailKey(p.email);
      const known = seen.get(key);
      if (known) {
        out.duplicates++;
        if (!known.name && name) known.name = name;
        for (const l of lists) if (!known.lists.includes(l)) known.lists.push(l);
        continue;
      }
      const r: ImportRow = { email: p.email, name, lists: [...lists] };
      seen.set(key, r);
      out.rows.push(r);
    }
  });
  return out;
}

/** The distinct list names a split column would create, with how many addresses each gets. */
export function splitSummary(rows: ImportRow[]): { name: string; count: number }[] {
  const counts = new Map<string, { name: string; count: number }>();
  for (const r of rows) {
    for (const l of r.lists) {
      const key = l.toLowerCase();
      const c = counts.get(key) ?? { name: l, count: 0 };
      c.count++;
      counts.set(key, c);
    }
  }
  return [...counts.values()];
}
