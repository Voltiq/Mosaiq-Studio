import { describe, expect, it } from "vitest";
import { cleanEmail, isValidEmail, parseAddresses, suggestFix } from "./address";
import { build, columnLetter, guessFor, splitValues } from "./importer";
import {
  addToLists,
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
    expect(m).toEqual({ table: 0, header: true, email: 3, name: 0, name2: 1, split: 2 });
    const b = build(f.tables[0], m);
    expect(b.rows).toEqual([
      { email: "anna@x.de", name: "Anna Schmidt", lists: ["Vertrieb"] },
      { email: "ben@x.de", name: "Ben Meier", lists: ["Einkauf", "Vertrieb"] },
    ]);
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
