/*
 * Changes to the library, as pure functions: each takes a library and
 * returns a new one (the old one goes onto the undo stack untouched).
 *
 * Every address is one contact; lists hold contact ids. A contact that
 * no list holds any more is dropped, so removing someone from their last
 * list removes them altogether.
 */

import { emailKey, type Parsed } from "./address";
import { forgetLists } from "./smart";
import { EXTRA_FIELDS, type Contact, type ExtraField, type Library, type MailList } from "./types";

/** An address to add, with whatever else is known about the person. */
export type Person = Parsed & { extra?: Partial<Record<ExtraField, string>> };

export const EMPTY: Library = { version: 1, contacts: [], lists: [], blocked: [] };

export function newId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === "x" ? r : (r & 3) | 8).toString(16);
  });
}

/** Contacts by id. */
export function contactMap(lib: Library): Map<string, Contact> {
  return new Map(lib.contacts.map((c) => [c.id, c]));
}

/** Contacts by address (lower case). */
export function emailMap(lib: Library): Map<string, Contact> {
  return new Map(lib.contacts.map((c) => [emailKey(c.email), c]));
}

/** For each contact, the lists it's in. */
export function listsOf(lib: Library): Map<string, MailList[]> {
  const out = new Map<string, MailList[]>();
  for (const l of lib.lists) {
    for (const m of l.members) {
      const arr = out.get(m);
      if (arr) arr.push(l);
      else out.set(m, [l]);
    }
  }
  return out;
}

/** Drops contacts that no list holds (smart lists only show people that ordinary lists hold). */
export function prune(lib: Library): Library {
  const used = new Set(lib.lists.filter((l) => !l.rule).flatMap((l) => l.members));
  if (used.size === lib.contacts.length) return lib;
  return { ...lib, contacts: lib.contacts.filter((c) => used.has(c.id)) };
}

/** A name not used by another list yet: "Team", "Team 2", "Team 3"… */
export function uniqueListName(lib: Library, wanted: string, except?: string): string {
  const taken = new Set(lib.lists.filter((l) => l.id !== except).map((l) => l.name.trim().toLowerCase()));
  const base = wanted.trim();
  if (!taken.has(base.toLowerCase())) return base;
  const stem = base.replace(/\s+\d+$/, "");
  for (let n = 2; ; n++) {
    const candidate = `${stem} ${n}`;
    if (!taken.has(candidate.toLowerCase())) return candidate;
  }
}

function touch(list: MailList, patch: Partial<MailList>): MailList {
  return { ...list, ...patch, modified: Date.now() };
}

function mapList(lib: Library, id: string, fn: (l: MailList) => MailList): Library {
  return { ...lib, lists: lib.lists.map((l) => (l.id === id ? fn(l) : l)) };
}

export function createList(lib: Library, name: string, color: string, description = ""): { lib: Library; id: string } {
  const now = Date.now();
  const list: MailList = { id: newId(), name: uniqueListName(lib, name), description, color, members: [], created: now, modified: now };
  return { lib: { ...lib, lists: [...lib.lists, list] }, id: list.id };
}

export function updateList(lib: Library, id: string, patch: Partial<Pick<MailList, "name" | "description" | "color">>): Library {
  return mapList(lib, id, (l) => touch(l, patch));
}

export function deleteLists(lib: Library, ids: string[]): Library {
  const gone = new Set(ids);
  return prune(forgetLists({ ...lib, lists: lib.lists.filter((l) => !gone.has(l.id)) }, gone));
}

export function duplicateList(lib: Library, id: string, copyName: (name: string) => string): { lib: Library; id: string } {
  const source = lib.lists.find((l) => l.id === id);
  if (!source) return { lib, id };
  const now = Date.now();
  const copy: MailList = { ...source, id: newId(), name: uniqueListName(lib, copyName(source.name)), members: [...source.members], created: now, modified: now };
  const at = lib.lists.indexOf(source) + 1;
  return { lib: { ...lib, lists: [...lib.lists.slice(0, at), copy, ...lib.lists.slice(at)] }, id: copy.id };
}

export interface AddResult {
  lib: Library;
  /** Addresses that weren't in the list before. */
  added: number;
  /** Addresses the list already had. */
  already: number;
  /** Contact ids of everyone given, new or not (to select them afterwards). */
  ids: string[];
  /** Addresses left out because they are blocked (unsubscribed). */
  blocked: string[];
}

/**
 * Adds addresses to lists, reusing the contact when the address is known.
 * A known contact without a name gets the name given here.
 */
/** Fills a contact's empty fields from `extra`; the contact itself when nothing is new. */
function fillExtras(c: Contact, extra: Person["extra"]): Contact {
  if (!extra) return c;
  let out = c;
  for (const k of EXTRA_FIELDS) {
    const v = extra[k]?.trim();
    if (v && !c[k]) out = { ...out, [k]: v };
  }
  return out;
}

export function addToLists(lib: Library, listIds: string[], people: Person[]): AddResult {
  const byEmail = emailMap(lib);
  const contacts = [...lib.contacts];
  const renamed = new Map<string, Contact>();
  const ids: string[] = [];
  const given = new Set<string>();
  const isBlocked = blockCheck(lib);
  const blocked: string[] = [];
  for (const p of people) {
    const email = p.email.trim();
    if (!email) continue;
    const key = emailKey(email);
    if (isBlocked(key)) {
      if (!blocked.includes(key)) blocked.push(key);
      continue;
    }
    let c = byEmail.get(key);
    if (!c) {
      c = fillExtras({ id: newId(), email, name: p.name.trim() }, p.extra);
      byEmail.set(key, c);
      contacts.push(c);
    } else {
      let named = !c.name && p.name.trim() ? { ...c, name: p.name.trim() } : c;
      named = fillExtras(named, p.extra);
      if (named !== c) {
        renamed.set(c.id, named);
        byEmail.set(key, named);
        c = named;
      }
    }
    if (!given.has(c.id)) {
      given.add(c.id);
      ids.push(c.id);
    }
  }
  let added = 0;
  let already = 0;
  const targets = new Set(listIds);
  const lists = lib.lists.map((l) => {
    if (!targets.has(l.id)) return l;
    const have = new Set(l.members);
    const fresh = ids.filter((id) => !have.has(id));
    added += fresh.length;
    already += ids.length - fresh.length;
    return fresh.length ? touch(l, { members: [...l.members, ...fresh] }) : l;
  });
  return {
    lib: { ...lib, lists, contacts: contacts.map((c) => renamed.get(c.id) ?? c) },
    added,
    already,
    ids,
    blocked,
  };
}

export function removeFromList(lib: Library, listId: string, contactIds: string[]): Library {
  const gone = new Set(contactIds);
  return prune(mapList(lib, listId, (l) => touch(l, { members: l.members.filter((m) => !gone.has(m)) })));
}

/** Copies contacts into another list (they stay where they are). */
export function copyToList(lib: Library, contactIds: string[], targetId: string): { lib: Library; added: number } {
  let added = 0;
  const next = mapList(lib, targetId, (l) => {
    const have = new Set(l.members);
    const fresh = contactIds.filter((id) => !have.has(id));
    added = fresh.length;
    return fresh.length ? touch(l, { members: [...l.members, ...fresh] }) : l;
  });
  return { lib: next, added };
}

export function moveToList(lib: Library, contactIds: string[], fromId: string, targetId: string): { lib: Library; added: number } {
  const copied = copyToList(lib, contactIds, targetId);
  return { lib: removeFromList(copied.lib, fromId, contactIds), added: copied.added };
}

/** Removes contacts from every list. */
export function deleteContacts(lib: Library, contactIds: string[]): Library {
  const gone = new Set(contactIds);
  return prune({
    ...lib,
    lists: lib.lists.map((l) => (l.members.some((m) => gone.has(m)) ? touch(l, { members: l.members.filter((m) => !gone.has(m)) }) : l)),
  });
}

/**
 * Changes a contact's name or address everywhere. When the new address
 * belongs to another contact, the two become one (in every list of both).
 */
export type ContactPatch = Partial<Pick<Contact, "name" | "email" | ExtraField>>;

export function editContact(lib: Library, id: string, patch: ContactPatch): { lib: Library; mergedInto: string | null } {
  const c = lib.contacts.find((x) => x.id === id);
  if (!c) return { lib, mergedInto: null };
  const email = patch.email?.trim() ?? c.email;
  const name = patch.name?.trim() ?? c.name;
  const edited: Contact = { ...c, email, name };
  for (const k of EXTRA_FIELDS) {
    if (patch[k] === undefined) continue;
    const v = patch[k]!.trim();
    if (v) edited[k] = v;
    else delete edited[k];
  }
  const other = lib.contacts.find((x) => x.id !== id && emailKey(x.email) === emailKey(email));
  if (!other) {
    return { lib: { ...lib, contacts: lib.contacts.map((x) => (x.id === id ? edited : x)) }, mergedInto: null };
  }
  const lists = lib.lists.map((l) => {
    if (!l.members.includes(id)) return l;
    const members = l.members.includes(other.id) ? l.members.filter((m) => m !== id) : l.members.map((m) => (m === id ? other.id : m));
    return touch(l, { members });
  });
  const contacts = lib.contacts
    .filter((x) => x.id !== id)
    .map((x) => (x.id === other.id ? fillExtras(!x.name && name ? { ...x, name } : x, edited) : x));
  return { lib: prune({ ...lib, lists, contacts }), mergedInto: other.id };
}

/** One row of an import: an address, its name, and the lists it goes into (for "one list per value"). */
export interface ImportRow {
  email: string;
  name: string;
  lists: string[];
  extra?: Partial<Record<ExtraField, string>>;
}

export type ImportTarget =
  | { kind: "new"; name: string; color: string }
  | { kind: "existing"; id: string }
  | { kind: "split"; fallback: string; colors: string[] };

export interface ImportResult {
  lib: Library;
  /** The lists that received addresses; the first is shown afterwards. */
  lists: string[];
  created: number;
  added: number;
  already: number;
  /** Blocked (unsubscribed) addresses left out. */
  blocked: number;
}

export function importRows(lib: Library, rows: ImportRow[], target: ImportTarget): ImportResult {
  let next = lib;
  let created = 0;
  let added = 0;
  let already = 0;
  const blocked = new Set<string>();
  const touched: string[] = [];
  const into = (listId: string, people: Person[]) => {
    const r = addToLists(next, [listId], people);
    next = r.lib;
    added += r.added;
    already += r.already;
    r.blocked.forEach((b) => blocked.add(b));
    if (!touched.includes(listId)) touched.push(listId);
  };
  if (target.kind === "existing") {
    into(target.id, rows);
  } else if (target.kind === "new") {
    const c = createList(next, target.name || "Import", target.color);
    next = c.lib;
    created++;
    into(c.id, rows);
  } else {
    // One list per value; a name that matches an existing list (case aside) adds to it.
    const groups = new Map<string, { name: string; rows: Person[] }>();
    for (const r of rows) {
      const names = r.lists.length ? r.lists : [target.fallback];
      for (const n of names) {
        const key = n.trim().toLowerCase();
        if (!key) continue;
        const g = groups.get(key) ?? { name: n.trim(), rows: [] };
        g.rows.push(r);
        groups.set(key, g);
      }
    }
    let i = 0;
    for (const [key, g] of groups) {
      let list = next.lists.find((l) => !l.rule && l.name.trim().toLowerCase() === key);
      if (!list) {
        const c = createList(next, g.name, target.colors[i++ % target.colors.length]);
        next = c.lib;
        created++;
        list = next.lists.find((l) => l.id === c.id);
      }
      if (list) into(list.id, g.rows);
    }
  }
  return { lib: next, lists: touched, created, added, already, blocked: blocked.size };
}

/** Whether a contact matches a search: name, address, company, department, phone or notes. */
export function matchesQuery(c: Contact, q: string): boolean {
  if (!q) return true;
  return [c.name, c.email, c.company, c.department, c.phone, c.notes].some((v) => v?.toLowerCase().includes(q));
}

/** A filter on one field's value, as chosen from the Filter menu. */
export interface FieldFilter {
  field: ExtraField;
  value: string;
}

export function matchesFilter(c: Contact, f: FieldFilter | null): boolean {
  if (!f) return true;
  return (c[f.field] ?? "").trim().toLowerCase() === f.value.trim().toLowerCase();
}

/** The lists' members with their contacts, skipping ids whose contact is missing. */
export function membersOf(lib: Library, list: MailList, contacts = contactMap(lib)): Contact[] {
  return list.members.map((id) => contacts.get(id)).filter((c): c is Contact => !!c);
}

// ----- Blocklist (unsubscribed) -----

/** An entry as kept: an address in lower case, or a whole domain as "@example.com". */
export function blockEntry(text: string): string | null {
  const t = text.trim().toLowerCase().replace(/^mailto:/, "").replace(/^\*@/, "@");
  if (/^@[\p{L}\p{N}-]+(\.[\p{L}\p{N}-]+)+$/u.test(t)) return t;
  return t.includes("@") && !/\s/.test(t) ? t : null;
}

/** Whether an address (lower case) is blocked, by itself or by its domain. */
export function blockCheck(lib: Library): (emailLower: string) => boolean {
  const entries = new Set((lib.blocked ?? []).map((b) => b.email.toLowerCase()));
  if (!entries.size) return () => false;
  return (e) => entries.has(e) || entries.has(e.slice(e.lastIndexOf("@")));
}

/** Blocks addresses or domains: they leave every list now and are skipped from then on. */
export function block(lib: Library, texts: string[]): { lib: Library; added: number; removed: number } {
  const now = Date.now();
  const have = new Set((lib.blocked ?? []).map((b) => b.email));
  const fresh: string[] = [];
  for (const t of texts) {
    const e = blockEntry(t);
    if (e && !have.has(e)) {
      have.add(e);
      fresh.push(e);
    }
  }
  const next = { ...lib, blocked: [...(lib.blocked ?? []), ...fresh.map((email) => ({ email, added: now }))] };
  const isBlocked = blockCheck(next);
  const gone = lib.contacts.filter((c) => isBlocked(emailKey(c.email))).map((c) => c.id);
  return { lib: gone.length ? deleteContacts(next, gone) : next, added: fresh.length, removed: gone.length };
}

export function unblock(lib: Library, entries: string[]): Library {
  const gone = new Set(entries.map((e) => e.toLowerCase()));
  return { ...lib, blocked: (lib.blocked ?? []).filter((b) => !gone.has(b.email)) };
}

// ----- Merging and comparing lists -----

/** Puts everyone from `sourceId` into `targetId` and removes the source list. */
export function mergeLists(lib: Library, sourceId: string, targetId: string): { lib: Library; added: number } {
  const source = lib.lists.find((l) => l.id === sourceId);
  if (!source || sourceId === targetId) return { lib, added: 0 };
  const r = copyToList(lib, source.members, targetId);
  return { lib: deleteLists(r.lib, [sourceId]), added: r.added };
}

export interface Comparison {
  onlyA: Contact[];
  onlyB: Contact[];
  both: Contact[];
}

export function compareLists(lib: Library, aId: string, bId: string): Comparison {
  const contacts = contactMap(lib);
  const a = lib.lists.find((l) => l.id === aId);
  const b = lib.lists.find((l) => l.id === bId);
  const inA = new Set(a?.members ?? []);
  const inB = new Set(b?.members ?? []);
  const pick = (ids: string[]) => ids.map((id) => contacts.get(id)).filter((c): c is Contact => !!c);
  return {
    onlyA: pick((a?.members ?? []).filter((id) => !inB.has(id))),
    onlyB: pick((b?.members ?? []).filter((id) => !inA.has(id))),
    both: pick((a?.members ?? []).filter((id) => inB.has(id))),
  };
}
