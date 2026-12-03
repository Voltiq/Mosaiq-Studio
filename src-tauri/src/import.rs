//! Reading a file to import from: spreadsheets (Excel, OpenDocument),
//! CSV / TSV, vCard and LDIF become tables of text; plain text comes back
//! as it is, for the interface's address parser.
//!
//! vCard and LDIF files are turned into a table with the columns Name,
//! Email and List, one row per address and list, so the import dialog
//! treats every kind of file the same way.

use crate::codec::{base64_decode, decode_text, vcard_unescape};
use calamine::{open_workbook_auto, Data, Reader};
use serde::Serialize;
use std::collections::HashMap;
use std::path::Path;

/// More rows than anyone keeps in a mailing list; stops a wrong file from filling the memory.
const MAX_ROWS: usize = 200_000;

#[derive(Debug, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct Table {
    pub name: String,
    pub rows: Vec<Vec<String>>,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ImportFile {
    /// The file's name without its extension: the default name of a new list.
    pub name: String,
    /// "sheet", "csv", "vcard", "ldif" or "text".
    pub kind: String,
    pub tables: Vec<Table>,
    pub text: Option<String>,
}

pub fn read(path: &Path) -> Result<ImportFile, String> {
    let name = path.file_stem().map(|s| s.to_string_lossy().into_owned()).unwrap_or_default();
    let ext = path.extension().map(|e| e.to_string_lossy().to_lowercase()).unwrap_or_default();
    let file = |kind: &str, tables: Vec<Table>, text: Option<String>| ImportFile { name: name.clone(), kind: kind.into(), tables, text };
    match ext.as_str() {
        "xlsx" | "xlsm" | "xlsb" | "xls" | "xla" | "xlam" | "ods" => Ok(file("sheet", spreadsheet(path)?, None)),
        "vcf" | "vcard" => Ok(file("vcard", vec![vcard(&read_text(path)?)], None)),
        "ldif" | "ldi" => Ok(file("ldif", vec![ldif(&read_text(path)?)], None)),
        "csv" | "tsv" | "tab" => Ok(file("csv", vec![csv_table(&name, &read_text(path)?)], None)),
        _ => {
            let text = read_text(path)?;
            if text.contains("BEGIN:VCARD") {
                Ok(file("vcard", vec![vcard(&text)], None))
            } else if text.lines().any(|l| l.to_lowercase().starts_with("dn:")) {
                Ok(file("ldif", vec![ldif(&text)], None))
            } else {
                Ok(file("text", Vec::new(), Some(text)))
            }
        }
    }
}

fn read_text(path: &Path) -> Result<String, String> {
    let bytes = std::fs::read(path).map_err(|e| format!("Couldn't open the file: {e}"))?;
    if bytes.len() > 200 * 1024 * 1024 {
        return Err("The file is too large to import (over 200 MB).".into());
    }
    Ok(decode_text(&bytes))
}

// ----- Spreadsheets -----

fn spreadsheet(path: &Path) -> Result<Vec<Table>, String> {
    let mut book = open_workbook_auto(path).map_err(|e| format!("Couldn't read the spreadsheet: {e}"))?;
    let mut tables = Vec::new();
    for sheet in book.sheet_names().to_owned() {
        let Ok(range) = book.worksheet_range(&sheet) else { continue };
        let rows: Vec<Vec<String>> = range.rows().take(MAX_ROWS).map(|r| r.iter().map(cell).collect()).collect();
        tables.push(Table { name: sheet, rows: tidy(rows) });
    }
    if tables.is_empty() {
        return Err("The spreadsheet has no sheets that could be read.".into());
    }
    Ok(tables)
}

fn cell(d: &Data) -> String {
    match d {
        Data::Empty | Data::Error(_) => String::new(),
        Data::String(s) => s.trim().to_string(),
        Data::Float(f) if f.fract() == 0.0 && f.abs() < 1e15 => format!("{}", *f as i64),
        other => other.to_string().trim().to_string(),
    }
}

/// Drops empty rows and the empty columns at the right.
fn tidy(rows: Vec<Vec<String>>) -> Vec<Vec<String>> {
    let rows: Vec<Vec<String>> = rows.into_iter().filter(|r| r.iter().any(|c| !c.is_empty())).collect();
    let width = rows.iter().map(|r| r.iter().rposition(|c| !c.is_empty()).map_or(0, |i| i + 1)).max().unwrap_or(0);
    rows.into_iter()
        .map(|mut r| {
            r.resize(width, String::new());
            r
        })
        .collect()
}

// ----- CSV -----

/// The delimiter that splits the first lines most evenly: `;` (German Excel), `,`, tab or `|`.
fn delimiter(text: &str) -> u8 {
    let sample: Vec<&str> = text.lines().filter(|l| !l.trim().is_empty()).take(20).collect();
    let mut best = (b',', 0usize);
    for d in [b';', b',', b'\t', b'|'] {
        let counts: Vec<usize> = sample.iter().map(|l| count_outside_quotes(l, d as char)).collect();
        let Some(&first) = counts.first() else { continue };
        if first == 0 {
            continue;
        }
        let even = counts.iter().filter(|&&c| c == first).count();
        let score = even * 100 + first;
        if score > best.1 {
            best = (d, score);
        }
    }
    best.0
}

fn count_outside_quotes(line: &str, d: char) -> usize {
    let mut inside = false;
    line.chars()
        .filter(|&c| {
            if c == '"' {
                inside = !inside;
            }
            c == d && !inside
        })
        .count()
}

pub fn csv_table(name: &str, text: &str) -> Table {
    let mut reader = csv::ReaderBuilder::new().has_headers(false).flexible(true).delimiter(delimiter(text)).from_reader(text.as_bytes());
    let rows = reader
        .records()
        .filter_map(|r| r.ok())
        .take(MAX_ROWS)
        .map(|r| r.iter().map(|c| c.trim().to_string()).collect())
        .collect();
    Table { name: name.to_string(), rows: tidy(rows) }
}

// ----- vCard -----

struct Card {
    uid: String,
    name: String,
    emails: Vec<String>,
    group: bool,
    members: Vec<String>,
    categories: Vec<String>,
    /// Company, department, phone, notes.
    extra: [String; 4],
}

/// Adds the columns Company, Department, Phone and Notes to a table of Name, Email, List, but only
/// those somebody has a value in, so files without them read as before.
fn with_extras(mut rows: Vec<Vec<String>>, extras: Vec<[String; 4]>) -> Vec<Vec<String>> {
    const HEADS: [&str; 4] = ["Company", "Department", "Phone", "Notes"];
    for (i, head) in HEADS.iter().enumerate() {
        if !extras.iter().any(|e| !e[i].is_empty()) {
            continue;
        }
        rows[0].push(head.to_string());
        for (r, row) in rows.iter_mut().skip(1).enumerate() {
            row.push(extras.get(r).map(|e| e[i].clone()).unwrap_or_default());
        }
    }
    rows
}

fn decode_qp(s: &str) -> String {
    let bytes = s.as_bytes();
    let mut out = Vec::with_capacity(bytes.len());
    let mut i = 0;
    while i < bytes.len() {
        if bytes[i] == b'=' && i + 2 < bytes.len() {
            if let (Some(h), Some(l)) = (bytes.get(i + 1).and_then(|c| (*c as char).to_digit(16)), bytes.get(i + 2).and_then(|c| (*c as char).to_digit(16))) {
                out.push((h * 16 + l) as u8);
                i += 3;
                continue;
            }
        }
        out.push(bytes[i]);
        i += 1;
    }
    String::from_utf8(out.clone()).unwrap_or_else(|_| encoding_rs::WINDOWS_1252.decode(&out).0.into_owned())
}

/// Logical lines: folded lines joined, and quoted-printable soft breaks too (vCard 2.1, as Outlook writes it).
fn unfold(text: &str) -> Vec<String> {
    let mut lines: Vec<String> = Vec::new();
    for raw in text.split('\n') {
        let raw = raw.strip_suffix('\r').unwrap_or(raw);
        if let Some(last) = lines.last_mut() {
            if last.to_uppercase().contains("QUOTED-PRINTABLE") && last.ends_with('=') {
                last.pop();
                last.push_str(raw.trim_start());
                continue;
            }
            if raw.starts_with(' ') || raw.starts_with('\t') {
                last.push_str(&raw[1..]);
                continue;
            }
        }
        lines.push(raw.to_string());
    }
    lines
}

/// `a,b\,c` → `a`, `b\,c`: splits at the separators that aren't escaped.
fn split_unescaped(value: &str, sep: char) -> Vec<String> {
    let mut out = vec![String::new()];
    let mut escaped = false;
    for c in value.chars() {
        if c == sep && !escaped {
            out.push(String::new());
            continue;
        }
        escaped = c == '\\' && !escaped;
        if let Some(last) = out.last_mut() {
            last.push(c);
        }
    }
    out
}

pub fn vcard(text: &str) -> Table {
    let mut cards: Vec<Card> = Vec::new();
    let mut current: Option<Card> = None;
    for line in unfold(text) {
        let Some((head, value)) = line.split_once(':') else { continue };
        let mut params = head.split(';');
        let key = params.next().unwrap_or("").rsplit('.').next().unwrap_or("").to_uppercase();
        let params: Vec<String> = params.map(|p| p.to_uppercase()).collect();
        let value = if params.iter().any(|p| p.contains("QUOTED-PRINTABLE")) { decode_qp(value) } else { value.to_string() };
        match key.as_str() {
            "BEGIN" if value.eq_ignore_ascii_case("VCARD") => {
                current = Some(Card { uid: String::new(), name: String::new(), emails: vec![], group: false, members: vec![], categories: vec![], extra: Default::default() })
            }
            "END" if value.eq_ignore_ascii_case("VCARD") => {
                if let Some(c) = current.take() {
                    cards.push(c);
                }
            }
            _ => {
                let Some(c) = current.as_mut() else { continue };
                match key.as_str() {
                    "UID" => c.uid = value.trim().to_string(),
                    "FN" => c.name = vcard_unescape(value.trim()),
                    "N" if c.name.is_empty() => {
                        let parts: Vec<String> = value.split(';').map(vcard_unescape).collect();
                        let given = parts.get(1).cloned().unwrap_or_default();
                        let family = parts.first().cloned().unwrap_or_default();
                        c.name = format!("{given} {family}").trim().to_string();
                    }
                    "EMAIL" => {
                        let e = value.trim().trim_start_matches("mailto:").trim();
                        if !e.is_empty() {
                            if params.iter().any(|p| p.contains("PREF")) {
                                c.emails.insert(0, e.to_string());
                            } else {
                                c.emails.push(e.to_string());
                            }
                        }
                    }
                    "ORG" => {
                        let parts: Vec<String> = split_unescaped(&value, ';').into_iter().map(|p| vcard_unescape(&p).trim().to_string()).collect();
                        c.extra[0] = parts.first().cloned().unwrap_or_default();
                        c.extra[1] = parts.get(1).cloned().unwrap_or_default();
                    }
                    "TEL" if c.extra[2].is_empty() => c.extra[2] = vcard_unescape(value.trim().trim_start_matches("tel:")),
                    "NOTE" => c.extra[3] = vcard_unescape(value.trim()),
                    "KIND" | "X-ADDRESSBOOKSERVER-KIND" => c.group = value.trim().eq_ignore_ascii_case("group"),
                    "MEMBER" | "X-ADDRESSBOOKSERVER-MEMBER" => c.members.push(value.trim().to_string()),
                    "CATEGORIES" => c.categories.extend(
                        split_unescaped(&value, ',').into_iter().map(|s| vcard_unescape(&s).trim().to_string()).filter(|s| !s.is_empty() && !s.starts_with('*')),
                    ),
                    _ => {}
                }
            }
        }
    }

    // Which groups each person is in: by "urn:uuid:<uid>" or "mailto:<address>".
    let mut lists_of: HashMap<String, Vec<String>> = HashMap::new();
    let mut extra: Vec<(String, String, String)> = Vec::new();
    let people: Vec<&Card> = cards.iter().filter(|c| !c.group).collect();
    for g in cards.iter().filter(|c| c.group) {
        for m in &g.members {
            let lower = m.to_lowercase();
            if let Some(mail) = lower.strip_prefix("mailto:") {
                let found = people.iter().find(|p| p.emails.iter().any(|e| e.eq_ignore_ascii_case(mail)));
                match found {
                    Some(p) => lists_of.entry(p.uid.clone() + "\u{0}" + &p.emails[0]).or_default().push(g.name.clone()),
                    None => extra.push((String::new(), m[7..].to_string(), g.name.clone())),
                }
            } else {
                let uid = m.trim_start_matches("urn:uuid:");
                if let Some(p) = people.iter().find(|p| !p.uid.is_empty() && p.uid.eq_ignore_ascii_case(uid)) {
                    if let Some(first) = p.emails.first() {
                        lists_of.entry(p.uid.clone() + "\u{0}" + first).or_default().push(g.name.clone());
                    }
                }
            }
        }
    }

    let mut rows = vec![vec!["Name".to_string(), "Email".to_string(), "List".to_string()]];
    let mut extras = Vec::new();
    for p in people {
        let Some(first) = p.emails.first() else { continue };
        let mut lists = p.categories.clone();
        if let Some(more) = lists_of.get(&(p.uid.clone() + "\u{0}" + first)) {
            lists.extend(more.iter().cloned());
        }
        let mut seen = std::collections::HashSet::new();
        lists.retain(|l| seen.insert(l.to_lowercase()));
        rows.push(vec![p.name.clone(), first.clone(), lists.join("; ")]);
        extras.push(p.extra.clone());
    }
    for (name, email, list) in extra {
        rows.push(vec![name, email, list]);
    }
    Table { name: "vCard".into(), rows: with_extras(rows, extras) }
}

// ----- LDIF -----

/// The `mail=` (or `cn=`) part of a member's distinguished name: "cn=Anna Schmidt,mail=anna@x.de".
fn dn_part(dn: &str, key: &str) -> Option<String> {
    dn.split(',').find_map(|p| {
        let (k, v) = p.split_once('=')?;
        k.trim().eq_ignore_ascii_case(key).then(|| v.trim().to_string())
    })
}

pub fn ldif(text: &str) -> Table {
    let mut records: Vec<Vec<(String, String)>> = vec![Vec::new()];
    for line in unfold(text) {
        if line.trim().is_empty() {
            if !records.last().is_some_and(|r| r.is_empty()) {
                records.push(Vec::new());
            }
            continue;
        }
        if line.starts_with('#') {
            continue;
        }
        let Some((key, rest)) = line.split_once(':') else { continue };
        let value = if let Some(b64) = rest.strip_prefix(':') {
            base64_decode(b64.trim()).map(|b| String::from_utf8_lossy(&b).into_owned()).unwrap_or_default()
        } else {
            rest.trim().to_string()
        };
        if let Some(r) = records.last_mut() {
            r.push((key.trim().to_lowercase(), value));
        }
    }

    let get = |r: &Vec<(String, String)>, k: &str| r.iter().find(|(key, _)| key == k).map(|(_, v)| v.clone()).unwrap_or_default();
    let mut people: Vec<(String, String, [String; 4])> = Vec::new();
    let mut lists_of: HashMap<String, Vec<String>> = HashMap::new();
    let mut extra: Vec<(String, String, String)> = Vec::new();
    for r in records.iter().filter(|r| !r.is_empty()) {
        let classes: Vec<String> = r.iter().filter(|(k, _)| k == "objectclass").map(|(_, v)| v.to_lowercase()).collect();
        if classes.iter().any(|c| c == "groupofnames" || c == "groupofuniquenames") {
            let name = get(r, "cn");
            for (_, dn) in r.iter().filter(|(k, _)| k == "member" || k == "uniquemember") {
                if let Some(mail) = dn_part(dn, "mail") {
                    lists_of.entry(mail.to_lowercase()).or_default().push(name.clone());
                    extra.push((dn_part(dn, "cn").unwrap_or_default(), mail, name.clone()));
                }
            }
        } else {
            let mail = get(r, "mail");
            if mail.is_empty() {
                continue;
            }
            let mut name = get(r, "cn");
            if name.is_empty() {
                name = format!("{} {}", get(r, "givenname"), get(r, "sn")).trim().to_string();
            }
            people.push((name, mail, [get(r, "o"), get(r, "ou"), get(r, "telephonenumber"), get(r, "description")]));
        }
    }

    let mut rows = vec![vec!["Name".to_string(), "Email".to_string(), "List".to_string()]];
    let mut seen = std::collections::HashSet::new();
    let mut extras = Vec::new();
    for (name, mail, extra) in &people {
        let lists = lists_of.get(&mail.to_lowercase()).cloned().unwrap_or_default();
        seen.insert(mail.to_lowercase());
        rows.push(vec![name.clone(), mail.clone(), lists.join("; ")]);
        extras.push(extra.clone());
    }
    // Group members without an entry of their own.
    for (name, mail, list) in extra {
        if !seen.contains(&mail.to_lowercase()) {
            rows.push(vec![name, mail, list]);
        }
    }
    Table { name: "LDIF".into(), rows: with_extras(rows, extras) }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn csv_with_semicolons_and_quotes() {
        let t = csv_table("x", "Name;E-Mail\r\n\"Müller, Anna\";anna@x.de\r\n;\r\nBen;ben@x.de;\r\n");
        assert_eq!(t.rows, vec![vec!["Name", "E-Mail"], vec!["Müller, Anna", "anna@x.de"], vec!["Ben", "ben@x.de"]]);
    }

    #[test]
    fn csv_with_commas_and_tabs() {
        assert_eq!(csv_table("x", "a,b\nc,d").rows[1], vec!["c", "d"]);
        assert_eq!(csv_table("x", "a\tb\nc\td").rows[1], vec!["c", "d"]);
    }

    #[test]
    fn vcard_people_groups_and_categories() {
        let text = "BEGIN:VCARD\r\nVERSION:4.0\r\nUID:1\r\nFN:Anna\r\n  Schmidt\r\nEMAIL;TYPE=work:anna@x.de\r\nCATEGORIES:Team,Friends\r\nEND:VCARD\r\n\
BEGIN:VCARD\r\nVERSION:3.0\r\nN:Meier;Ben;;;\r\nitem1.EMAIL;type=INTERNET:ben@x.de\r\nEND:VCARD\r\n\
BEGIN:VCARD\r\nVERSION:4.0\r\nKIND:group\r\nFN:Board\r\nMEMBER:urn:uuid:1\r\nMEMBER:mailto:carl@x.de\r\nEND:VCARD\r\n";
        let t = vcard(text);
        assert_eq!(t.rows[1], vec!["Anna Schmidt", "anna@x.de", "Team; Friends; Board"]);
        assert_eq!(t.rows[2], vec!["Ben Meier", "ben@x.de", ""]);
        assert_eq!(t.rows[3], vec!["", "carl@x.de", "Board"]);
    }

    #[test]
    fn vcard_quoted_printable() {
        let t = vcard("BEGIN:VCARD\nVERSION:2.1\nFN;CHARSET=UTF-8;ENCODING=QUOTED-PRINTABLE:J=C3=BCrgen=20=\nM=C3=BCller\nEMAIL;PREF;INTERNET:j@x.de\nEND:VCARD\n");
        assert_eq!(t.rows[1][0], "Jürgen Müller");
    }

    #[test]
    fn ldif_people_and_lists() {
        let text = "dn: cn=Anna,mail=anna@x.de\nobjectclass: person\ncn: Anna\nmail: anna@x.de\n\n\
dn: cn=J\nobjectclass: person\ncn:: SsO8cmdlbg==\nmail: j@x.de\n\n\
dn: cn=Team\nobjectclass: top\nobjectclass: groupOfNames\ncn: Team\nmember: cn=Anna,mail=anna@x.de\nmember: cn=Zoe,mail=zoe@x.de\n";
        let t = ldif(text);
        assert_eq!(t.rows[1], vec!["Anna", "anna@x.de", "Team"]);
        assert_eq!(t.rows[2], vec!["Jürgen", "j@x.de", ""]);
        assert_eq!(t.rows[3], vec!["Zoe", "zoe@x.de", "Team"]);
    }

    #[test]
    fn reads_an_xlsx_file() {
        let dir = tempfile::tempdir().unwrap();
        let path = dir.path().join("Kunden.xlsx");
        let mut book = rust_xlsxwriter::Workbook::new();
        let sheet = book.add_worksheet();
        sheet.write_string(0, 0, "Name").unwrap();
        sheet.write_string(0, 1, "E-Mail").unwrap();
        sheet.write_string(1, 0, "Anna").unwrap();
        sheet.write_string(1, 1, "anna@x.de").unwrap();
        sheet.write_number(2, 0, 42.0).unwrap();
        book.save(&path).unwrap();
        let f = read(&path).unwrap();
        assert_eq!(f.name, "Kunden");
        assert_eq!(f.tables[0].rows, vec![vec!["Name", "E-Mail"], vec!["Anna", "anna@x.de"], vec!["42", ""]]);
    }
}
