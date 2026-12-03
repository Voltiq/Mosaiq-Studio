//! Outlook (classic, Windows): contact groups in a "Mosaiq Studio" contacts
//! folder, written through Outlook's object model by `outlook.ps1`.
//!
//! The new Outlook for Windows has no object model other apps can use, so
//! only the classic Outlook (part of Microsoft 365 / Office) is synced.

use crate::model::{fnv, Resolved, SourceGroup};
use serde::{Deserialize, Serialize};

pub const FOLDER: &str = "Mosaiq Studio";

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Status {
    /// The classic Outlook is installed (its object model is registered).
    pub installed: bool,
    pub running: bool,
    /// Like "16": Office 2016 and later, Microsoft 365.
    pub version: Option<String>,
    /// The new Outlook is running; it can't be synced.
    pub new_outlook: bool,
}

#[derive(Debug, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase", default)]
pub struct Report {
    pub ok: bool,
    pub error: Option<String>,
    pub created: usize,
    pub updated: usize,
    pub removed: usize,
    pub unchanged: usize,
    pub parts: usize,
    /// Contacts created, changed or removed in the folder.
    pub contacts: usize,
    pub skipped: Vec<String>,
    /// From "read": the contact groups found in Outlook.
    pub groups: Vec<SourceGroup>,
    /// From "stores": the accounts and data files with a contacts folder.
    pub stores: Vec<Store>,
    /// Groups and contacts moved to where the layout now puts them.
    pub moved: usize,
    /// New lists held back until they stop changing (see SETTLE_MS); another sync makes them.
    pub waiting: usize,
}

impl Report {
    fn add(&mut self, other: Report) {
        self.created += other.created;
        self.updated += other.updated;
        self.removed += other.removed;
        self.unchanged += other.unchanged;
        self.parts += other.parts;
        self.contacts += other.contacts;
        self.moved += other.moved;
        self.waiting = self.waiting.max(other.waiting);
        for s in other.skipped {
            if !self.skipped.contains(&s) {
                self.skipped.push(s);
            }
        }
    }
}

/// An Outlook account or data file the lists can go into.
#[derive(Debug, Serialize, Deserialize, Default, Clone)]
#[serde(rename_all = "camelCase", default)]
pub struct Store {
    pub id: String,
    pub name: String,
    pub is_default: bool,
    pub exchange: bool,
    /// The mailbox of an account set up in Outlook (not a shared mailbox or an extra data file).
    pub account: bool,
}

/// `store_id` meaning every account set up in Outlook.
pub const ALL: &str = "*";

/// A new list waits this long after its last change before it goes to Outlook, so it arrives
/// whole: the new Outlook keeps showing the first version of a group it saw for a while.
pub const SETTLE_MS: f64 = 15_000.0;

/// How the lists are written into Outlook (Mail apps › Outlook in the app).
#[derive(Debug, Deserialize, Default, Clone)]
#[serde(rename_all = "camelCase", default)]
pub struct Options {
    /// The account / data file; empty for the default one, "*" for every account.
    pub store_id: String,
    /// "own": everything in the Mosaiq Studio folder; "groups-main": groups in Contacts, people in the
    /// Mosaiq Studio folder; "main": everything in Contacts.
    pub layout: String,
    /// A category per list, in its colour, on its group and on its people.
    pub categories: bool,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct Job<'a> {
    mode: &'a str,
    folder_name: &'a str,
    store_id: &'a str,
    layout: &'a str,
    categories: bool,
    contacts: Vec<Person>,
    groups: Vec<Group>,
}

/// One contact in the folder per address; group members point at these.
#[derive(Serialize, Debug, PartialEq)]
struct Person {
    key: String,
    name: String,
    email: String,
    /// The names of the lists they're in (their categories, when those are on).
    categories: Vec<String>,
    company: String,
    department: String,
    phone: String,
    /// With Windows line breaks, as Outlook keeps them, so an unchanged note isn't written again.
    notes: String,
}

#[derive(Serialize)]
struct Group {
    key: String,
    name: String,
    body: String,
    hash: String,
    /// The list's category: its name, in `color`.
    category: String,
    color: u8,
    members: Vec<GroupMember>,
    /// Changed in the last few seconds: not made yet if it isn't in Outlook (an existing one is updated).
    wait: bool,
}

/// Outlook's category colour (OlCategoryColor) closest to a list's colour tag.
pub fn category_color(tag: &str) -> u8 {
    match tag {
        "red" => 1,
        "orange" => 2,
        "yellow" => 4,
        "green" => 5,
        "teal" => 6,
        "blue" => 8,
        "violet" => 9,
        "pink" => 10,
        "gray" => 13,
        _ => 9,
    }
}

#[derive(Serialize)]
struct GroupMember {
    name: String,
    email: String,
}

/// What Outlook gets for each list: members once each, and a hash that changes when anything Outlook shows changes.
fn groups(lists: &[Resolved], categories: bool) -> Vec<Group> {
    let now = std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).map(|d| d.as_millis() as f64).unwrap_or(0.0);
    lists
        .iter()
        .map(|l| {
            let mut seen = std::collections::HashSet::new();
            let members: Vec<GroupMember> = l
                .members
                .iter()
                .filter(|m| seen.insert(m.email.to_lowercase()))
                .map(|m| GroupMember { name: m.name.clone(), email: m.email.clone() })
                .collect();
            // v2: members point at contacts in the folder (v1 groups had typed-in addresses, which the new Outlook shows as empty).
            let color = category_color(&l.color);
            let color_text = color.to_string();
            let mut parts: Vec<&str> = vec!["v2", &l.name, &l.description];
            if categories {
                parts.push("categories");
                parts.push(&color_text);
            }
            for m in &members {
                parts.push(&m.name);
                parts.push(&m.email);
            }
            let hash = fnv(&parts);
            let name = if l.name.is_empty() { "List".to_string() } else { l.name.clone() };
            let wait = l.modified > 0.0 && now - l.modified < SETTLE_MS;
            Group { key: l.id.clone(), category: name.clone(), name, body: l.description.clone(), hash, color, members, wait }
        })
        .collect()
}

/// Everyone in any list, once per address (the first contact with it wins), in list order.
fn people(lists: &[Resolved]) -> Vec<Person> {
    let mut order: Vec<Person> = Vec::new();
    let mut at: std::collections::HashMap<String, usize> = std::collections::HashMap::new();
    for l in lists {
        let name = if l.name.is_empty() { "List".to_string() } else { l.name.clone() };
        for m in &l.members {
            let key = m.email.to_lowercase();
            let i = *at.entry(key).or_insert_with(|| {
                order.push(Person {
                    key: m.id.clone(),
                    name: m.name.clone(),
                    email: m.email.clone(),
                    categories: Vec::new(),
                    company: m.company.clone(),
                    department: m.department.clone(),
                    phone: m.phone.clone(),
                    notes: m.notes.replace("\r\n", "\n").replace('\n', "\r\n"),
                });
                order.len() - 1
            });
            if !order[i].categories.contains(&name) {
                order[i].categories.push(name.clone());
            }
        }
    }
    order
}

#[cfg(windows)]
pub fn status() -> Status {
    use winreg::enums::HKEY_CLASSES_ROOT;
    use winreg::RegKey;
    let root = RegKey::predef(HKEY_CLASSES_ROOT);
    let installed = root.open_subkey("Outlook.Application\\CLSID").is_ok();
    let version = root
        .open_subkey("Outlook.Application\\CurVer")
        .and_then(|k| k.get_value::<String, _>(""))
        .ok()
        .and_then(|v| v.rsplit('.').next().map(|s| s.to_string()));
    Status {
        installed,
        running: crate::procs::running(&["outlook.exe"]),
        version,
        new_outlook: crate::procs::running(&["olk.exe"]),
    }
}

#[cfg(not(windows))]
pub fn status() -> Status {
    Status { installed: false, running: false, version: None, new_outlook: false }
}

#[cfg(windows)]
fn run(mode: &str, lists: &[Resolved], options: &Options) -> Result<Report, String> {
    use std::os::windows::process::CommandExt;
    const CREATE_NO_WINDOW: u32 = 0x0800_0000;
    static NEXT: std::sync::atomic::AtomicU32 = std::sync::atomic::AtomicU32::new(0);

    let layout = match options.layout.as_str() {
        "groups-main" | "main" => options.layout.as_str(),
        _ => "groups-main",
    };
    let job = Job {
        mode,
        folder_name: FOLDER,
        store_id: &options.store_id,
        layout,
        categories: options.categories,
        contacts: people(lists),
        groups: groups(lists, options.categories),
    };
    let n = NEXT.fetch_add(1, std::sync::atomic::Ordering::Relaxed);
    let dir = std::env::temp_dir().join(format!("mosaiq-studio-{}-{n}", std::process::id()));
    std::fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    let script = dir.join("outlook.ps1");
    let input = dir.join("job.json");
    let output = dir.join("result.json");
    // Windows PowerShell reads a script without a BOM in the ANSI code page; the BOM keeps any non-ASCII text intact.
    let source = format!("\u{feff}{}", include_str!("outlook.ps1"));
    let written = std::fs::write(&script, source.as_bytes())
        .and_then(|_| std::fs::write(&input, serde_json::to_vec(&job).unwrap_or_default()));
    if let Err(e) = written {
        let _ = std::fs::remove_dir_all(&dir);
        return Err(e.to_string());
    }
    let ran = std::process::Command::new("powershell.exe")
        // -Sta: COM's message filter, which retries calls Outlook turns away while busy, needs a single-threaded apartment.
        .args(["-NoProfile", "-NonInteractive", "-Sta", "-ExecutionPolicy", "Bypass", "-File"])
        .arg(&script)
        .arg("-InputPath")
        .arg(&input)
        .arg("-OutputPath")
        .arg(&output)
        .creation_flags(CREATE_NO_WINDOW)
        .output();
    let result = match ran {
        Err(e) => Err(format!("Windows PowerShell couldn't be started: {e}")),
        Ok(out) => match std::fs::read_to_string(&output) {
            Ok(text) => serde_json::from_str::<Report>(text.trim_start_matches('\u{feff}')).map_err(|e| e.to_string()),
            Err(_) => {
                let err = String::from_utf8_lossy(&out.stderr).trim().to_string();
                Err(if err.is_empty() { "Outlook didn't answer.".into() } else { err })
            }
        },
    };
    let _ = std::fs::remove_dir_all(&dir);
    let report = result?;
    match (&report.ok, &report.error) {
        (false, Some(e)) => Err(e.clone()),
        _ => Ok(report),
    }
}

#[cfg(not(windows))]
fn run(_mode: &str, _lists: &[Resolved], _options: &Options) -> Result<Report, String> {
    Err("Outlook can only be synced on Windows.".into())
}

pub fn sync(lists: &[Resolved], options: &Options) -> Result<Report, String> {
    if !status().installed {
        return Err("Outlook (classic) isn't installed on this PC.".into());
    }
    each_store("sync", lists, options)
}

pub fn remove(options: &Options) -> Result<Report, String> {
    each_store("remove", &[], options)
}

/// Runs for the chosen account, or for every account's mailbox one after the other when "all" is chosen.
/// A failing account doesn't stop the others; its error is reported with its name.
fn each_store(mode: &str, lists: &[Resolved], options: &Options) -> Result<Report, String> {
    if options.store_id != ALL {
        return run(mode, lists, options);
    }
    let accounts: Vec<Store> = run("stores", &[], &Options::default())?.stores.into_iter().filter(|s| s.account).collect();
    let mut total = Report { ok: true, ..Default::default() };
    let mut errors = Vec::new();
    for st in &accounts {
        let one = Options { store_id: st.id.clone(), ..options.clone() };
        match run(mode, lists, &one) {
            Ok(r) => total.add(r),
            Err(e) => errors.push(format!("{}: {e}", st.name)),
        }
    }
    if errors.is_empty() {
        Ok(total)
    } else {
        Err(errors.join("\n"))
    }
}

/// The accounts and data files the lists can go into.
pub fn stores() -> Result<Vec<Store>, String> {
    if !status().installed {
        return Err("Outlook (classic) isn't installed on this PC.".into());
    }
    run("stores", &[], &Options::default()).map(|r| r.stores)
}

/// Every contact group in Outlook (all accounts and contact folders) other than Mosaiq Studio's own, to import.
pub fn read_groups() -> Result<Vec<SourceGroup>, String> {
    if !status().installed {
        return Err("Outlook (classic) isn't installed on this PC.".into());
    }
    run("read", &[], &Options::default()).map(|r| r.groups)
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::model::Member;

    /// PowerShell takes curly quotes for string delimiters, so the script stays plain ASCII.
    #[test]
    fn script_is_plain_ascii() {
        let script = include_str!("outlook.ps1");
        let bad: Vec<(usize, char)> = script.lines().enumerate().flat_map(|(i, l)| l.chars().filter(|c| !c.is_ascii()).map(move |c| (i + 1, c))).collect();
        assert!(bad.is_empty(), "non-ASCII characters in outlook.ps1 (line, char): {bad:?}");
    }

    #[test]
    fn groups_dedupe_and_hash_contents() {
        let m = |e: &str| Member { id: e.into(), email: e.into(), name: "".into(), ..Default::default() };
        let a = Resolved { id: "l".into(), name: "A".into(), description: "".into(), color: String::new(), members: vec![m("x@y.de"), m("X@y.de"), m("z@y.de")], ..Default::default() };
        let g = groups(std::slice::from_ref(&a), false);
        assert_eq!(g[0].members.len(), 2);
        let mut b = a.clone();
        b.name = "B".into();
        assert_ne!(groups(&[b], false)[0].hash, g[0].hash);
        assert_eq!(groups(&[a], false)[0].hash, g[0].hash);
    }

    #[test]
    fn new_lists_wait_until_they_stop_changing() {
        let now = std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).unwrap().as_millis() as f64;
        let m = |e: &str| Member { id: e.into(), email: e.into(), name: "".into(), ..Default::default() };
        let fresh = Resolved { id: "a".into(), name: "A".into(), members: vec![m("x@y.de")], modified: now - 2_000.0, ..Default::default() };
        let settled = Resolved { id: "b".into(), name: "B".into(), members: vec![m("x@y.de")], modified: now - 60_000.0, ..Default::default() };
        let old_file = Resolved { id: "c".into(), name: "C".into(), members: vec![m("x@y.de")], ..Default::default() };
        let g = groups(&[fresh, settled, old_file], false);
        assert_eq!(g.iter().map(|g| g.wait).collect::<Vec<_>>(), vec![true, false, false]);
    }

    #[test]
    fn reports_from_several_accounts_add_up() {
        let mut a = Report { ok: true, created: 1, skipped: vec!["x".into()], ..Default::default() };
        a.add(Report { created: 2, updated: 1, waiting: 1, skipped: vec!["x".into(), "y".into()], ..Default::default() });
        assert_eq!((a.created, a.updated, a.waiting), (3, 1, 1));
        assert_eq!(a.skipped, vec!["x", "y"]);
    }

    #[test]
    fn people_once_per_address() {
        let m = |id: &str, e: &str| Member { id: id.into(), email: e.into(), name: id.into(), ..Default::default() };
        let lists = vec![
            Resolved { id: "a".into(), name: "A".into(), description: "".into(), color: String::new(), members: vec![m("1", "x@y.de"), m("2", "z@y.de")], ..Default::default() },
            Resolved { id: "b".into(), name: "B".into(), description: "".into(), color: String::new(), members: vec![m("3", "X@y.de"), m("1", "x@y.de")], ..Default::default() },
        ];
        let p = people(&lists);
        assert_eq!(p.iter().map(|p| p.key.as_str()).collect::<Vec<_>>(), vec!["1", "2"]);
        assert_eq!(p[0].categories, vec!["A", "B"]);
        assert_eq!(p[1].categories, vec!["A"]);
    }

    #[test]
    fn categories_change_the_hash_and_carry_the_colour() {
        let l = Resolved { id: "l".into(), name: "Team".into(), description: "".into(), color: "teal".into(), members: vec![], ..Default::default() };
        let off = groups(std::slice::from_ref(&l), false);
        let on = groups(std::slice::from_ref(&l), true);
        assert_ne!(off[0].hash, on[0].hash);
        assert_eq!(on[0].category, "Team");
        assert_eq!(on[0].color, 6);
        assert_eq!(category_color("nonsense"), 9);
    }
}
