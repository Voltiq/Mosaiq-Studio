//! Writing lists to files other mail apps and Excel can read.
//!
//! - `xlsx`: one sheet per list (Name, Email).
//! - `csv`: List, Name, Email, UTF-8 with a BOM so Excel reads umlauts.
//! - `google`: Google Contacts CSV; each list becomes a label (a group in Gmail).
//! - `outlook`: Outlook CSV; each list becomes a category (new Outlook, Outlook.com).
//! - `vcard3`: vCard 3.0, groups in Apple's form plus CATEGORIES (Apple Mail, eM Client, Mailbird…).
//! - `vcard4`: vCard 4.0 with `KIND:group` (RFC 6350).
//! - `ldif`: people and `groupOfNames` lists (Thunderbird, Evolution, SeaMonkey…).

use crate::codec::{base64_encode, vcard_escape, vcard_fold};
use crate::model::{split_name, Member, Resolved};
use rust_xlsxwriter::{Format, Workbook};
use std::collections::{BTreeMap, HashSet};
use std::path::Path;

pub fn export(path: &Path, format: &str, lists: &[Resolved]) -> Result<(), String> {
    match format {
        "xlsx" => xlsx(path, lists),
        "csv" => write(path, &with_bom(&csv_lists(lists))),
        "google" => write(path, &with_bom(&google_csv(lists))),
        "outlook" => write(path, &with_bom(&outlook_csv(lists))),
        "vcard3" => write(path, &vcard(lists, 3)),
        "vcard4" => write(path, &vcard(lists, 4)),
        "ldif" => write(path, &ldif(lists)),
        _ => Err(format!("Unknown export format: {format}")),
    }
}

fn write(path: &Path, text: &str) -> Result<(), String> {
    std::fs::write(path, text.as_bytes()).map_err(|e| format!("Couldn't write the file: {e}"))
}

fn with_bom(s: &str) -> String {
    format!("\u{feff}{s}")
}

/// A CSV field, quoted when it needs to be.
fn field(s: &str) -> String {
    if s.contains([',', '"', '\n', '\r', ';']) {
        format!("\"{}\"", s.replace('"', "\"\""))
    } else {
        s.to_string()
    }
}

fn csv_line(fields: &[&str]) -> String {
    fields.iter().map(|f| field(f)).collect::<Vec<_>>().join(",") + "\r\n"
}

pub fn csv_lists(lists: &[Resolved]) -> String {
    let mut out = csv_line(&["List", "Name", "Email"]);
    for l in lists {
        for m in &l.members {
            out += &csv_line(&[&l.name, &m.name, &m.email]);
        }
    }
    out
}

/// Every person once, with the names of the lists they're in.
pub fn people(lists: &[Resolved]) -> Vec<(Member, Vec<String>)> {
    let mut by_email: BTreeMap<String, (Member, Vec<String>)> = BTreeMap::new();
    let mut order: Vec<String> = Vec::new();
    for l in lists {
        for m in &l.members {
            let key = m.email.to_lowercase();
            let entry = by_email.entry(key.clone()).or_insert_with(|| {
                order.push(key.clone());
                (m.clone(), Vec::new())
            });
            if !entry.1.contains(&l.name) {
                entry.1.push(l.name.clone());
            }
        }
    }
    order.into_iter().filter_map(|k| by_email.remove(&k)).collect()
}

pub fn google_csv(lists: &[Resolved]) -> String {
    let mut out = csv_line(&["First Name", "Last Name", "Labels", "E-mail 1 - Label", "E-mail 1 - Value"]);
    for (m, names) in people(lists) {
        let (first, last) = split_name(&m.name);
        let labels = std::iter::once("* myContacts".to_string()).chain(names).collect::<Vec<_>>().join(" ::: ");
        out += &csv_line(&[&first, &last, &labels, "* Other", &m.email]);
    }
    out
}

pub fn outlook_csv(lists: &[Resolved]) -> String {
    let mut out = csv_line(&["First Name", "Last Name", "E-mail Address", "E-mail Display Name", "Categories"]);
    for (m, names) in people(lists) {
        let (first, last) = split_name(&m.name);
        let display = if m.name.is_empty() { m.email.clone() } else { format!("{} ({})", m.name, m.email) };
        out += &csv_line(&[&first, &last, &m.email, &display, &names.join(";")]);
    }
    out
}

fn card_line(out: &mut String, line: &str) {
    out.push_str(&vcard_fold(line));
    out.push_str("\r\n");
}

pub fn vcard(lists: &[Resolved], version: u8) -> String {
    let lists = canonical(lists);
    let mut out = String::new();
    for (m, names) in people(&lists) {
        out += &person_card(&m, &names, version);
    }
    for l in &lists {
        out += &group_card(l, version);
    }
    out
}

/// The lists with each address's members pointing at one id, the one its person card gets,
/// so a group never names a card that isn't there.
pub fn canonical(lists: &[Resolved]) -> Vec<Resolved> {
    let mut first: std::collections::HashMap<String, String> = std::collections::HashMap::new();
    let mut out = lists.to_vec();
    for l in &mut out {
        for m in &mut l.members {
            m.id = first.entry(m.email.to_lowercase()).or_insert_with(|| m.id.clone()).clone();
        }
    }
    out
}

/// One person as a vCard 3.0 or 4.0, with the lists they're in as CATEGORIES.
pub fn person_card(m: &Member, lists: &[String], version: u8) -> String {
    let mut out = String::new();
    let (first, last) = split_name(&m.name);
    card_line(&mut out, "BEGIN:VCARD");
    card_line(&mut out, &format!("VERSION:{version}.0"));
    card_line(&mut out, &format!("UID:{}", uid(&m.id)));
    card_line(&mut out, &format!("FN:{}", vcard_escape(if m.name.is_empty() { &m.email } else { &m.name })));
    card_line(&mut out, &format!("N:{};{};;;", vcard_escape(&last), vcard_escape(&first)));
    card_line(&mut out, &if version == 3 { format!("EMAIL;TYPE=INTERNET:{}", m.email) } else { format!("EMAIL:{}", m.email) });
    if !lists.is_empty() {
        card_line(&mut out, &format!("CATEGORIES:{}", lists.iter().map(|n| vcard_escape(n)).collect::<Vec<_>>().join(",")));
    }
    card_line(&mut out, "END:VCARD");
    out
}

/// A list as a group card: vCard 4.0 `KIND:group` with `MEMBER`, or in vCard 3.0 Apple's
/// `X-ADDRESSBOOKSERVER-KIND` / `-MEMBER`, which Apple Contacts, eM Client and DAVx5 read.
pub fn group_card(l: &Resolved, version: u8) -> String {
    let mut out = String::new();
    card_line(&mut out, "BEGIN:VCARD");
    card_line(&mut out, &format!("VERSION:{version}.0"));
    card_line(&mut out, &format!("UID:{}", uid(&l.id)));
    card_line(&mut out, &format!("FN:{}", vcard_escape(&l.name)));
    card_line(&mut out, &format!("N:{};;;;", vcard_escape(&l.name)));
    card_line(&mut out, if version == 3 { "X-ADDRESSBOOKSERVER-KIND:group" } else { "KIND:group" });
    if !l.description.is_empty() {
        card_line(&mut out, &format!("NOTE:{}", vcard_escape(&l.description)));
    }
    let mut seen = HashSet::new();
    for m in l.members.iter().filter(|m| seen.insert(m.email.to_lowercase())) {
        let key = if version == 3 { "X-ADDRESSBOOKSERVER-MEMBER" } else { "MEMBER" };
        card_line(&mut out, &format!("{key}:urn:uuid:{}", uid(&m.id)));
    }
    card_line(&mut out, "END:VCARD");
    out
}

/// Our ids are UUIDs already; anything else is made into one so other apps accept it.
pub fn uid(id: &str) -> String {
    let hex: String = id.chars().filter(|c| c.is_ascii_hexdigit()).collect();
    if hex.len() == 32 {
        format!("{}-{}-{}-{}-{}", &hex[0..8], &hex[8..12], &hex[12..16], &hex[16..20], &hex[20..32]).to_lowercase()
    } else {
        let h = crate::model::fnv(&[id]);
        let h2 = crate::model::fnv(&[id, "2"]);
        format!("{}-{}-{}-{}-{}", &h[0..8], &h[8..12], &h[12..16], &h2[0..4], &h2[4..16])
    }
}

/// An LDIF line: base64 when the value isn't plain ASCII or starts with something LDIF reserves.
fn ldif_line(out: &mut String, key: &str, value: &str) {
    let safe = value.bytes().all(|b| (0x20..0x7f).contains(&b)) && !value.starts_with([' ', ':', '<']) && !value.ends_with(' ');
    if safe {
        out.push_str(&format!("{key}: {value}\n"));
    } else {
        out.push_str(&format!("{key}:: {}\n", base64_encode(value.as_bytes())));
    }
}

fn dn_escape(s: &str) -> String {
    s.replace('\\', "\\\\").replace(',', "\\,").replace('+', "\\+").replace('"', "\\\"").replace('<', "\\<").replace('>', "\\>").replace(';', "\\;").replace('=', "\\=")
}

pub fn ldif(lists: &[Resolved]) -> String {
    let mut out = String::new();
    let dn = |m: &Member| format!("cn={},mail={}", dn_escape(if m.name.is_empty() { &m.email } else { &m.name }), dn_escape(&m.email));
    for (m, _) in people(lists) {
        let (first, last) = split_name(&m.name);
        ldif_line(&mut out, "dn", &dn(&m));
        for class in ["top", "person", "organizationalPerson", "inetOrgPerson", "mozillaAbPersonAlpha"] {
            ldif_line(&mut out, "objectclass", class);
        }
        if !first.is_empty() {
            ldif_line(&mut out, "givenName", &first);
        }
        if !last.is_empty() {
            ldif_line(&mut out, "sn", &last);
        }
        ldif_line(&mut out, "cn", if m.name.is_empty() { &m.email } else { &m.name });
        ldif_line(&mut out, "mail", &m.email);
        out.push('\n');
    }
    for l in lists {
        ldif_line(&mut out, "dn", &format!("cn={}", dn_escape(&l.name)));
        ldif_line(&mut out, "objectclass", "top");
        ldif_line(&mut out, "objectclass", "groupOfNames");
        ldif_line(&mut out, "cn", &l.name);
        if !l.description.is_empty() {
            ldif_line(&mut out, "description", &l.description);
        }
        let mut seen = HashSet::new();
        for m in l.members.iter().filter(|m| seen.insert(m.email.to_lowercase())) {
            ldif_line(&mut out, "member", &dn(m));
        }
        out.push('\n');
    }
    out
}

/// Excel's sheet names: 31 characters at most, none of `[]:*?/\`, unique.
fn sheet_name(name: &str, used: &mut HashSet<String>) -> String {
    let clean: String = name.chars().map(|c| if "[]:*?/\\".contains(c) { ' ' } else { c }).collect();
    let clean = clean.trim().trim_matches('\'').to_string();
    let base: String = if clean.is_empty() { "List".into() } else { clean.chars().take(31).collect() };
    let mut candidate = base.clone();
    let mut n = 2;
    while used.contains(&candidate.to_lowercase()) {
        let suffix = format!(" ({n})");
        candidate = base.chars().take(31 - suffix.chars().count()).collect::<String>() + &suffix;
        n += 1;
    }
    used.insert(candidate.to_lowercase());
    candidate
}

fn xlsx(path: &Path, lists: &[Resolved]) -> Result<(), String> {
    let err = |e: rust_xlsxwriter::XlsxError| format!("Couldn't write the Excel file: {e}");
    let mut book = Workbook::new();
    let bold = Format::new().set_bold();
    let mut used = HashSet::new();
    for l in lists {
        let sheet = book.add_worksheet();
        sheet.set_name(sheet_name(&l.name, &mut used)).map_err(err)?;
        sheet.write_string_with_format(0, 0, "Name", &bold).map_err(err)?;
        sheet.write_string_with_format(0, 1, "Email", &bold).map_err(err)?;
        let mut w_name = 12usize;
        let mut w_mail = 16usize;
        for (i, m) in l.members.iter().enumerate() {
            let row = i as u32 + 1;
            sheet.write_string(row, 0, &m.name).map_err(err)?;
            sheet.write_string(row, 1, &m.email).map_err(err)?;
            w_name = w_name.max(m.name.chars().count());
            w_mail = w_mail.max(m.email.chars().count());
        }
        sheet.set_column_width(0, (w_name.min(60) + 2) as f64).map_err(err)?;
        sheet.set_column_width(1, (w_mail.min(80) + 2) as f64).map_err(err)?;
        sheet.set_freeze_panes(1, 0).map_err(err)?;
    }
    if lists.is_empty() {
        book.add_worksheet();
    }
    book.save(path).map_err(err)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn lists() -> Vec<Resolved> {
        let anna = Member { id: "0f8fad5b-d9cb-469f-a165-70867728950e".into(), email: "anna@x.de".into(), name: "Anna Müller".into() };
        let ben = Member { id: "b".into(), email: "ben@x.de".into(), name: "".into() };
        vec![
            Resolved { id: "l1".into(), name: "Team, Nord".into(), description: "Alle".into(), color: String::new(), members: vec![anna.clone(), ben] },
            Resolved { id: "l2".into(), name: "Vorstand".into(), description: "".into(), color: String::new(), members: vec![anna] },
        ]
    }

    #[test]
    fn csv_quotes_fields() {
        let s = csv_lists(&lists());
        assert!(s.starts_with("List,Name,Email\r\n\"Team, Nord\",Anna Müller,anna@x.de\r\n"));
    }

    #[test]
    fn google_labels_every_list_once_per_person() {
        let s = google_csv(&lists());
        assert!(s.contains("Anna,Müller,\"* myContacts ::: Team, Nord ::: Vorstand\",* Other,anna@x.de"), "{s}");
        assert_eq!(s.lines().count(), 3);
    }

    #[test]
    fn vcard_groups() {
        let s = vcard(&lists(), 4);
        assert!(s.contains("UID:0f8fad5b-d9cb-469f-a165-70867728950e"));
        assert!(s.contains("KIND:group\r\nNOTE:Alle\r\nMEMBER:urn:uuid:0f8fad5b"), "{s}");
        assert!(s.contains("FN:Team\\, Nord"));
        let s3 = vcard(&lists(), 3);
        assert!(s3.contains("X-ADDRESSBOOKSERVER-KIND:group"));
        assert!(s3.contains("CATEGORIES:Team\\, Nord,Vorstand"));
    }

    #[test]
    fn ldif_round_trips_through_the_importer() {
        let text = ldif(&lists());
        assert!(text.contains("cn:: QW5uYSBNw7xsbGVy"));
        let back = crate::import::ldif(&text);
        assert_eq!(back.rows[1], vec!["Anna Müller", "anna@x.de", "Team, Nord; Vorstand"]);
        assert_eq!(back.rows[2], vec!["ben@x.de", "ben@x.de", "Team, Nord"]);
    }

    #[test]
    fn vcard_round_trips_through_the_importer() {
        let back = crate::import::vcard(&vcard(&lists(), 3));
        assert_eq!(back.rows[1], vec!["Anna Müller", "anna@x.de", "Team, Nord; Vorstand"]);
    }

    #[test]
    fn sheet_names_are_valid_and_unique() {
        let mut used = HashSet::new();
        assert_eq!(sheet_name("a/b", &mut used), "a b");
        assert_eq!(sheet_name("A B", &mut used), "A B (2)");
        assert_eq!(sheet_name(&"x".repeat(40), &mut used).chars().count(), 31);
    }

    #[test]
    fn writes_xlsx() {
        let dir = tempfile::tempdir().unwrap();
        let p = dir.path().join("out.xlsx");
        export(&p, "xlsx", &lists()).unwrap();
        let back = crate::import::read(&p).unwrap();
        assert_eq!(back.tables.len(), 2);
        assert_eq!(back.tables[0].rows[1], vec!["Anna Müller", "anna@x.de"]);
    }
}
