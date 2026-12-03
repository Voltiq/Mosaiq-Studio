import { beforeEach, describe, expect, it } from "vitest";
import { record, restoreBefore, historyOf } from "./history";
import { addToLists, block, createList, deleteContacts, deleteLists, editContact, EMPTY, prune, removeFromList } from "./library";
import { createSmartList, describe as describeRule, freeze, refreshSmart, setRule } from "./smart";
import { setLanguage } from "./i18n";
import { commit, getState, reset, undo } from "./store";
import type { Library } from "./types";

/** Team: anna, ben, carl · Board: ben, dora · Newsletter: anna, dora, eve. */
function sample() {
  const team = createList(EMPTY, "Team", "blue");
  const board = createList(team.lib, "Board", "red");
  const news = createList(board.lib, "Newsletter", "green");
  let lib = news.lib;
  lib = addToLists(lib, [team.id], [
    { email: "anna@nordwind.de", name: "Anna", extra: { company: "Nordwind", department: "Sales" } },
    { email: "ben@nordwind.de", name: "Ben", extra: { company: "Nordwind", department: "IT" } },
    { email: "carl@web.de", name: "Carl" },
  ]).lib;
  lib = addToLists(lib, [board.id], [{ email: "ben@nordwind.de", name: "" }, { email: "dora@gmx.de", name: "Dora", extra: { phone: "123" } }]).lib;
  lib = addToLists(lib, [news.id], [{ email: "anna@nordwind.de", name: "" }, { email: "dora@gmx.de", name: "" }, { email: "eve@web.de", name: "Eve" }]).lib;
  return { lib, team: team.id, board: board.id, news: news.id };
}

const emails = (lib: Library, id: string) => {
  const l = lib.lists.find((x) => x.id === id)!;
  return l.members.map((m) => lib.contacts.find((c) => c.id === m)!.email.split("@")[0]);
};

// Node takes the language from the computer; these tests read English.
setLanguage("en");

describe("custom fields", () => {
  it("are kept from an import and only fill what's empty", () => {
    const s = sample();
    const anna = s.lib.contacts.find((c) => c.email === "anna@nordwind.de")!;
    expect(anna.company).toBe("Nordwind");
    const again = addToLists(s.lib, [s.board], [{ email: "anna@nordwind.de", name: "", extra: { company: "Other", phone: "555" } }]).lib;
    const after = again.contacts.find((c) => c.id === anna.id)!;
    expect(after.company).toBe("Nordwind");
    expect(after.phone).toBe("555");
  });

  it("are edited and cleared like name and address", () => {
    const s = sample();
    const ben = s.lib.contacts.find((c) => c.email === "ben@nordwind.de")!;
    const r = editContact(s.lib, ben.id, { department: "  ", notes: "Prefers phone" });
    const after = r.lib.contacts.find((c) => c.id === ben.id)!;
    expect(after.department).toBeUndefined();
    expect(after.notes).toBe("Prefers phone");
    expect(after.company).toBe("Nordwind");
  });
});

describe("smart lists", () => {
  it("take people from any or all of some lists, without others, by field", () => {
    const s = sample();
    let r = createSmartList(s.lib, "Any", "teal", { from: [s.team, s.board], match: "any", without: [], where: [] });
    expect(emails(r.lib, r.id)).toEqual(["anna", "ben", "carl", "dora"]);
    let lib = setRule(r.lib, r.id, { from: [s.team, s.board], match: "all", without: [], where: [] });
    expect(emails(lib, r.id)).toEqual(["ben"]);
    lib = setRule(lib, r.id, { from: [s.team], match: "any", without: [s.news], where: [] });
    expect(emails(lib, r.id)).toEqual(["ben", "carl"]);
    lib = setRule(lib, r.id, { from: [], match: "any", without: [], where: [{ field: "company", op: "is", value: "nordwind" }] });
    expect(emails(lib, r.id)).toEqual(["anna", "ben"]);
    lib = setRule(lib, r.id, { from: [], match: "any", without: [], where: [{ field: "domain", op: "is", value: "web.de" }] });
    expect(emails(lib, r.id)).toEqual(["carl", "eve"]);
    lib = setRule(lib, r.id, { from: [], match: "any", without: [], where: [{ field: "phone", op: "notEmpty", value: "" }, { field: "name", op: "contains", value: "" }] });
    expect(emails(lib, r.id)).toEqual(["dora"]);
    r = { lib, id: r.id };
    expect(describeRule(lib, { from: [s.team, s.board], match: "all", without: [s.news], where: [{ field: "company", op: "is", value: "Nordwind" }] })).toBe(
      "In all of Team, Board · not in Newsletter · Company is “Nordwind”",
    );
  });

  it("follow every change, including other smart lists, and survive loops", () => {
    const s = sample();
    const a = createSmartList(s.lib, "Team not news", "teal", { from: [s.team], match: "any", without: [s.news], where: [] });
    const b = createSmartList(a.lib, "That or board", "teal", { from: [a.id, s.board], match: "any", without: [], where: [] });
    let lib = b.lib;
    expect(emails(lib, b.id)).toEqual(["ben", "carl", "dora"]);
    const carl = lib.contacts.find((c) => c.email === "carl@web.de")!;
    lib = refreshSmart(removeFromList(lib, s.team, [carl.id]));
    expect(emails(lib, a.id)).toEqual(["ben"]);
    expect(emails(lib, b.id)).toEqual(["ben", "dora"]);
    // A loop gives nothing instead of hanging.
    lib = setRule(lib, a.id, { from: [b.id], match: "any", without: [], where: [] });
    expect(emails(lib, a.id)).toEqual(["ben", "dora"]);
    // Deleting a list it uses takes it out of the rule.
    lib = refreshSmart(deleteLists(lib, [s.board]));
    expect(lib.lists.find((l) => l.id === b.id)!.rule!.from).toEqual([a.id]);
  });

  it("don't keep people alive, and can be turned into an ordinary list", () => {
    const s = sample();
    const r = createSmartList(s.lib, "Everyone", "teal", { from: [], match: "any", without: [], where: [] });
    expect(r.lib.lists.find((l) => l.id === r.id)!.members).toHaveLength(5);
    const eve = r.lib.contacts.find((c) => c.email === "eve@web.de")!;
    const gone = refreshSmart(deleteContacts(r.lib, [eve.id]));
    expect(gone.contacts).toHaveLength(4);
    expect(prune(gone).contacts).toHaveLength(4);
    const frozen = freeze(gone, r.id);
    expect(frozen.lists.find((l) => l.id === r.id)!.rule).toBeUndefined();
    expect(frozen.lists.find((l) => l.id === r.id)!.members).toHaveLength(4);
    // Unsubscribing takes people out of smart lists too.
    const blocked = refreshSmart(block(gone, ["@gmx.de"]).lib);
    expect(emails(blocked, r.id)).not.toContain("dora");
  });
});

describe("history", () => {
  beforeEach(() => reset());

  it("notes who joined and left, through commit, and goes back with undo", () => {
    const s = sample();
    reset(s.lib);
    const before = getState().library;
    const lib = addToLists(before, [s.board], [{ email: "fritz@x.de", name: "Fritz" }]).lib;
    commit(lib, "Add addresses");
    const h = historyOf(getState().library, s.board);
    expect(h).toHaveLength(1);
    expect(h[0].added!.map((p) => p.email)).toEqual(["fritz@x.de"]);
    expect(h[0].label).toBe("Add addresses");
    undo();
    expect(historyOf(getState().library, s.board)).toHaveLength(0);
  });

  it("brings an older state back, even for people who left every list", () => {
    const s = sample();
    let lib = s.lib;
    const step = (next: Library, label: string, time: number) => (lib = record(lib, next, label, time));
    const dora = lib.contacts.find((c) => c.email === "dora@gmx.de")!;
    step(addToLists(lib, [s.board], [{ email: "fritz@x.de", name: "Fritz" }]).lib, "Add", 1);
    step(deleteContacts(lib, [dora.id]), "Delete", 2);
    expect(lib.contacts.some((c) => c.email === "dora@gmx.de")).toBe(false);
    step(addToLists(lib, [s.board], [{ email: "gina@x.de", name: "Gina" }]).lib, "Add", 3);
    const board = () => lib.lists.find((l) => l.id === s.board)!;
    const entries = historyOf(lib, s.board);
    expect(entries.map((e) => e.time)).toEqual([1, 2, 3]);
    // Before Dora left: Ben, Dora, Fritz; Gina's addition is undone too.
    const r = restoreBefore(lib, board(), entries[1]);
    expect(emails(r.lib, s.board).sort()).toEqual(["ben", "dora", "fritz"]);
    const back = r.lib.contacts.find((c) => c.email === "dora@gmx.de")!;
    expect(back.phone).toBe("123");
    // Unsubscribed meanwhile: stays out.
    const blocked = block(lib, ["dora@gmx.de"]).lib;
    const r2 = restoreBefore(blocked, blocked.lists.find((l) => l.id === s.board)!, historyOf(blocked, s.board)[1]);
    expect(r2.skipped).toBe(1);
    expect(emails(r2.lib, s.board).sort()).toEqual(["ben", "fritz"]);
  });

  it("forgets deleted lists and keeps the newest entries", () => {
    const s = sample();
    let lib = s.lib;
    for (let i = 0; i < 210; i++) lib = record(lib, addToLists(lib, [s.team], [{ email: `p${i}@x.de`, name: "" }]).lib, "Add", i);
    expect(historyOf(lib, s.team)).toHaveLength(200);
    expect(historyOf(lib, s.team)[0].time).toBe(10);
    lib = record(lib, deleteLists(lib, [s.team]), "Delete");
    expect(lib.history).toHaveLength(0);
  });
});
