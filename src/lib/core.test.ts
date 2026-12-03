import { describe, expect, it } from "vitest";
import { cleanEmail, isValidEmail, parseAddresses, suggestFix } from "./address";
import { build, columnLetter, guessFor, splitValues } from "./importer";
import {
  addToLists,
  block,
  blockEntry,
  compareLists,
  mergeLists,
  unblock,
  copyToList,
  createList,
  deleteContacts,
  deleteLists,
  duplicateList,
  editContact,
  EMPTY,
  importRows,
  moveToList,
  removeFromList,
  uniqueListName,
} from "./library";
import type { ImportFile } from "./types";

describe("addresses", () => {
  it("finds addresses with names in every common form", () => {
    expect(
      parseAddresses('Anna Schmidt <anna@firma.de>, "Müller, Ben" <ben@firma.de>; carl@firma.de (Carl Lang)\ndora@firma.de'),
    ).toEqual([
      { email: "anna@firma.de", name: "Anna Schmidt" },
      { email: "ben@firma.de", name: "Müller, Ben" },
      { email: "carl@firma.de", name: "Carl Lang" },
      { email: "dora@firma.de", name: "" },
    ]);
  });

  it("reads rows pasted from Excel and one-per-line lists", () => {
    expect(parseAddresses("Anna\tSchmidt\tanna@firma.de\nBen Meier ben@firma.de\nmailto:carl@firma.de")).toEqual([
      { email: "anna@firma.de", name: "Anna Schmidt" },
      { email: "ben@firma.de", name: "Ben Meier" },
      { email: "carl@firma.de", name: "" },
    ]);
  });

  it("keeps each address once, case aside", () => {
    expect(parseAddresses("a@x.de, A@X.de (Anna)")).toEqual([{ email: "a@x.de", name: "Anna" }]);
  });

  it("finds addresses in running text", () => {
    expect(parseAddresses("Bitte an jürgen.müller@beispiel.de und info@firma.co.uk schreiben.").map((p) => p.email)).toEqual([
      "jürgen.müller@beispiel.de",
      "info@firma.co.uk",
    ]);
  });

  it("tells valid from invalid", () => {
    for (const ok of ["a@b.de", "first.last+tag@sub.example.co.uk", "o'brien@x.ie", "jürgen@müller.de"]) expect(isValidEmail(ok)).toBe(true);
    for (const bad of ["a@b", "a@@b.de", ".a@b.de", "a..b@c.de", "a b@c.de", "a@b.c", "@b.de"]) expect(isValidEmail(bad)).toBe(false);
  });

  it("tidies and suggests", () => {
    expect(cleanEmail(" <mailto:Anna@x.de>; ")).toBe("Anna@x.de");
    expect(suggestFix("anna@gmial.com")).toBe("anna@gmail.com");
    expect(suggestFix("anna@gmail.com")).toBeNull();
    for (const [typo, fix] of [
      ["gmial.com", "gmail.com"],
      ["gmail.con", "gmail.com"],
      ["gmailcom", "gmail.com"],
      ["hotmial.de", "hotmail.de"],
      ["outlook.cmo", "outlook.com"],
      ["t-onlin.de", "t-online.de"],
      ["yaho.fr", "yahoo.fr"],
      ["gmx.dee", "gmx.de"],
      ["firma.con", "firma.com"],
    ])
      expect(suggestFix(`x@${typo}`)).toBe(`x@${fix}`);
    for (const fine of ["yahoo.ca", "mi.com", "gmx.at", "nordwind.de", "web.de", "live.fr", "firma.co.uk"]) expect(suggestFix(`x@${fine}`)).toBeNull();
  });
});

describe("library", () => {
  it("creates lists with unique names", () => {
    let lib = createList(EMPTY, "Team", "blue").lib;
    lib = createList(lib, "team", "red").lib;
    expect(lib.lists.map((l) => l.name)).toEqual(["Team", "team 2"]);
    expect(uniqueListName(lib, "Team 2")).toBe("Team 3");
  });

  it("shares contacts between lists and fills in missing names", () => {
    const a = createList(EMPTY, "A", "blue");
    const b = createList(a.lib, "B", "red");
    let r = addToLists(b.lib, [a.id], [{ email: "x@y.de", name: "" }, { email: "z@y.de", name: "Zoe" }]);
    expect(r.added).toBe(2);
    r = addToLists(r.lib, [a.id, b.id], [{ email: "X@y.de", name: "Xaver" }]);
    expect(r.added).toBe(1);
    expect(r.already).toBe(1);
    expect(r.lib.contacts).toHaveLength(2);
    expect(r.lib.contacts.find((c) => c.email === "x@y.de")?.name).toBe("Xaver");
    expect(r.lib.lists[1].members).toEqual([r.lib.contacts[0].id]);
  });

  it("drops contacts no list holds", () => {
    const a = createList(EMPTY, "A", "blue");
    const r = addToLists(a.lib, [a.id], [{ email: "x@y.de", name: "" }]);
    const lib = removeFromList(r.lib, a.id, r.ids);
    expect(lib.contacts).toHaveLength(0);
    expect(deleteLists(r.lib, [a.id]).contacts).toHaveLength(0);
  });

  it("copies, moves and duplicates", () => {
    const a = createList(EMPTY, "A", "blue");
    const b = createList(a.lib, "B", "red");
    const r = addToLists(b.lib, [a.id], [{ email: "x@y.de", name: "" }]);
    const copied = copyToList(r.lib, r.ids, b.id);
    expect(copied.added).toBe(1);
    expect(copyToList(copied.lib, r.ids, b.id).added).toBe(0);
    const moved = moveToList(r.lib, r.ids, a.id, b.id).lib;
    expect(moved.lists[0].members).toEqual([]);
    expect(moved.lists[1].members).toEqual(r.ids);
    const dup = duplicateList(r.lib, a.id, (n) => `${n} copy`);
    expect(dup.lib.lists.map((l) => l.name)).toEqual(["A", "A copy", "B"]);
    expect(dup.lib.lists[1].members).toEqual(r.ids);
  });

  it("merges two contacts when an address is changed to one that exists", () => {
    const a = createList(EMPTY, "A", "blue");
    const b = createList(a.lib, "B", "red");
    const first = addToLists(b.lib, [a.id], [{ email: "x@y.de", name: "X" }, { email: "old@y.de", name: "" }]);
    const r = addToLists(first.lib, [b.id], [{ email: "old@y.de", name: "" }]);
    const [x, old] = first.ids;
    const merged = editContact(r.lib, old, { email: "X@Y.de" });
    expect(merged.mergedInto).toBe(x);
    expect(merged.lib.contacts).toHaveLength(1);
    expect(merged.lib.lists[0].members).toEqual([x]);
    expect(merged.lib.lists[1].members).toEqual([x]);
    expect(editContact(r.lib, x, { name: "Xena" }).lib.contacts[0].name).toBe("Xena");
    expect(deleteContacts(r.lib, [old]).lists[1].members).toEqual([]);
  });

  it("imports into new, existing and split lists", () => {
    const rows = [
      { email: "a@x.de", name: "A", lists: ["Team", "Board"] },
      { email: "b@x.de", name: "B", lists: ["team"] },
      { email: "c@x.de", name: "C", lists: [] },
    ];
    const n = importRows(EMPTY, rows, { kind: "new", name: "Kunden", color: "blue" });
    expect(n.created).toBe(1);
    expect(n.lib.lists[0].members).toHaveLength(3);
    const s = importRows(n.lib, rows, { kind: "split", fallback: "Kunden", colors: ["red"] });
    expect(s.created).toBe(2);
    expect(s.lib.lists.map((l) => [l.name, l.members.length])).toEqual([
      ["Kunden", 3],
      ["Team", 2],
      ["Board", 1],
    ]);
    expect(s.already).toBe(1);
  });
});

describe("import mapping", () => {
  const file = (rows: string[][], kind: ImportFile["kind"] = "sheet"): ImportFile => ({ name: "f", kind, tables: [{ name: "Sheet1", rows }], text: null });

  it("guesses header, address, first and last name and the list column", () => {
    const f = file([
      ["Vorname", "Nachname", "Abteilung", "E-Mail-Adresse"],
      ["Anna", "Schmidt", "Vertrieb", "anna@x.de"],
      ["Ben", "Meier", "Einkauf; Vertrieb", "ben@x.de"],
    ]);
    const m = guessFor(f, f.tables, 0);
    // "Abteilung" is the department now; one list per department is still a choice in the dialog.
    expect(m).toEqual({ table: 0, header: true, email: 3, name: 0, name2: 1, split: -1, extra: { company: -1, department: 2, phone: -1, notes: -1 } });
    const b = build(f.tables[0], { ...m, split: 2 });
    expect(b.rows).toEqual([
      { email: "anna@x.de", name: "Anna Schmidt", lists: ["Vertrieb"], extra: { department: "Vertrieb" } },
      { email: "ben@x.de", name: "Ben Meier", lists: ["Einkauf", "Vertrieb"], extra: { department: "Einkauf; Vertrieb" } },
    ]);
    const g = file([
      ["Name", "E-Mail", "Firma", "Telefon", "Gruppe", "Bemerkung"],
      ["Anna", "anna@x.de", "Nordwind", "040 1", "Team", "VIP"],
    ]);
    const gm = guessFor(g, g.tables, 0);
    expect(gm.extra).toEqual({ company: 2, department: -1, phone: 3, notes: 5 });
    expect(gm.split).toBe(4);
    expect(build(g.tables[0], gm).rows[0].extra).toEqual({ company: "Nordwind", phone: "040 1", notes: "VIP" });
  });

  it("works without a header, and reports bad and repeated rows", () => {
    const f = file([
      ["Anna Schmidt", "anna@x.de"],
      ["Ben", "not an address"],
      ["", ""],
      ["Anna again", "ANNA@x.de"],
      ["Two", "c@x.de; d@x.de"],
    ]);
    const m = guessFor(f, f.tables, 0);
    expect(m.header).toBe(false);
    expect(m.email).toBe(1);
    expect(m.name).toBe(0);
    const b = build(f.tables[0], m);
    expect(b.rows.map((r) => r.email)).toEqual(["anna@x.de", "c@x.de", "d@x.de"]);
    expect(b.invalid).toEqual([{ line: 2, text: "not an address" }]);
    expect(b.empty).toBe(1);
    expect(b.duplicates).toBe(1);
  });

  it("uses the list column of vCard and LDIF files", () => {
    const f = file(
      [
        ["Name", "Email", "List"],
        ["A", "a@x.de", "Team"],
      ],
      "vcard",
    );
    expect(guessFor(f, f.tables, 0).split).toBe(2);
  });

  it("splits list cells and names columns", () => {
    expect(splitValues("Team ::: * myContacts ::: Board")).toEqual(["Team", "Board"]);
    expect(columnLetter(0)).toBe("A");
    expect(columnLetter(26)).toBe("AA");
  });
});

describe("blocklist", () => {
  it("normalises entries and rejects nonsense", () => {
    expect(blockEntry(" Anna@X.de ")).toBe("anna@x.de");
    expect(blockEntry("*@Spam.com")).toBe("@spam.com");
    expect(blockEntry("@spam.com")).toBe("@spam.com");
    expect(blockEntry("just words")).toBeNull();
  });

  it("takes blocked people out of every list and keeps them out", () => {
    const a = createList(EMPTY, "A", "blue");
    const b = createList(a.lib, "B", "red");
    let lib = addToLists(b.lib, [a.id, b.id], [
      { email: "anna@x.de", name: "Anna" },
      { email: "ben@spam.com", name: "" },
      { email: "carl@x.de", name: "" },
    ]).lib;
    const r = block(lib, ["Anna@x.de", "@spam.com", "anna@x.de"]);
    expect(r.added).toBe(2);
    expect(r.removed).toBe(2);
    lib = r.lib;
    expect(lib.contacts.map((c) => c.email)).toEqual(["carl@x.de"]);
    const again = addToLists(lib, [a.id], [{ email: "ANNA@x.de", name: "" }, { email: "new@spam.com", name: "" }, { email: "dora@x.de", name: "" }]);
    expect(again.added).toBe(1);
    expect(again.blocked).toEqual(["anna@x.de", "new@spam.com"]);
    const imported = importRows(lib, [{ email: "anna@x.de", name: "", lists: [] }], { kind: "existing", id: a.id });
    expect(imported.blocked).toBe(1);
    expect(addToLists(unblock(lib, ["anna@x.de"]), [a.id], [{ email: "anna@x.de", name: "" }]).added).toBe(1);
  });
});

describe("merge and compare", () => {
  it("merges one list into another and removes it", () => {
    const a = createList(EMPTY, "A", "blue");
    const b = createList(a.lib, "B", "red");
    let lib = addToLists(b.lib, [a.id], [{ email: "x@y.de", name: "" }, { email: "z@y.de", name: "" }]).lib;
    lib = addToLists(lib, [b.id], [{ email: "x@y.de", name: "" }]).lib;
    const m = mergeLists(lib, a.id, b.id);
    expect(m.added).toBe(1);
    expect(m.lib.lists.map((l) => [l.name, l.members.length])).toEqual([["B", 2]]);
  });

  it("finds who is only in one list and who is in both", () => {
    const a = createList(EMPTY, "A", "blue");
    const b = createList(a.lib, "B", "red");
    let lib = addToLists(b.lib, [a.id], [{ email: "x@y.de", name: "" }, { email: "both@y.de", name: "" }]).lib;
    lib = addToLists(lib, [b.id], [{ email: "both@y.de", name: "" }, { email: "z@y.de", name: "" }]).lib;
    const c = compareLists(lib, a.id, b.id);
    expect(c.onlyA.map((x) => x.email)).toEqual(["x@y.de"]);
    expect(c.onlyB.map((x) => x.email)).toEqual(["z@y.de"]);
    expect(c.both.map((x) => x.email)).toEqual(["both@y.de"]);
  });
});
