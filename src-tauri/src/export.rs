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

/// Which of the extra fields anyone in these lists has: only those get a column.
fn extras(lists: &[Resolved]) -> [bool; 4] {
    let mut has = [false; 4];
    for m in lists.iter().flat_map(|l| &l.members) {
        has[0] |= !m.company.is_empty();
        has[1] |= !m.department.is_empty();
        has[2] |= !m.phone.is_empty();
        has[3] |= !m.notes.is_empty();
    }
    has
}

const EXTRA_HEADS: [&str; 4] = ["Company", "Department", "Phone", "Notes"];

fn extra_values(m: &Member) -> [&str; 4] {
    [&m.company, &m.department, &m.phone, &m.notes]
}

fn pick(all: [&str; 4], has: [bool; 4]) -> Vec<&str> {
    all.into_iter().zip(has).filter(|(_, h)| *h).map(|(v, _)| v).collect()
}

pub fn csv_lists(lists: &[Resolved]) -> String {
    let has = extras(lists);

    let mut head = vec!["List", "Name", "Email"];
    head.extend(pick(EXTRA_HEADS, has));
    let mut out = csv_line(&head);
    for l in lists {
        for m in &l.members {
            let mut row = vec![l.name.as_str(), m.name.as_str(), m.email.as_str()];
            row.extend(pick(extra_values(m), has));
            out += &csv_line(&row);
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
    let mut out = csv_line(&[
        "First Name",
        "Last Name",
        "Labels",
        "E-mail 1 - Label",
        "E-mail 1 - Value",
        "Phone 1 - Label",
        "Phone 1 - Value",
        "Organization Name",
        "Organization Department",
        "Notes",
    ]);
    for (m, names) in people(lists) {
        let (first, last) = split_name(&m.name);
        let labels = std::iter::once("* myContacts".to_string()).chain(names).collect::<Vec<_>>().join(" ::: ");
        let phone_label = if m.phone.is_empty() { "" } else { "Work" };
        out += &csv_line(&[&first, &last, &labels, "* Other", &m.email, phone_label, &m.phone, &m.company, &m.department, &m.notes]);
    }
    out
}

pub fn outlook_csv(lists: &[Resolved]) -> String {
    let mut out = csv_line(&["First Name", "Last Name", "E-mail Address", "E-mail Display Name", "Categories", "Company", "Department", "Business Phone", "Notes"]);
    for (m, names) in people(lists) {
        let (first, last) = split_name(&m.name);
        let display = if m.name.is_empty() { m.email.clone() } else { format!("{} ({})", m.name, m.email) };
        out += &csv_line(&[&first, &last, &m.email, &display, &names.join(";"), &m.company, &m.department, &m.phone, &m.notes]);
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
    if !m.company.is_empty() || !m.department.is_empty() {
        card_line(&mut out, &format!("ORG:{};{}", vcard_escape(&m.company), vcard_escape(&m.department)));
    }
    if !m.phone.is_empty() {
        card_line(&mut out, &if version == 3 { format!("TEL;TYPE=WORK,VOICE:{}", vcard_escape(&m.phone)) } else { format!("TEL;TYPE=work:{}", vcard_escape(&m.phone)) });
    }
    if !m.notes.is_empty() {
        card_line(&mut out, &format!("NOTE:{}", vcard_escape(&m.notes)));
    }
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
        for (key, value) in [("o", &m.company), ("ou", &m.department), ("telephoneNumber", &m.phone), ("description", &m.notes)] {
            if !value.is_empty() {
                ldif_line(&mut out, key, value);
            }
        }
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
        let has = extras(std::slice::from_ref(l));
        let mut heads = vec!["Name", "Email"];
        heads.extend(EXTRA_HEADS.iter().zip(has).filter(|(_, h)| *h).map(|(v, _)| *v));
        let mut widths: Vec<usize> = heads.iter().map(|h| h.chars().count().max(12)).collect();
        for (c, h) in heads.iter().enumerate() {
            sheet.write_string_with_format(0, c as u16, *h, &bold).map_err(err)?;
        }
        for (i, m) in l.members.iter().enumerate() {
            let row = i as u32 + 1;
            let mut cells = vec![m.name.as_str(), m.email.as_str()];
            cells.extend(extra_values(m).into_iter().zip(has).filter(|(_, h)| *h).map(|(v, _)| v));
            for (c, v) in cells.iter().enumerate() {
                sheet.write_string(row, c as u16, *v).map_err(err)?;
                widths[c] = widths[c].max(v.chars().count());
            }
        }
        for (c, w) in widths.iter().enumerate() {
            sheet.set_column_width(c as u16, (w.min(&70) + 2) as f64).map_err(err)?;
        }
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
        let anna = Member { id: "0f8fad5b-d9cb-469f-a165-70867728950e".into(), email: "anna@x.de".into(), name: "Anna Müller".into(), ..Default::default() };
        let ben = Member { id: "b".into(), email: "ben@x.de".into(), name: "".into(), ..Default::default() };
        vec![
            Resolved { id: "l1".into(), name: "Team, Nord".into(), description: "Alle".into(), color: String::new(), members: vec![anna.clone(), ben], ..Default::default() },
            Resolved { id: "l2".into(), name: "Vorstand".into(), description: "".into(), color: String::new(), members: vec![anna], ..Default::default() },
        ]
    }

    #[test]
    fn extra_fields_go_everywhere_they_fit() {
        let mut l = lists();
        l[0].members[0].company = "Nordwind".into();
        l[0].members[0].department = "Sales".into();
        l[0].members[0].phone = "+49 40 123".into();
        l[0].members[0].notes = "Prefers Bcc".into();
        let csv = csv_lists(&l);
        assert!(csv.starts_with("List,Name,Email,Company,Department,Phone,Notes\r\n\"Team, Nord\",Anna Müller,anna@x.de,Nordwind,Sales,+49 40 123,Prefers Bcc\r\n"), "{csv}");
        assert!(csv.contains("\"Team, Nord\",,ben@x.de,,,,\r\n"));
        let v = vcard(&l, 3);
        assert!(v.contains("ORG:Nordwind;Sales\r\nTEL;TYPE=WORK,VOICE:+49 40 123\r\nNOTE:Prefers Bcc"), "{v}");
        assert!(google_csv(&l).contains(",Work,+49 40 123,Nordwind,Sales,Prefers Bcc"));
        assert!(outlook_csv(&l).contains(",Nordwind,Sales,+49 40 123,Prefers Bcc"));
        assert!(ldif(&l).contains("o: Nordwind\nou: Sales\ntelephoneNumber: +49 40 123\ndescription: Prefers Bcc\n"));
        let back = crate::import::vcard(&v);
        assert_eq!(back.rows[0], vec!["Name", "Email", "List", "Company", "Department", "Phone", "Notes"]);
        assert_eq!(back.rows[1], vec!["Anna Müller", "anna@x.de", "Team, Nord; Vorstand", "Nordwind", "Sales", "+49 40 123", "Prefers Bcc"]);
        assert_eq!(back.rows[2][3], "");
        let back = crate::import::ldif(&ldif(&l));
        assert_eq!(back.rows[1][3..], ["Nordwind", "Sales", "+49 40 123", "Prefers Bcc"]);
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
