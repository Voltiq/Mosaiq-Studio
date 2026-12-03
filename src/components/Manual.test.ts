import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { LANGUAGES } from "../lib/i18n";
import { chapters } from "./Manual";

const read = (code: string) => chapters(readFileSync(`docs/manual/${code}.md`, "utf8"));
const count = (html: string, tag: string) => html.split(`<${tag}>`).length - 1;

describe("the manual", () => {
  const english = read("en");

  it("splits into chapters", () => {
    expect(english.title).toBe("Mosaiq Studio manual");
    expect(english.chapters.length).toBeGreaterThan(12);
    expect(english.chapters[0].title).toBe("The window");
    expect(english.chapters.some((c) => c.html.includes("<table>"))).toBe(true);
    expect(english.intro).toContain("<p>");
  });

  it.each(LANGUAGES.filter((l) => l !== "en"))("%s has the same chapters, lists, tables and keys", (code) => {
    const other = read(code);
    expect(other.title).not.toBe("");
    expect(other.chapters.length).toBe(english.chapters.length);
    other.chapters.forEach((c, i) => {
      for (const tag of ["li", "tr", "p"]) expect(count(c.html, tag), `${code} chapter ${i + 1}, <${tag}>`).toBe(count(english.chapters[i].html, tag));
      // The same shortcuts and file names, written the same way.
      const codes = (html: string) => [...html.matchAll(/<code>(.*?)<\/code>/g)].map((m) => m[1]);
      expect(codes(c.html), `${code} chapter ${i + 1}, keys`).toEqual(codes(english.chapters[i].html));
    });
  });
});
