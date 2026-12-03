/*
 * Smart lists: lists whose people follow a rule instead of being added by
 * hand. "Everyone in Customers or Newsletter, but not in Unsubscribed
 * partners, whose company is Nordwind." The members are worked out again
 * after every change and kept in `members`, so exports, mail apps and the
 * live address book treat a smart list like any other.
 */

import { emailKey } from "./address";
import { t } from "./i18n";
import { createList } from "./library";
import type { Condition, Contact, Library, MailList, RuleField, SmartRule } from "./types";

export const isSmart = (l: MailList | null | undefined): boolean => !!l?.rule;

export const EMPTY_RULE: SmartRule = { from: [], match: "any", without: [], where: [] };

/** A contact's value for a condition's field, in lower case. */
export function fieldValue(c: Contact, field: RuleField): string {
  if (field === "domain") return emailKey(c.email).split("@")[1] ?? "";
  if (field === "email") return emailKey(c.email);
  return (c[field] ?? "").trim().toLowerCase();
}

export function matches(c: Contact, cond: Condition): boolean {
  const v = fieldValue(c, cond.field);
  const want = cond.value.trim().toLowerCase();
  switch (cond.op) {
    case "is":
      return v === want;
    case "isNot":
      return v !== want;
    case "contains":
      return v.includes(want);
    case "notContains":
      return !v.includes(want);
    case "empty":
      return !v;
    case "notEmpty":
      return !!v;
  }
}

/** A condition that can't be judged yet (no value typed) is left out rather than matching nobody. */
const usable = (c: Condition) => c.op === "empty" || c.op === "notEmpty" || c.value.trim() !== "";

/**
 * The members a rule gives, in a stable order: the order of the lists it takes from, or of the
 * address book when it takes from everyone. Smart lists may use other smart lists; a loop
 * counts as empty.
 */
export function evaluate(lib: Library, rule: SmartRule, resolve: (id: string) => string[] | null): string[] {
  const exists = new Set(lib.contacts.map((c) => c.id));
  let base: string[];
  const sources = rule.from.map(resolve).filter((m): m is string[] => m !== null);
  if (!rule.from.length) {
    base = lib.contacts.map((c) => c.id);
  } else if (rule.match === "all") {
    const [first = [], ...rest] = sources;
    const sets = rest.map((m) => new Set(m));
    base = sources.length === rule.from.length ? first.filter((id) => sets.every((s) => s.has(id))) : [];
  } else {
    const seen = new Set<string>();
    base = [];
    for (const m of sources) for (const id of m) if (!seen.has(id)) (seen.add(id), base.push(id));
  }
  const without = new Set(rule.without.flatMap((id) => resolve(id) ?? []));
  const conds = rule.where.filter(usable);
  const contacts = new Map(lib.contacts.map((c) => [c.id, c]));
  return base.filter((id) => {
    if (!exists.has(id) || without.has(id)) return false;
    const c = contacts.get(id);
    return !!c && conds.every((cond) => matches(c, cond));
  });
}

/** Works out every smart list's members again; the same library back when nothing changed. */
export function refreshSmart(lib: Library): Library {
  if (!lib.lists.some((l) => l.rule)) return lib;
  const byId = new Map(lib.lists.map((l) => [l.id, l]));
  const done = new Map<string, string[]>();
  const visiting = new Set<string>();
  const resolve = (id: string): string[] | null => {
    const l = byId.get(id);
    if (!l) return null;
    if (!l.rule) return l.members;
    const known = done.get(id);
    if (known) return known;
    if (visiting.has(id)) return [];
    visiting.add(id);
    const m = evaluate(lib, l.rule, resolve);
    visiting.delete(id);
    done.set(id, m);
    return m;
  };
  let changed = false;
  const lists = lib.lists.map((l) => {
    if (!l.rule) return l;
    const m = resolve(l.id) ?? [];
    if (m.length === l.members.length && m.every((id, i) => id === l.members[i])) return l;
    changed = true;
    return { ...l, members: m, modified: Date.now() };
  });
  return changed ? { ...lib, lists } : lib;
}

export function createSmartList(lib: Library, name: string, color: string, rule: SmartRule): { lib: Library; id: string } {
  const c = createList(lib, name, color);
  const next = { ...c.lib, lists: c.lib.lists.map((l) => (l.id === c.id ? { ...l, rule } : l)) };
  return { lib: refreshSmart(next), id: c.id };
}

export function setRule(lib: Library, id: string, rule: SmartRule): Library {
  return refreshSmart({ ...lib, lists: lib.lists.map((l) => (l.id === id ? { ...l, rule, modified: Date.now() } : l)) });
}

/** Makes a smart list an ordinary one with the people it has now. */
export function freeze(lib: Library, id: string): Library {
  return {
    ...lib,
    lists: lib.lists.map((l) => {
      if (l.id !== id || !l.rule) return l;
      const { rule: _rule, ...plain } = l;
      return { ...plain, modified: Date.now() };
    }),
  };
}

/** Takes deleted lists out of the rules that named them. */
export function forgetLists(lib: Library, ids: Set<string>): Library {
  if (!lib.lists.some((l) => l.rule && [...l.rule.from, ...l.rule.without].some((x) => ids.has(x)))) return lib;
  return {
    ...lib,
    lists: lib.lists.map((l) =>
      l.rule ? { ...l, rule: { ...l.rule, from: l.rule.from.filter((x) => !ids.has(x)), without: l.rule.without.filter((x) => !ids.has(x)) } } : l,
    ),
  };
}

export const fieldLabel = (f: RuleField): string =>
  ({
    name: t("Name"),
    email: t("Email address"),
    domain: t("Domain"),
    company: t("Company"),
    department: t("Department"),
    phone: t("Phone"),
    notes: t("Notes"),
  })[f];

export const opLabel = (op: Condition["op"]): string =>
  ({
    is: t("is"),
    isNot: t("is not"),
    contains: t("contains"),
    notContains: t("doesn't contain"),
    empty: t("is empty"),
    notEmpty: t("is filled in"),
  })[op];

/** The rule in a sentence: "In Team or Board · not in Newsletter · Company is Nordwind". */
export function describe(lib: Library, rule: SmartRule): string {
  const name = (id: string) => lib.lists.find((l) => l.id === id)?.name ?? "?";
  const parts: string[] = [];
  if (!rule.from.length) parts.push(t("Everyone"));
  else if (rule.from.length === 1) parts.push(t("In {0}", name(rule.from[0])));
  else parts.push(rule.match === "all" ? t("In all of {0}", rule.from.map(name).join(", ")) : t("In any of {0}", rule.from.map(name).join(", ")));
  if (rule.without.length) parts.push(t("not in {0}", rule.without.map(name).join(", ")));
  for (const c of rule.where.filter(usable)) {
    parts.push(c.op === "empty" || c.op === "notEmpty" ? `${fieldLabel(c.field)} ${opLabel(c.op)}` : `${fieldLabel(c.field)} ${opLabel(c.op)} “${c.value.trim()}”`);
  }
  return parts.join(" · ");
}
