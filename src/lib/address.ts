/*
 * Email addresses: finding them in whatever was typed or pasted, and
 * telling a valid one from a typo.
 *
 * parseAddresses understands the ways addresses get copied around:
 *   anna@firma.de, ben@firma.de; carl@firma.de
 *   Anna Schmidt <anna@firma.de>, "Müller, Ben" <ben@firma.de>
 *   anna@firma.de (Anna Schmidt)
 *   Anna Schmidt	anna@firma.de            (rows pasted from Excel)
 *   Anna Schmidt anna@firma.de            (one per line)
 */

export interface Parsed {
  name: string;
  email: string;
}

const LOCAL = "[\\p{L}\\p{N}._%+'!#$&*/=?^`{|}~-]+";
const LABEL = "[\\p{L}\\p{N}](?:[\\p{L}\\p{N}-]*[\\p{L}\\p{N}])?";
const DOMAIN = `${LABEL}(?:\\.${LABEL})+`;
const FIND = new RegExp(`(?:mailto:)?(${LOCAL}@${DOMAIN})`, "giu");
const HAS = new RegExp(`${LOCAL}@${DOMAIN}`, "iu");
const VALID = new RegExp(`^${LOCAL}@${LABEL}(?:\\.${LABEL})*\\.\\p{L}{2,}$`, "u");

/** The form compared when looking for the same address twice. */
export function emailKey(email: string): string {
  return email.trim().toLowerCase();
}

export function isValidEmail(email: string): boolean {
  const e = email.trim();
  if (e.length > 254 || !VALID.test(e)) return false;
  const [local] = e.split("@");
  return local.length <= 64 && !local.startsWith(".") && !local.endsWith(".") && !e.includes("..");
}

/** An address as typed, tidied: no mailto:, angle brackets, quotes or trailing punctuation. */
export function cleanEmail(email: string): string {
  return email
    .trim()
    .replace(/^[<("'\s]+/, "")
    .replace(/^mailto:/i, "")
    .replace(/[>)"'\s.,;:]+$/, "");
}

/** A name around an address, tidied; empty when it doesn't look like a name. */
export function cleanName(text: string, email = ""): string {
  let s = text
    .replace(/mailto:/gi, "")
    .replace(/[<>[\]]/g, " ")
    .replace(/^\s*(to|cc|bcc|an|von|from|de|à|para|e-?mail)\s*:\s*/i, "")
    .replace(/^[\s"'(),;:|-]+|[\s"'(),;:|-]+$/g, "")
    .replace(/\s+/g, " ")
    .trim();
  if (s.includes("@") || s.length > 80 || /^\d+$/.test(s)) s = "";
  if (email && s.toLowerCase() === email.toLowerCase()) s = "";
  return s;
}

function fromLine(line: string): Parsed[] {
  // Cells pasted from a spreadsheet: the name is in the cells without an address.
  if (line.includes("\t")) {
    const cells = line.split("\t").map((c) => c.trim());
    const withMail = cells.filter((c) => HAS.test(c));
    if (withMail.length) {
      const nameCells = cells.filter((c) => c && !c.includes("@") && !/\d{3}/.test(c)).slice(0, 2);
      const name = cleanName(nameCells.join(" "));
      return withMail.flatMap((c) => fromLine(c).map((p) => ({ email: p.email, name: p.name || name })));
    }
  }

  const found: Parsed[] = [];
  const matches = [...line.matchAll(FIND)];
  let from = 0;
  matches.forEach((m, i) => {
    const email = cleanEmail(m[1]);
    const start = m.index ?? 0;
    let end = start + m[0].length;
    let before = line.slice(from, start);
    // Only the part after the last ";" or after the previous address's ">" belongs to this one.
    before = before.replace(/^[\s>)"',;]*/, "");
    const semi = before.lastIndexOf(";");
    if (semi >= 0) before = before.slice(semi + 1);
    // A name in quotes wins over everything else.
    const quoted = /"([^"]+)"/.exec(before);
    let name = cleanName(quoted ? quoted[1] : before, email);
    // "anna@firma.de (Anna Schmidt)"
    const after = /^\s*>?\s*\(([^)]+)\)/.exec(line.slice(end));
    if (after) {
      if (!name) name = cleanName(after[1], email);
      end += after[0].length;
    }
    // "anna@firma.de Anna Schmidt" on a line of its own.
    if (!name && i === matches.length - 1 && matches.length === 1) {
      const rest = line.slice(end);
      if (!/[,;]/.test(rest)) name = cleanName(rest, email);
    }
    found.push({ email, name });
    from = end;
  });
  return found;
}

/** Every address in `text`, once each (the first name found for it is kept). */
export function parseAddresses(text: string): Parsed[] {
  const out: Parsed[] = [];
  const seen = new Map<string, Parsed>();
  for (const line of text.split(/\r?\n/)) {
    for (const p of fromLine(line)) {
      if (!p.email) continue;
      const key = emailKey(p.email);
      const known = seen.get(key);
      if (known) {
        if (!known.name && p.name) known.name = p.name;
        continue;
      }
      const item = { email: p.email, name: p.name };
      seen.set(key, item);
      out.push(item);
    }
  }
  return out;
}

/** Common slips in the domain: "gmial.com" → "gmail.com". */
const TYPOS: Record<string, string> = {
  "gmial.com": "gmail.com",
  "gmai.com": "gmail.com",
  "gamil.com": "gmail.com",
  "gmail.co": "gmail.com",
  "gmail.de": "gmail.com",
  "gmx.dee": "gmx.de",
  "hotmial.com": "hotmail.com",
  "hotmail.co": "hotmail.com",
  "outlok.com": "outlook.com",
  "outloo.com": "outlook.com",
  "yahooo.com": "yahoo.com",
  "yaho.com": "yahoo.com",
  "web.dee": "web.de",
  "t-onlien.de": "t-online.de",
  "iclod.com": "icloud.com",
  "icloud.co": "icloud.com",
};

/** The address with a misspelt well-known domain corrected, or null when nothing looks wrong. */
export function suggestFix(email: string): string | null {
  const at = email.lastIndexOf("@");
  if (at < 0) return null;
  const domain = email.slice(at + 1).toLowerCase();
  const fix = TYPOS[domain];
  return fix ? email.slice(0, at + 1) + fix : null;
}
