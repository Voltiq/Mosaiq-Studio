//! Keeping the library on disk: `library.json` in the app's data folder,
//! written atomically (a temporary file, then a rename), with the previous
//! version kept as `library.bak.json` and one copy a day in `backups/` for
//! the last two weeks.

use crate::model::Library;
use std::fs;
use std::path::{Path, PathBuf};
use std::time::{SystemTime, UNIX_EPOCH};

const FILE: &str = "library.json";
const BACKUP: &str = "library.bak.json";
const DAILY_KEEP: usize = 14;

#[derive(serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Loaded {
    pub library: Library,
    /// Set when the library couldn't be read and a backup (or nothing) was used instead.
    pub warning: Option<String>,
    pub folder: String,
}

pub fn load(dir: &Path) -> Loaded {
    let folder = dir.display().to_string();
    let main = dir.join(FILE);
    if !main.exists() {
        return Loaded { library: Library::default(), warning: None, folder };
    }
    match read(&main) {
        Ok(library) => Loaded { library, warning: None, folder },
        Err(e) => {
            // Keep the unreadable file for a closer look, and fall back to the previous version.
            let _ = fs::copy(&main, dir.join(format!("library.unreadable-{}.json", now_secs())));
            match read(&dir.join(BACKUP)) {
                Ok(library) => Loaded {
                    library,
                    warning: Some(format!("The library couldn't be read ({e}). The previous version was opened instead.")),
                    folder,
                },
                Err(_) => Loaded {
                    library: Library::default(),
                    warning: Some(format!("The library couldn't be read ({e}). A copy of it was kept in the data folder.")),
                    folder,
                },
            }
        }
    }
}

fn read(path: &Path) -> Result<Library, String> {
    let text = fs::read_to_string(path).map_err(|e| e.to_string())?;
    serde_json::from_str(text.trim_start_matches('\u{feff}')).map_err(|e| e.to_string())
}

pub fn save(dir: &Path, library: &Library) -> Result<(), String> {
    fs::create_dir_all(dir).map_err(|e| format!("Couldn't create the data folder: {e}"))?;
    let json = serde_json::to_string_pretty(library).map_err(|e| e.to_string())?;
    let main = dir.join(FILE);
    let tmp = dir.join("library.json.tmp");
    fs::write(&tmp, json.as_bytes()).map_err(|e| format!("Couldn't save the library: {e}"))?;
    if main.exists() {
        let _ = fs::copy(&main, dir.join(BACKUP));
        daily_backup(dir, &main);
    }
    fs::rename(&tmp, &main).map_err(|e| format!("Couldn't save the library: {e}"))
}

/// One copy per day, the oldest beyond two weeks removed.
fn daily_backup(dir: &Path, main: &Path) {
    let folder = dir.join("backups");
    if fs::create_dir_all(&folder).is_err() {
        return;
    }
    let today = folder.join(format!("library-{}.json", date_string(now_secs())));
    if !today.exists() {
        let _ = fs::copy(main, &today);
    }
    let mut old: Vec<PathBuf> = fs::read_dir(&folder)
        .map(|r| r.filter_map(|e| e.ok().map(|e| e.path())).filter(|p| p.extension().is_some_and(|x| x == "json")).collect())
        .unwrap_or_default();
    old.sort();
    while old.len() > DAILY_KEEP {
        let _ = fs::remove_file(old.remove(0));
    }
}

pub fn now_secs() -> u64 {
    SystemTime::now().duration_since(UNIX_EPOCH).map(|d| d.as_secs()).unwrap_or(0)
}

/// YYYY-MM-DD in UTC (Howard Hinnant's civil-from-days).
pub fn date_string(secs: u64) -> String {
    let z = (secs / 86_400) as i64 + 719_468;
    let era = z.div_euclid(146_097);
    let doe = z - era * 146_097;
    let yoe = (doe - doe / 1460 + doe / 36_524 - doe / 146_096) / 365;
    let doy = doe - (365 * yoe + yoe / 4 - yoe / 100);
    let mp = (5 * doy + 2) / 153;
    let d = doy - (153 * mp + 2) / 5 + 1;
    let m = if mp < 10 { mp + 3 } else { mp - 9 };
    let y = yoe + era * 400 + if m <= 2 { 1 } else { 0 };
    format!("{y:04}-{m:02}-{d:02}")
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::model::{Contact, MailList};

    #[test]
    fn dates() {
        assert_eq!(date_string(0), "1970-01-01");
        assert_eq!(date_string(1_796_169_600), "2026-12-02");
        assert_eq!(date_string(951_782_400), "2000-02-29");
    }

    #[test]
    fn saves_loads_and_falls_back() {
        let dir = tempfile::tempdir().unwrap();
        assert!(load(dir.path()).library.lists.is_empty());
        let mut lib = Library::default();
        lib.contacts.push(Contact { id: "c".into(), email: "a@b.de".into(), name: "Ä Ö".into(), ..Default::default() });
        lib.lists.push(MailList { id: "l".into(), name: "Team".into(), members: vec!["c".into()], ..Default::default() });
        save(dir.path(), &lib).unwrap();
        assert_eq!(load(dir.path()).library, lib);
        // A second save keeps the first as the backup.
        lib.lists[0].name = "Team 2".into();
        save(dir.path(), &lib).unwrap();
        fs::write(dir.path().join(FILE), "{ broken").unwrap();
        let back = load(dir.path());
        assert!(back.warning.is_some());
        assert_eq!(back.library.lists[0].name, "Team");
    }
}
