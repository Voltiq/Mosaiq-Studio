//! Whether a domain can receive mail: its MX records (or, without any, an address record, which
//! mail servers then use, RFC 5321 §5.1), asked through the name server Windows uses.
//! Only the domain names leave this PC, and only when you check addresses.

use serde::Serialize;

#[derive(Debug, Clone, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct DomainCheck {
    pub domain: String,
    /// "ok", "noMail" (the domain exists but takes no mail), "missing" (no such domain),
    /// or "unknown" (no answer: offline, or the name server failed).
    pub status: &'static str,
}

/// Checks the domains, several at a time.
pub fn check(domains: &[String]) -> Vec<DomainCheck> {
    let mut unique: Vec<String> = Vec::new();
    for d in domains {
        let d = d.trim().trim_end_matches('.').to_lowercase();
        if !d.is_empty() && !unique.contains(&d) {
            unique.push(d);
        }
    }
    let threads = 16.min(unique.len().max(1));
    let chunks: Vec<Vec<String>> = (0..threads).map(|t| unique.iter().skip(t).step_by(threads).cloned().collect()).collect();
    let mut out: Vec<DomainCheck> = std::thread::scope(|s| {
        let handles: Vec<_> = chunks.iter().map(|chunk| s.spawn(move || chunk.iter().map(|d| DomainCheck { domain: d.clone(), status: status(d) }).collect::<Vec<_>>())).collect();
        handles.into_iter().flat_map(|h| h.join().unwrap_or_default()).collect()
    });
    out.sort_by_key(|c| unique.iter().position(|d| d == &c.domain));
    out
}

#[cfg(windows)]
fn status(domain: &str) -> &'static str {
    if !plausible(domain) {
        return "missing";
    }
    match query(domain, 15) {
        Answer::Records(mx) => {
            // A "null MX" (RFC 7505) says the domain takes no mail.
            if !mx.is_empty() && mx.iter().all(|n| n.is_empty() || n == ".") { "noMail" } else { "ok" }
        }
        Answer::NoSuchDomain => "missing",
        Answer::NoRecords => match (query(domain, 1), query(domain, 28)) {
            (Answer::Records(_), _) | (_, Answer::Records(_)) => "ok",
            (Answer::Failed, _) => "unknown",
            _ => "noMail",
        },
        Answer::Failed => "unknown",
    }
}

#[cfg(not(windows))]
fn status(_domain: &str) -> &'static str {
    "unknown"
}

/// Letters, digits, hyphens and dots, with a dot in it: anything else needn't be asked.
fn plausible(domain: &str) -> bool {
    domain.contains('.') && domain.len() <= 253 && domain.split('.').all(|l| !l.is_empty() && l.len() <= 63 && !l.starts_with('-') && !l.ends_with('-'))
}

#[cfg(windows)]
enum Answer {
    /// The records of the type asked for; for MX, the mail servers' names.
    Records(Vec<String>),
    NoRecords,
    NoSuchDomain,
    Failed,
}

#[cfg(windows)]
fn query(domain: &str, kind: u16) -> Answer {
    use windows_sys::Win32::NetworkManagement::Dns::{DnsFree, DnsFreeRecordList, DnsQuery_W, DNS_QUERY_STANDARD, DNS_RECORDA};
    let wide: Vec<u16> = domain.encode_utf16().chain(std::iter::once(0)).collect();
    let mut results: *mut DNS_RECORDA = std::ptr::null_mut();
    // SAFETY: a valid NUL-terminated name and out pointer; the list is freed with DnsFree below.
    let code = unsafe { DnsQuery_W(wide.as_ptr(), kind, DNS_QUERY_STANDARD, std::ptr::null_mut(), &mut results, std::ptr::null_mut()) };
    match code {
        0 => {
            let mut found = Vec::new();
            let mut r = results;
            while !r.is_null() {
                // SAFETY: walking the list Windows returned; DnsQuery_W fills in wide strings.
                unsafe {
                    if (*r).wType == kind {
                        found.push(if kind == 15 { wide_text((*r).Data.MX.pNameExchange as *const u16) } else { String::new() });
                    }
                    r = (*r).pNext;
                }
            }
            if !results.is_null() {
                // SAFETY: the list came from DnsQuery_W.
                unsafe { DnsFree(results as *const _, DnsFreeRecordList) };
            }
            if found.is_empty() { Answer::NoRecords } else { Answer::Records(found) }
        }
        9003 => Answer::NoSuchDomain,      // DNS_ERROR_RCODE_NAME_ERROR
        9501 | 9002 => Answer::NoRecords, // DNS_INFO_NO_RECORDS; 9002: server failure for this type
        _ => Answer::Failed,
    }
}

#[cfg(windows)]
fn wide_text(p: *const u16) -> String {
    if p.is_null() {
        return String::new();
    }
    let mut len = 0;
    // SAFETY: a NUL-terminated string from the DNS answer.
    unsafe {
        while *p.add(len) != 0 {
            len += 1;
        }
        String::from_utf16_lossy(std::slice::from_raw_parts(p, len))
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn implausible_names_are_not_asked() {
        assert!(!plausible("localhost"));
        assert!(!plausible("a..de"));
        assert!(!plausible("-x.de"));
        assert!(plausible("mail.example.co.uk"));
    }

    /// Needs the network: run with `cargo test -- --ignored`.
    #[test]
    #[ignore]
    fn asks_the_name_server() {
        let r = check(&["gmail.com".into(), "GMAIL.com".into(), "this-domain-does-not-exist-mosaiq-studio.de".into(), "example.com".into()]);
        assert_eq!(r.len(), 3, "{r:?}");
        assert_eq!(r[0].status, "ok");
        assert_eq!(r[1].status, "missing");
        // example.com publishes a null MX.
        assert_eq!(r[2].status, "noMail");
    }
}
