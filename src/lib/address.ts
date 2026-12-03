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

/** Domains so common that something one or two keystrokes away is almost surely a slip. */
const KNOWN = [
  "gmail.com", "googlemail.com", "outlook.com", "outlook.de", "hotmail.com", "hotmail.de", "hotmail.fr", "hotmail.es", "hotmail.co.uk",
  "live.com", "live.de", "live.fr", "msn.com", "yahoo.com", "yahoo.de", "yahoo.fr", "yahoo.es", "yahoo.co.uk", "ymail.com",
  "icloud.com", "me.com", "mac.com", "aol.com", "aol.de", "gmx.de", "gmx.net", "gmx.at", "gmx.ch", "gmx.com", "web.de",
  "t-online.de", "freenet.de", "posteo.de", "mailbox.org", "arcor.de", "online.de", "protonmail.com", "proton.me",
  "orange.fr", "wanadoo.fr", "free.fr", "laposte.net", "sfr.fr", "neuf.fr", "bluewin.ch", "telefonica.net", "movistar.es",
  "terra.es", "btinternet.com", "comcast.net", "verizon.net", "zoho.com", "yandex.com", "mail.ru",
];

/** Endings that are slips for .com and friends. */
const TLD_SLIPS: Record<string, string> = { con: "com", cmo: "com", ocm: "com", vom: "com", xom: "com", comm: "com", coom: "com", cpm: "com", "co,": "com", dee: "de", ded: "de", nett: "net", nte: "net", ner: "net", orgg: "org", ogr: "org" };

/** Edits between two strings (a swap of neighbours counts as one). */
function distance(a: string, b: string): number {
  const d: number[][] = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  }
  return d[a.length][b.length];
}

const known = new Set(KNOWN);

/** The domain a misspelt one was meant to be, or null. */
export function suggestDomain(domain: string): string | null {
  const d = domain.trim().toLowerCase();
  if (!d || known.has(d)) return null;
  const dot = d.lastIndexOf(".");
  const tld = dot >= 0 ? d.slice(dot + 1) : "";
  const fixedTld = TLD_SLIPS[tld] ? d.slice(0, dot + 1) + TLD_SLIPS[tld] : d;
  if (fixedTld !== d && known.has(fixedTld)) return fixedTld;
  // "gmail" without an ending, "gmailcom" without the dot.
  for (const k of KNOWN) if (d === k.split(".")[0] || d === k.replace(".", "")) return k;
  let best: string | null = null;
  let bestScore = Infinity;
  const ending = (x: string) => x.slice(x.indexOf("."));
  for (const k of KNOWN) {
    // Names of three letters (me, aol, msn) are too close to too many real domains.
    if (k.indexOf(".") <= 3) continue;
    const dist = distance(fixedTld, k);
    // One slip; two in longer names, as long as the ending is the same (yahoo.ca is real).
    const allowed = k.length >= 9 && ending(fixedTld) === ending(k) ? 2 : 1;
    if (dist > 0 && dist <= allowed && dist < bestScore) {
      best = k;
      bestScore = dist;
    }
  }
  if (best) return best;
  return fixedTld !== d ? fixedTld : null;
}

/** The address with a misspelt domain corrected, or null when nothing looks wrong. */
export function suggestFix(email: string): string | null {
  const at = email.lastIndexOf("@");
  if (at < 0) return null;
  const fix = suggestDomain(email.slice(at + 1));
  return fix ? email.slice(0, at + 1) + fix : null;
}
