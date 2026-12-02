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
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct Job<'a> {
    mode: &'a str,
    folder_name: &'a str,
    contacts: Vec<Person>,
    groups: Vec<Group>,
}

/// One contact in the folder per address; group members point at these.
#[derive(Serialize, Debug, PartialEq)]
struct Person {
    key: String,
    name: String,
    email: String,
}

#[derive(Serialize)]
struct Group {
    key: String,
    name: String,
    body: String,
    hash: String,
    members: Vec<GroupMember>,
}

#[derive(Serialize)]
struct GroupMember {
    name: String,
    email: String,
}

/// What Outlook gets for each list: members once each, and a hash that changes when anything Outlook shows changes.
fn groups(lists: &[Resolved]) -> Vec<Group> {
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
            let mut parts: Vec<&str> = vec!["v2", &l.name, &l.description];
            for m in &members {
                parts.push(&m.name);
                parts.push(&m.email);
            }
            let hash = fnv(&parts);
            Group { key: l.id.clone(), name: if l.name.is_empty() { "List".into() } else { l.name.clone() }, body: l.description.clone(), hash, members }
        })
        .collect()
}

/// Everyone in any list, once per address (the first contact with it wins), in list order.
fn people(lists: &[Resolved]) -> Vec<Person> {
    let mut seen = std::collections::HashSet::new();
    lists
        .iter()
        .flat_map(|l| l.members.iter())
        .filter(|m| seen.insert(m.email.to_lowercase()))
        .map(|m| Person { key: m.id.clone(), name: m.name.clone(), email: m.email.clone() })
        .collect()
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
fn run(mode: &str, lists: &[Resolved]) -> Result<Report, String> {
    use std::os::windows::process::CommandExt;
    const CREATE_NO_WINDOW: u32 = 0x0800_0000;
    static NEXT: std::sync::atomic::AtomicU32 = std::sync::atomic::AtomicU32::new(0);

    let job = Job { mode, folder_name: FOLDER, contacts: people(lists), groups: groups(lists) };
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
fn run(_mode: &str, _lists: &[Resolved]) -> Result<Report, String> {
    Err("Outlook can only be synced on Windows.".into())
}

pub fn sync(lists: &[Resolved]) -> Result<Report, String> {
    if !status().installed {
        return Err("Outlook (classic) isn't installed on this PC.".into());
    }
    run("sync", lists)
}

pub fn remove() -> Result<Report, String> {
    run("remove", &[])
}

/// Every contact group in Outlook (all accounts and contact folders) other than Mosaiq Studio's own, to import.
pub fn read_groups() -> Result<Vec<SourceGroup>, String> {
    if !status().installed {
        return Err("Outlook (classic) isn't installed on this PC.".into());
    }
    run("read", &[]).map(|r| r.groups)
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
        let m = |e: &str| Member { id: e.into(), email: e.into(), name: "".into() };
        let a = Resolved { id: "l".into(), name: "A".into(), description: "".into(), members: vec![m("x@y.de"), m("X@y.de"), m("z@y.de")] };
        let g = groups(std::slice::from_ref(&a));
        assert_eq!(g[0].members.len(), 2);
        let mut b = a.clone();
        b.name = "B".into();
        assert_ne!(groups(&[b])[0].hash, g[0].hash);
        assert_eq!(groups(&[a])[0].hash, g[0].hash);
    }

    #[test]
    fn people_once_per_address() {
        let m = |id: &str, e: &str| Member { id: id.into(), email: e.into(), name: id.into() };
        let lists = vec![
            Resolved { id: "a".into(), name: "A".into(), description: "".into(), members: vec![m("1", "x@y.de"), m("2", "z@y.de")] },
            Resolved { id: "b".into(), name: "B".into(), description: "".into(), members: vec![m("3", "X@y.de"), m("1", "x@y.de")] },
        ];
        let p = people(&lists);
        assert_eq!(p.iter().map(|p| p.key.as_str()).collect::<Vec<_>>(), vec!["1", "2"]);
    }
}
