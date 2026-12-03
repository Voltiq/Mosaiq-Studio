//! Thunderbird: a "Mosaiq Studio" address book in each chosen profile, with
//! one mailing list per list.
//!
//! The address book is Thunderbird's own format, an SQLite file
//! (`mosaiq-studio.sqlite`, tables `properties`, `lists` and `list_cards`)
//! in the profile folder. It is registered through `user.js`, which
//! Thunderbird reads at every start and never rewrites, so it stays
//! registered. It is read-only in Thunderbird: the lists are edited in
//! Mosaiq Studio and written again on every sync. Thunderbird keeps its
//! address books in memory, so changes made while it runs show after its
//! next start.

use crate::model::{split_name, Member, Resolved, SourceGroup, SourceMember};
use crate::procs;
use rusqlite::{params, Connection};
use serde::Serialize;
use std::collections::{HashMap, HashSet};
use std::fs;
use std::path::{Path, PathBuf};
use std::time::Duration;

const DB_FILE: &str = "mosaiq-studio.sqlite";
const PREF_KEY: &str = "ldap_2.servers.mosaiqstudio";
const BEGIN: &str = "// BEGIN Mosaiq Studio";
const END: &str = "// END Mosaiq Studio";

#[derive(Debug, Serialize, Clone)]
#[serde(rename_all = "camelCase")]
pub struct Profile {
    /// The profile folder: also its id.
    pub path: String,
    pub name: String,
    pub default: bool,
    /// The Mosaiq Studio address book is registered in it.
    pub connected: bool,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Status {
    pub installed: bool,
    pub running: bool,
    pub profiles: Vec<Profile>,
}

#[derive(Debug, Serialize, Default)]
#[serde(rename_all = "camelCase")]
pub struct Report {
    pub lists: usize,
    pub members: usize,
    pub profiles: usize,
    /// Thunderbird was open: it shows the changes after its next start.
    pub restart: bool,
}

fn base_dir() -> Option<PathBuf> {
    if cfg!(windows) {
        std::env::var_os("APPDATA").map(|a| PathBuf::from(a).join("Thunderbird"))
    } else if cfg!(target_os = "macos") {
        std::env::var_os("HOME").map(|h| PathBuf::from(h).join("Library/Thunderbird"))
    } else {
        std::env::var_os("HOME").map(|h| PathBuf::from(h).join(".thunderbird"))
    }
}

pub fn is_running() -> bool {
    procs::running(&["thunderbird.exe", "betterbird.exe", "thunderbird", "thunderbird-bin", "betterbird"])
}

/// The profiles listed in `profiles.ini`; the one Thunderbird starts with is marked default.
pub fn profiles_in(base: &Path) -> Vec<Profile> {
    let Ok(text) = fs::read_to_string(base.join("profiles.ini")) else { return Vec::new() };
    let mut sections: Vec<(String, HashMap<String, String>)> = Vec::new();
    for line in text.lines() {
        let line = line.trim();
        if line.starts_with('[') && line.ends_with(']') {
            sections.push((line[1..line.len() - 1].to_string(), HashMap::new()));
        } else if let (Some((k, v)), Some(s)) = (line.split_once('='), sections.last_mut()) {
            s.1.insert(k.trim().to_string(), v.trim().to_string());
        }
    }
    // [Install…] Default= names the profile of the installed Thunderbird (newer versions).
    let install_default: Option<String> =
        sections.iter().find(|(n, s)| n.starts_with("Install") && s.contains_key("Default")).map(|(_, s)| s["Default"].replace('\\', "/"));
    let mut out = Vec::new();
    for (name, s) in &sections {
        if !name.starts_with("Profile") {
            continue;
        }
        let Some(rel) = s.get("Path") else { continue };
        let relative = s.get("IsRelative").is_none_or(|v| v == "1");
        let path = if relative { base.join(rel.replace('/', std::path::MAIN_SEPARATOR_STR)) } else { PathBuf::from(rel) };
        if !path.is_dir() {
            continue;
        }
        let default = match &install_default {
            Some(d) => d == &rel.replace('\\', "/"),
            None => s.get("Default").is_some_and(|v| v == "1"),
        };
        out.push(Profile {
            connected: is_connected(&path),
            path: path.display().to_string(),
            name: s.get("Name").cloned().unwrap_or_else(|| rel.clone()),
            default,
        });
    }
    out.sort_by_key(|p| !p.default);
    out
}

pub fn status() -> Status {
    let profiles = base_dir().map(|b| profiles_in(&b)).unwrap_or_default();
    Status { installed: !profiles.is_empty(), running: is_running(), profiles }
}

fn is_connected(profile: &Path) -> bool {
    fs::read_to_string(profile.join("user.js")).is_ok_and(|s| s.contains(BEGIN))
}

fn pref_block() -> String {
    format!(
        "{BEGIN}: keeps its address book in Thunderbird. Remove it in Mosaiq Studio, not here.\n\
user_pref(\"{PREF_KEY}.description\", \"Mosaiq Studio\");\n\
user_pref(\"{PREF_KEY}.dirType\", 101);\n\
user_pref(\"{PREF_KEY}.filename\", \"{DB_FILE}\");\n\
user_pref(\"{PREF_KEY}.readOnly\", true);\n\
{END}\n"
    )
}

/// `text` without our block (and the lines between its markers).
fn without_block(text: &str) -> String {
    let mut out = String::new();
    let mut inside = false;
    for line in text.lines() {
        if line.starts_with(BEGIN) {
            inside = true;
            continue;
        }
        if inside {
            if line.starts_with(END) {
                inside = false;
            }
            continue;
        }
        out.push_str(line);
        out.push('\n');
    }
    out
}

fn register(profile: &Path) -> Result<(), String> {
    let file = profile.join("user.js");
    let old = fs::read_to_string(&file).unwrap_or_default();
    let mut text = without_block(&old);
    if !text.is_empty() && !text.ends_with("\n\n") {
        text.push('\n');
    }
    text.push_str(&pref_block());
    if text != old {
        fs::write(&file, text).map_err(|e| format!("Couldn't register the address book in Thunderbird: {e}"))?;
    }
    Ok(())
}

/// Thunderbird doesn't allow these in a mailing list's name.
fn list_name(name: &str, used: &mut HashSet<String>) -> String {
    let clean: String = name.chars().map(|c| if ",;\"<>".contains(c) { ' ' } else { c }).collect();
    let clean = clean.split_whitespace().collect::<Vec<_>>().join(" ");
    let base = if clean.is_empty() { "List".to_string() } else { clean };
    let mut candidate = base.clone();
    let mut n = 2;
    while !used.insert(candidate.to_lowercase()) {
        candidate = format!("{base} ({n})");
        n += 1;
    }
    candidate
}

fn vcard(uid: &str, m: &Member) -> String {
    use crate::codec::vcard_escape as e;
    let (first, last) = split_name(&m.name);
    let fn_ = if m.name.is_empty() { &m.email } else { &m.name };
    let mut out = format!("BEGIN:VCARD\r\nVERSION:4.0\r\nFN:{}\r\nN:{};{};;;\r\nEMAIL;PREF=1:{}\r\n", e(fn_), e(&last), e(&first), m.email);
    if !m.company.is_empty() || !m.department.is_empty() {
        out += &format!("ORG:{};{}\r\n", e(&m.company), e(&m.department));
    }
    if !m.phone.is_empty() {
        out += &format!("TEL;TYPE=work;VALUE=TEXT:{}\r\n", e(&m.phone));
    }
    if !m.notes.is_empty() {
        out += &format!("NOTE:{}\r\n", e(&m.notes));
    }
    out + &format!("UID:{uid}\r\nEND:VCARD\r\n")
}

/// Writes the whole address book again: every list and the people in them.
pub fn write_book(file: &Path, lists: &[Resolved]) -> Result<(usize, usize), String> {
    let err = |e: rusqlite::Error| format!("Couldn't write Thunderbird's address book: {e}");
    let mut conn = Connection::open(file).map_err(err)?;
    conn.busy_timeout(Duration::from_secs(8)).map_err(err)?;
    let version: i64 = conn.query_row("PRAGMA user_version", [], |r| r.get(0)).map_err(err)?;
    if version == 0 {
        conn.execute_batch(
            "PRAGMA journal_mode=WAL;
             CREATE TABLE IF NOT EXISTS properties (card TEXT, name TEXT, value TEXT);
             CREATE TABLE IF NOT EXISTS lists (uid TEXT PRIMARY KEY, name TEXT, nickName TEXT, description TEXT);
             CREATE TABLE IF NOT EXISTS list_cards (list TEXT, card TEXT, PRIMARY KEY(list, card));
             CREATE INDEX IF NOT EXISTS properties_card ON properties(card);
             CREATE INDEX IF NOT EXISTS properties_name ON properties(name);
             PRAGMA user_version = 3;",
        )
        .map_err(err)?;
    }
    let modified = crate::store::now_secs().to_string();
    let tx = conn.transaction().map_err(err)?;
    tx.execute_batch("DELETE FROM properties; DELETE FROM lists; DELETE FROM list_cards;").map_err(err)?;
    let mut cards: HashSet<String> = HashSet::new();
    let mut by_email: HashMap<String, String> = HashMap::new();
    let mut used = HashSet::new();
    let mut members = 0;
    {
        let mut prop = tx.prepare("INSERT INTO properties (card, name, value) VALUES (?1, ?2, ?3)").map_err(err)?;
        let mut list = tx.prepare("INSERT INTO lists (uid, name, nickName, description) VALUES (?1, ?2, '', ?3)").map_err(err)?;
        let mut link = tx.prepare("INSERT OR IGNORE INTO list_cards (list, card) VALUES (?1, ?2)").map_err(err)?;
        for l in lists {
            list.execute(params![l.id, list_name(&l.name, &mut used), l.description]).map_err(err)?;
            for m in &l.members {
                // One card per address, even if the library somehow has two contacts with it.
                let card = by_email.entry(m.email.to_lowercase()).or_insert_with(|| m.id.clone()).clone();
                if cards.insert(card.clone()) {
                    let (first, last) = split_name(&m.name);
                    for (k, v) in [
                        ("_vCard", vcard(&card, m)),
                        ("DisplayName", if m.name.is_empty() { m.email.clone() } else { m.name.clone() }),
                        ("FirstName", first),
                        ("LastName", last),
                        ("PrimaryEmail", m.email.clone()),
                        ("LowercasePrimaryEmail", m.email.to_lowercase()),
                        ("LastModifiedDate", modified.clone()),
                        ("Company", m.company.clone()),
                        ("Department", m.department.clone()),
                        ("WorkPhone", m.phone.clone()),
                        ("Notes", m.notes.clone()),
                    ] {
                        if !v.is_empty() {
                            prop.execute(params![card, k, v]).map_err(err)?;
                        }
                    }
                }
                if link.execute(params![l.id, card]).map_err(err)? > 0 {
                    members += 1;
                }
            }
        }
    }
    tx.commit().map_err(err)?;
    Ok((lists.len(), members))
}

pub fn sync(profiles: &[String], lists: &[Resolved]) -> Result<Report, String> {
    let mut report = Report { restart: is_running(), ..Default::default() };
    for p in profiles {
        let dir = PathBuf::from(p);
        if !dir.is_dir() {
            return Err(format!("The Thunderbird profile folder is gone: {p}"));
        }
        register(&dir)?;
        let (l, m) = write_book(&dir.join(DB_FILE), lists)?;
        report.lists = l;
        report.members = m;
        report.profiles += 1;
    }
    Ok(report)
}

/// Takes the address book out of a profile again. Thunderbird must be closed, or it writes the registration back.
pub fn disconnect(profile: &str) -> Result<(), String> {
    if is_running() {
        return Err("Close Thunderbird first, then try again.".into());
    }
    let dir = PathBuf::from(profile);
    let user = dir.join("user.js");
    if let Ok(text) = fs::read_to_string(&user) {
        let rest = without_block(&text);
        if rest.trim().is_empty() {
            let _ = fs::remove_file(&user);
        } else {
            fs::write(&user, rest.trim_end().to_string() + "\n").map_err(|e| format!("Couldn't change user.js: {e}"))?;
        }
    }
    let prefs = dir.join("prefs.js");
    if let Ok(text) = fs::read_to_string(&prefs) {
        let key = format!("\"{PREF_KEY}.");
        let kept: String = text.lines().filter(|l| !l.contains(&key)).map(|l| format!("{l}\n")).collect();
        if kept.trim_end() != text.trim_end() {
            fs::write(&prefs, kept).map_err(|e| format!("Couldn't change prefs.js: {e}"))?;
        }
    }
    for suffix in ["", "-wal", "-shm"] {
        let _ = fs::remove_file(dir.join(format!("{DB_FILE}{suffix}")));
    }
    Ok(())
}

// ----- Reading mailing lists, to import them -----

/// The address books of a profile: (name, file). Thunderbird lists them in prefs.js as
/// `ldap_2.servers.<key>.filename` / `.description`; the personal and collected address books
/// can be there without entries. Mosaiq Studio's own book is left out.
pub fn address_books(profile: &Path) -> Vec<(String, PathBuf)> {
    let prefs = fs::read_to_string(profile.join("prefs.js")).unwrap_or_default();
    let mut names: HashMap<String, String> = HashMap::new();
    let mut files: Vec<(String, String)> = Vec::new();
    for line in prefs.lines() {
        let Some(rest) = line.trim().strip_prefix("user_pref(\"ldap_2.servers.") else { continue };
        let Some((key, value)) = rest.split_once("\",") else { continue };
        let value = value.trim().trim_end_matches(");").trim().trim_matches('"').replace("\\\"", "\"");
        if let Some(server) = key.strip_suffix(".filename") {
            files.push((server.to_string(), value));
        } else if let Some(server) = key.strip_suffix(".description") {
            names.insert(server.to_string(), value);
        }
    }
    for (server, file) in [("pab", "abook.sqlite"), ("history", "history.sqlite")] {
        if !files.iter().any(|(_, f)| f == file) {
            files.push((server.to_string(), file.to_string()));
        }
    }
    files
        .into_iter()
        .filter(|(_, f)| f.ends_with(".sqlite") && f != DB_FILE)
        .map(|(server, f)| {
            let name = match names.get(&server) {
                Some(n) if !n.is_empty() && !n.starts_with("chrome://") => n.clone(),
                _ if server == "pab" => "Personal Address Book".to_string(),
                _ if server == "history" => "Collected Addresses".to_string(),
                _ => f.trim_end_matches(".sqlite").to_string(),
            };
            (name, profile.join(f))
        })
        .filter(|(_, p)| p.is_file())
        .collect()
}

/// A card's address and name, from its own fields or else from its vCard.
fn card_identity(props: &HashMap<String, String>) -> (String, String) {
    let vcard = props.get("_vCard").map(|s| s.as_str()).unwrap_or("");
    let from_vcard = |key: &str| {
        vcard.lines().find_map(|l| {
            let (head, value) = l.split_once(':')?;
            let name = head.split(';').next()?.rsplit('.').next()?;
            name.eq_ignore_ascii_case(key).then(|| crate::codec::vcard_unescape(value.trim()))
        })
    };
    let email = props.get("PrimaryEmail").filter(|e| !e.is_empty()).cloned().or_else(|| from_vcard("EMAIL")).unwrap_or_default();
    let name = props
        .get("DisplayName")
        .filter(|n| !n.is_empty())
        .cloned()
        .or_else(|| from_vcard("FN"))
        .or_else(|| {
            let full = format!("{} {}", props.get("FirstName").map(|s| s.as_str()).unwrap_or(""), props.get("LastName").map(|s| s.as_str()).unwrap_or(""));
            let full = full.trim().to_string();
            (!full.is_empty()).then_some(full)
        })
        .unwrap_or_default();
    (email, name)
}

/// The mailing lists in one address book file. Read from a copy, so a running Thunderbird is never disturbed.
pub fn lists_in_book(file: &Path, source: &str, id_prefix: &str) -> Result<Vec<SourceGroup>, String> {
    let err = |e: rusqlite::Error| format!("Couldn't read the address book {}: {e}", file.display());
    let tmp = std::env::temp_dir().join(format!("mosaiq-studio-read-{}-{}", std::process::id(), crate::store::now_secs()));
    fs::create_dir_all(&tmp).map_err(|e| e.to_string())?;
    let copy = tmp.join("book.sqlite");
    let result = (|| {
        fs::copy(file, &copy).map_err(|e| format!("Couldn't read the address book {}: {e}", file.display()))?;
        let wal = PathBuf::from(format!("{}-wal", file.display()));
        if wal.is_file() {
            let _ = fs::copy(&wal, tmp.join("book.sqlite-wal"));
        }
        let conn = Connection::open(&copy).map_err(err)?;
        let has_lists: i64 = conn.query_row("SELECT COUNT(*) FROM sqlite_master WHERE type='table' AND name='lists'", [], |r| r.get(0)).map_err(err)?;
        if has_lists == 0 {
            return Ok(Vec::new());
        }
        let lists: Vec<(String, String)> = conn
            .prepare("SELECT uid, name FROM lists ORDER BY name")
            .map_err(err)?
            .query_map([], |r| Ok((r.get::<_, String>(0)?, r.get::<_, Option<String>>(1)?.unwrap_or_default())))
            .map_err(err)?
            .filter_map(|r| r.ok())
            .collect();
        let mut members_of = conn.prepare("SELECT card FROM list_cards WHERE list = ?1").map_err(err)?;
        let mut props_of = conn.prepare("SELECT name, value FROM properties WHERE card = ?1").map_err(err)?;
        let mut out = Vec::new();
        for (uid, name) in lists {
            let cards: Vec<String> = members_of.query_map(params![uid], |r| r.get(0)).map_err(err)?.filter_map(|r| r.ok()).collect();
            let mut members = Vec::new();
            for card in cards {
                let props: HashMap<String, String> = props_of
                    .query_map(params![card], |r| Ok((r.get::<_, String>(0)?, r.get::<_, Option<String>>(1)?.unwrap_or_default())))
                    .map_err(err)?
                    .filter_map(|r| r.ok())
                    .collect();
                let (email, name) = card_identity(&props);
                if !email.is_empty() {
                    members.push(SourceMember { name, email });
                }
            }
            out.push(SourceGroup { id: format!("{id_prefix}/{uid}"), name, source: source.to_string(), members });
        }
        Ok(out)
    })();
    let _ = fs::remove_dir_all(&tmp);
    result
}

/// Every mailing list in every address book of every profile.
pub fn groups() -> Result<Vec<SourceGroup>, String> {
    let Some(base) = base_dir() else { return Ok(Vec::new()) };
    let profiles = profiles_in(&base);
    let several = profiles.len() > 1;
    let mut out = Vec::new();
    for p in profiles {
        let dir = PathBuf::from(&p.path);
        for (book, file) in address_books(&dir) {
            let source = if several { format!("{} › {book}", p.name) } else { book.clone() };
            out.extend(lists_in_book(&file, &source, &format!("{}/{}", p.path, book))?);
        }
    }
    Ok(out)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn reads_mailing_lists_from_a_copy() {
        let dir = tempfile::tempdir().unwrap();
        fs::write(
            dir.path().join("prefs.js"),
            "user_pref(\"ldap_2.servers.pab.description\", \"chrome://messenger/locale/addressbook/addressBook.properties\");\n\
             user_pref(\"ldap_2.servers.work.description\", \"Arbeit\");\n\
             user_pref(\"ldap_2.servers.work.filename\", \"abook-1.sqlite\");\n\
             user_pref(\"ldap_2.servers.mosaiqstudio.filename\", \"mosaiq-studio.sqlite\");\n",
        )
        .unwrap();
        // A book the way Thunderbird writes it: one card with only a vCard, one with fields.
        let anna = crate::model::Member { id: "c1".into(), email: "anna@x.de".into(), name: "Anna Müller".into(), ..Default::default() };
        let ben = crate::model::Member { id: "c2".into(), email: "ben@x.de".into(), name: "Ben".into(), ..Default::default() };
        let lists = vec![Resolved { id: "l1".into(), name: "Vorstand".into(), description: "".into(), color: String::new(), members: vec![anna, ben], ..Default::default() }];
        write_book(&dir.path().join("abook-1.sqlite"), &lists).unwrap();
        {
            let conn = Connection::open(dir.path().join("abook-1.sqlite")).unwrap();
            conn.execute("DELETE FROM properties WHERE card = 'c1' AND name != '_vCard'", []).unwrap();
        }
        write_book(&dir.path().join("abook.sqlite"), &[]).unwrap();
        write_book(&dir.path().join(DB_FILE), &lists).unwrap();

        let books = address_books(dir.path());
        let names: Vec<&str> = books.iter().map(|(n, _)| n.as_str()).collect();
        assert_eq!(names, vec!["Arbeit", "Personal Address Book"]);

        let groups = lists_in_book(&books[0].1, "Arbeit", "p/Arbeit").unwrap();
        assert_eq!(groups.len(), 1);
        assert_eq!(groups[0].name, "Vorstand");
        assert_eq!(groups[0].source, "Arbeit");
        let mut members: Vec<(String, String)> = groups[0].members.iter().map(|m| (m.name.clone(), m.email.clone())).collect();
        members.sort();
        assert_eq!(members, vec![("Anna Müller".into(), "anna@x.de".into()), ("Ben".into(), "ben@x.de".into())]);
        assert!(lists_in_book(&books[1].1, "Personal", "p").unwrap().is_empty());
    }
    use crate::model::Member;

    #[test]
    fn reads_profiles_ini() {
        let base = tempfile::tempdir().unwrap();
        fs::create_dir_all(base.path().join("Profiles/abc.default")).unwrap();
        fs::create_dir_all(base.path().join("Profiles/xyz.default-release")).unwrap();
        fs::write(
            base.path().join("profiles.ini"),
            "[Install308046B0AF4A39CB]\nDefault=Profiles/xyz.default-release\nLocked=1\n\n[Profile1]\nName=default\nIsRelative=1\nPath=Profiles/abc.default\nDefault=1\n\n[Profile0]\nName=default-release\nIsRelative=1\nPath=Profiles/xyz.default-release\n\n[Profile2]\nName=gone\nIsRelative=1\nPath=Profiles/missing\n",
        )
        .unwrap();
        let p = profiles_in(base.path());
        assert_eq!(p.len(), 2);
        assert_eq!(p[0].name, "default-release");
        assert!(p[0].default && !p[1].default);
    }

    #[test]
    fn registers_writes_and_removes() {
        let dir = tempfile::tempdir().unwrap();
        fs::write(dir.path().join("user.js"), "user_pref(\"mine\", 1);\n").unwrap();
        fs::write(dir.path().join("prefs.js"), "user_pref(\"a\", 1);\nuser_pref(\"ldap_2.servers.mosaiqstudio.uid\", \"x\");\n").unwrap();
        let anna = Member { id: "c1".into(), email: "anna@x.de".into(), name: "Anna Müller".into(), ..Default::default() };
        let ben = Member { id: "c2".into(), email: "ben@x.de".into(), name: "".into(), ..Default::default() };
        let lists = vec![
            Resolved { id: "l1".into(), name: "Team; Nord".into(), description: "d".into(), color: String::new(), members: vec![anna.clone(), ben], ..Default::default() },
            Resolved { id: "l2".into(), name: "Team, Nord".into(), description: "".into(), color: String::new(), members: vec![anna], ..Default::default() },
        ];
        register(dir.path()).unwrap();
        register(dir.path()).unwrap();
        let user = fs::read_to_string(dir.path().join("user.js")).unwrap();
        assert_eq!(user.matches(BEGIN).count(), 1);
        assert!(user.starts_with("user_pref(\"mine\", 1);"));
        assert!(is_connected(dir.path()));

        let db = dir.path().join(DB_FILE);
        assert_eq!(write_book(&db, &lists).unwrap(), (2, 3));
        // A second write replaces, not adds.
        assert_eq!(write_book(&db, &lists).unwrap(), (2, 3));
        let conn = Connection::open(&db).unwrap();
        let names: Vec<String> = conn.prepare("SELECT name FROM lists ORDER BY name").unwrap().query_map([], |r| r.get(0)).unwrap().map(|r| r.unwrap()).collect();
        assert_eq!(names, vec!["Team Nord", "Team Nord (2)"]);
        let cards: i64 = conn.query_row("SELECT COUNT(DISTINCT card) FROM properties", [], |r| r.get(0)).unwrap();
        assert_eq!(cards, 2);
        let email: String = conn.query_row("SELECT value FROM properties WHERE card='c1' AND name='PrimaryEmail'", [], |r| r.get(0)).unwrap();
        assert_eq!(email, "anna@x.de");
        let v: i64 = conn.query_row("PRAGMA user_version", [], |r| r.get(0)).unwrap();
        assert_eq!(v, 3);
        drop(conn);

        if !is_running() {
            disconnect(&dir.path().display().to_string()).unwrap();
            assert_eq!(fs::read_to_string(dir.path().join("user.js")).unwrap(), "user_pref(\"mine\", 1);\n");
            assert_eq!(fs::read_to_string(dir.path().join("prefs.js")).unwrap(), "user_pref(\"a\", 1);\n");
            assert!(!db.exists());
        }
    }
}
