/*
 * Each list's history: who joined or left it, and when. Every change is
 * compared with the one before and the difference written down, with the
 * people as they were then, so an older state can be brought back even
 * after they've left every list. Undo takes history back with the change.
 * Smart lists follow their rule and have none.
 */

import { blockCheck, newId } from "./library";
import { emailKey } from "./address";
import type { Contact, HistoryEntry, Library, MailList, Snapshot } from "./types";

/** Entries kept per list; older ones go. */
export const KEEP_PER_LIST = 200;

function snap(c: Contact): Snapshot {
  const s: Snapshot & Partial<Contact> = { id: c.id, email: c.email, name: c.name };
  for (const k of ["company", "department", "phone", "notes"] as const) if (c[k]) s[k] = c[k];
  return s;
}

/** Writes down what changed in the lists' members between `prev` and `next`. */
export function record(prev: Library, next: Library, label: string, time = Date.now()): Library {
  const before = new Map(prev.lists.map((l) => [l.id, l]));
  const fresh: HistoryEntry[] = [];
  let prevContacts: Map<string, Contact> | null = null;
  let nextContacts: Map<string, Contact> | null = null;
  for (const l of next.lists) {
    if (l.rule) continue;
    const old = before.get(l.id);
    if (old === l || (old && old.members === l.members)) continue;
    const had = new Set(old?.members ?? []);
    const has = new Set(l.members);
    const added = l.members.filter((id) => !had.has(id));
    const removed = (old?.members ?? []).filter((id) => !has.has(id));
    if (!added.length && !removed.length) continue;
    nextContacts ??= new Map(next.contacts.map((c) => [c.id, c]));
    prevContacts ??= new Map(prev.contacts.map((c) => [c.id, c]));
    const pick = (ids: string[], from: Map<string, Contact>, also: Map<string, Contact>) =>
      ids.map((id) => from.get(id) ?? also.get(id)).filter((c): c is Contact => !!c).map(snap);
    const entry: HistoryEntry = { list: l.id, time, label };
    if (added.length) entry.added = pick(added, nextContacts, prevContacts);
    if (removed.length) entry.removed = pick(removed, prevContacts, nextContacts);
    fresh.push(entry);
  }
  const alive = new Set(next.lists.filter((l) => !l.rule).map((l) => l.id));
  const old = next.history ?? [];
  const gone = old.some((e) => !alive.has(e.list));
  if (!fresh.length && !gone) return next;
  let history = [...old.filter((e) => alive.has(e.list)), ...fresh];
  // Keep the newest entries of each list.
  const counts = new Map<string, number>();
  for (const e of history) counts.set(e.list, (counts.get(e.list) ?? 0) + 1);
  if ([...counts.values()].some((n) => n > KEEP_PER_LIST)) {
    const seen = new Map<string, number>();
    history = history
      .reverse()
      .filter((e) => {
        const n = (seen.get(e.list) ?? 0) + 1;
        seen.set(e.list, n);
        return n <= KEEP_PER_LIST;
      })
      .reverse();
  }
  return { ...next, history };
}

export function historyOf(lib: Library, listId: string): HistoryEntry[] {
  return (lib.history ?? []).filter((e) => e.list === listId);
}

/**
 * The list as it was before `entry` (and everything after it) happened. People who have left every
 * list since come back as they were; unsubscribed people stay out.
 */
export function restoreBefore(lib: Library, list: MailList, entry: HistoryEntry): { lib: Library; skipped: number } {
  const entries = historyOf(lib, list.id);
  const from = entries.indexOf(entry);
  if (from < 0) return { lib, skipped: 0 };
  let members = [...list.members];
  const back = new Map<string, Snapshot>();
  for (const e of entries.slice(from).reverse()) {
    const added = new Set((e.added ?? []).map((s) => s.id));
    members = members.filter((id) => !added.has(id));
    for (const s of e.removed ?? []) {
      if (!members.includes(s.id)) {
        members.push(s.id);
        back.set(s.id, s);
      }
    }
  }
  // People who aren't in the address book any more come back; an address someone else has now
  // means that contact.
  const byId = new Set(lib.contacts.map((c) => c.id));
  const byEmail = new Map(lib.contacts.map((c) => [emailKey(c.email), c.id]));
  const isBlocked = blockCheck(lib);
  const contacts = [...lib.contacts];
  let skipped = 0;
  const final: string[] = [];
  for (const id of members) {
    if (byId.has(id)) {
      if (!final.includes(id)) final.push(id);
      continue;
    }
    const s = back.get(id);
    if (!s) continue;
    const key = emailKey(s.email);
    if (isBlocked(key)) {
      skipped++;
      continue;
    }
    const other = byEmail.get(key);
    if (other) {
      if (!final.includes(other)) final.push(other);
      continue;
    }
    const c: Contact = { ...(s as Snapshot & Partial<Contact>), id: byId.has(s.id) ? newId() : s.id };
    contacts.push(c);
    byId.add(c.id);
    byEmail.set(key, c.id);
    final.push(c.id);
  }
  const lists = lib.lists.map((l) => (l.id === list.id ? { ...l, members: final, modified: Date.now() } : l));
  return { lib: { ...lib, contacts, lists }, skipped };
}
