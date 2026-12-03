//! The library: every contact once, and lists that point at them.
//!
//! The interface owns the shape of the data and sends the whole library on
//! every save; Rust keeps the last saved copy to export and sync from.

use serde::{Deserialize, Serialize};
use std::collections::HashMap;

#[derive(Debug, Clone, Serialize, Deserialize, Default, PartialEq)]
#[serde(rename_all = "camelCase", default)]
pub struct Contact {
    pub id: String,
    pub email: String,
    pub name: String,
    #[serde(skip_serializing_if = "String::is_empty")]
    pub company: String,
    #[serde(skip_serializing_if = "String::is_empty")]
    pub department: String,
    #[serde(skip_serializing_if = "String::is_empty")]
    pub phone: String,
    #[serde(skip_serializing_if = "String::is_empty")]
    pub notes: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, Default, PartialEq)]
#[serde(rename_all = "camelCase", default)]
pub struct MailList {
    pub id: String,
    pub name: String,
    pub description: String,
    pub color: String,
    /// Contact ids, in the order they were added.
    pub members: Vec<String>,
    /// Milliseconds since 1970.
    pub created: f64,
    pub modified: f64,
    /// A smart list's rule (which lists and fields its people come from). The interface works out
    /// the members and keeps them in `members`, so everything here treats it like any other list.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub rule: Option<serde_json::Value>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase", default)]
pub struct Library {
    pub version: u32,
    pub contacts: Vec<Contact>,
    pub lists: Vec<MailList>,
    /// Unsubscribed: addresses, or whole domains written "@example.com", that never go into a list.
    pub blocked: Vec<Blocked>,
    /// Who was added to or removed from each list, and when: kept for the interface, untouched here.
    #[serde(skip_serializing_if = "Vec::is_empty")]
    pub history: Vec<serde_json::Value>,
}

#[derive(Debug, Clone, Serialize, Deserialize, Default, PartialEq)]
#[serde(rename_all = "camelCase", default)]
pub struct Blocked {
    pub email: String,
    /// Milliseconds since 1970.
    pub added: f64,
}

impl Default for Library {
    fn default() -> Self {
        Library { version: 1, contacts: Vec::new(), lists: Vec::new(), blocked: Vec::new(), history: Vec::new() }
    }
}

/// A contact group or mailing list found in a mail app, to import as a list.
#[derive(Debug, Clone, Serialize, Deserialize, Default, PartialEq)]
#[serde(rename_all = "camelCase", default)]
pub struct SourceGroup {
    /// Unique within the app it came from.
    pub id: String,
    pub name: String,
    /// Where it is: the folder in Outlook, the profile and address book in Thunderbird.
    pub source: String,
    pub members: Vec<SourceMember>,
}

#[derive(Debug, Clone, Serialize, Deserialize, Default, PartialEq)]
#[serde(rename_all = "camelCase", default)]
pub struct SourceMember {
    pub name: String,
    pub email: String,
}

/// A member with its contact looked up: what exports and mail apps get.
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Default)]
#[serde(rename_all = "camelCase")]
pub struct Member {
    pub id: String,
    pub email: String,
    pub name: String,
    pub company: String,
    pub department: String,
    pub phone: String,
    pub notes: String,
}

/// A list with its members looked up.
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Default)]
#[serde(rename_all = "camelCase")]
pub struct Resolved {
    pub id: String,
    pub name: String,
    pub description: String,
    /// The list's colour tag (violet, blue…).
    pub color: String,
    pub members: Vec<Member>,
    /// When the list last changed (milliseconds since 1970).
    #[serde(default)]
    pub modified: f64,
}

impl Library {
    /// The lists (all, or the ones with these ids, in library order) with their members,
    /// leaving out members whose contact is missing or has no address.
    pub fn resolve(&self, ids: Option<&[String]>) -> Vec<Resolved> {
        let by_id: HashMap<&str, &Contact> = self.contacts.iter().map(|c| (c.id.as_str(), c)).collect();
        self.lists
            .iter()
            .filter(|l| ids.is_none_or(|ids| ids.iter().any(|i| i == &l.id)))
            .map(|l| Resolved {
                id: l.id.clone(),
                name: l.name.trim().to_string(),
                description: l.description.trim().to_string(),
                color: l.color.clone(),
                modified: l.modified,
                members: l
                    .members
                    .iter()
                    .filter_map(|m| by_id.get(m.as_str()))
                    .filter(|c| !c.email.trim().is_empty())
                    .map(|c| Member {
                        id: c.id.clone(),
                        email: c.email.trim().to_string(),
                        name: c.name.trim().to_string(),
                        company: c.company.trim().to_string(),
                        department: c.department.trim().to_string(),
                        phone: c.phone.trim().to_string(),
                        notes: c.notes.trim().to_string(),
                    })
                    .collect(),
            })
            .collect()
    }
}

/// FNV-1a: a small hash that stays the same between versions, to tell whether a list changed.
pub fn fnv(parts: &[&str]) -> String {
    let mut h: u64 = 0xcbf29ce484222325;
    for p in parts {
        for b in p.as_bytes().iter().chain(std::iter::once(&0u8)) {
            h ^= *b as u64;
            h = h.wrapping_mul(0x100000001b3);
        }
    }
    format!("{h:016x}")
}

/// Splits a display name into given and family name the simple way: the last word is the family name.
pub fn split_name(name: &str) -> (String, String) {
    let name = name.trim();
    if let Some((first, last)) = name.split_once(", ") {
        // "Müller, Anna"
        return (last.trim().to_string(), first.trim().to_string());
    }
    match name.rsplit_once(' ') {
        Some((first, last)) => (first.trim().to_string(), last.trim().to_string()),
        None => (name.to_string(), String::new()),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn lib() -> Library {
        Library {
            version: 1,
            contacts: vec![
                Contact { id: "a".into(), email: "anna@example.com".into(), name: "Anna".into(), ..Default::default() },
                Contact { id: "b".into(), email: " ".into(), name: "Empty".into(), ..Default::default() },
            ],
            lists: vec![
                MailList { id: "l1".into(), name: " Team ".into(), members: vec!["a".into(), "b".into(), "gone".into()], ..Default::default() },
                MailList { id: "l2".into(), name: "Other".into(), ..Default::default() },
            ],
            blocked: vec![],
            ..Default::default()
        }
    }

    #[test]
    fn resolves_members_and_skips_broken_ones() {
        let r = lib().resolve(None);
        assert_eq!(r.len(), 2);
        assert_eq!(r[0].name, "Team");
        assert_eq!(r[0].members.len(), 1);
        assert_eq!(r[0].members[0].email, "anna@example.com");
        let only = lib().resolve(Some(&["l2".to_string()]));
        assert_eq!(only.len(), 1);
        assert_eq!(only[0].id, "l2");
    }

    #[test]
    fn keeps_what_only_the_interface_uses() {
        let text = r#"{"version":1,"contacts":[{"id":"a","email":"a@x.de","name":"A","company":"Nordwind","phone":"1"}],
            "lists":[{"id":"s","name":"Smart","members":["a"],"rule":{"from":["l1"],"match":"any","without":[],"where":[]}}],
            "blocked":[],"history":[{"list":"l1","time":5,"added":[{"id":"a","email":"a@x.de","name":"A"}]}]}"#;
        let lib: Library = serde_json::from_str(text).unwrap();
        assert_eq!(lib.contacts[0].company, "Nordwind");
        let back = serde_json::to_value(&lib).unwrap();
        assert_eq!(back["lists"][0]["rule"]["from"][0], "l1");
        assert_eq!(back["history"][0]["added"][0]["email"], "a@x.de");
        assert_eq!(back["contacts"][0]["phone"], "1");
        assert!(back["contacts"][0].get("notes").is_none(), "empty fields stay out of the file");
        assert!(back["lists"][0].get("rule").is_some());
        let plain: Library = serde_json::from_str(r#"{"lists":[{"id":"l"}]}"#).unwrap();
        assert!(serde_json::to_value(&plain).unwrap()["lists"][0].get("rule").is_none());
    }

    #[test]
    fn hashes_are_stable() {
        assert_eq!(fnv(&["a", "b"]), fnv(&["a", "b"]));
        assert_ne!(fnv(&["ab", ""]), fnv(&["a", "b"]));
    }

    #[test]
    fn splits_names() {
        assert_eq!(split_name("Anna Maria Schmidt"), ("Anna Maria".into(), "Schmidt".into()));
        assert_eq!(split_name("Schmidt, Anna"), ("Anna".into(), "Schmidt".into()));
        assert_eq!(split_name("Anna"), ("Anna".into(), "".into()));
    }
}
