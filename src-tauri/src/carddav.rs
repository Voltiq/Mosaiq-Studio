//! A small CardDAV server on this PC, so mail apps can subscribe to the lists once and
//! keep up with every change by themselves (Thunderbird, eM Client, Evolution, CalDav
//! Synchronizer for Outlook, DAVx⁵…).
//!
//! - Listens on 127.0.0.1 only, and answers only requests addressed to this PC (the Host
//!   header), so a web page can't reach it through DNS tricks. Every request needs the
//!   password shown in the app (HTTP Basic, user name "mosaiq").
//! - Read-only: the lists are edited in Mosaiq Studio. Writes get 403.
//! - One address book "Mosaiq Studio" with everyone in a list, plus one group card per list
//!   (vCard 4.0 `KIND:group`, or Apple's `X-ADDRESSBOOKSERVER-KIND` in vCard 3.0). Optionally
//!   also one address book per list, for apps that don't read group cards (Thunderbird).
//! - Discovery: `/.well-known/carddav` and `/` → principal `/principal/` → home `/books/`.
//!   Changes are found through `getctag` and each card's `getetag`; `sync-collection` isn't
//!   offered, so clients compare etags, which also catches deleted cards.
//!
//! Layout:
//!   /principal/                 the one user
//!   /books/                     address-book home
//!   /books/all/                 "Mosaiq Studio"
//!   /books/list-<uuid>/         one per list, when switched on
//!   /books/<book>/<uuid>.vcf    a card

use crate::export::{canonical, group_card, people, person_card, uid};
use crate::model::{fnv, Library, Member, Resolved};
use quick_xml::events::Event;
use quick_xml::name::ResolveResult;
use quick_xml::NsReader;
use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use std::io::Read;
use std::path::PathBuf;
use std::sync::{Arc, Mutex};
use std::thread::JoinHandle;

pub const DEFAULT_PORT: u16 = 37455;
pub const USERNAME: &str = "mosaiq";

const DAV: &str = "DAV:";
const CARD: &str = "urn:ietf:params:xml:ns:carddav";
const CS: &str = "http://calendarserver.org/ns/";

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase", default)]
pub struct Config {
    pub enabled: bool,
    pub port: u16,
    pub password: String,
    /// Also one address book per list.
    pub per_list: bool,
}

impl Default for Config {
    fn default() -> Self {
        Config { enabled: false, port: DEFAULT_PORT, password: String::new(), per_list: false }
    }
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Status {
    pub enabled: bool,
    pub running: bool,
    pub port: u16,
    pub url: String,
    pub username: String,
    pub password: String,
    pub per_list: bool,
    pub error: Option<String>,
    /// When a mail app last asked (milliseconds since 1970), and which one.
    pub last_seen: Option<f64>,
    pub last_client: Option<String>,
    pub books: usize,
    pub people: usize,
}

/// What the server thread shares with the app.
struct Shared {
    config: Mutex<Config>,
    seen: Mutex<Option<(f64, String)>>,
}

struct Running {
    server: Arc<tiny_http::Server>,
    thread: Option<JoinHandle<()>>,
}

pub struct Carddav {
    file: PathBuf,
    library: Arc<Mutex<Library>>,
    shared: Arc<Shared>,
    running: Mutex<Option<Running>>,
    error: Mutex<Option<String>>,
}

fn now_ms() -> f64 {
    std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).map(|d| d.as_millis() as f64).unwrap_or(0.0)
}

/// 20 letters and digits that are hard to mix up, from the system's random keys.
pub fn new_password() -> String {
    use std::hash::{BuildHasher, Hasher};
    const ABC: &[u8] = b"abcdefghjkmnpqrstuvwxyz23456789";
    let mut groups = Vec::new();
    for i in 0..4u64 {
        let mut h = std::collections::hash_map::RandomState::new().build_hasher();
        h.write_u64(i);
        h.write_u128(std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).map(|d| d.as_nanos()).unwrap_or(0));
        let mut n = h.finish();
        let mut g = String::new();
        for _ in 0..5 {
            g.push(ABC[(n % ABC.len() as u64) as usize] as char);
            n /= ABC.len() as u64;
        }
        groups.push(g);
    }
    groups.join("-")
}

impl Carddav {
    pub fn new(dir: PathBuf, library: Arc<Mutex<Library>>) -> Self {
        let file = dir.join("carddav.json");
        let config: Config = std::fs::read(&file).ok().and_then(|b| serde_json::from_slice(&b).ok()).unwrap_or_default();
        Carddav {
            file,
            library,
            shared: Arc::new(Shared { config: Mutex::new(config), seen: Mutex::new(None) }),
            running: Mutex::new(None),
            error: Mutex::new(None),
        }
    }

    fn config(&self) -> Config {
        self.shared.config.lock().map(|c| c.clone()).unwrap_or_default()
    }

    fn save(&self, config: &Config) -> Result<(), String> {
        if let Some(dir) = self.file.parent() {
            let _ = std::fs::create_dir_all(dir);
        }
        let text = serde_json::to_vec_pretty(config).map_err(|e| e.to_string())?;
        std::fs::write(&self.file, text).map_err(|e| format!("The settings couldn't be saved: {e}"))?;
        if let Ok(mut c) = self.shared.config.lock() {
            *c = config.clone();
        }
        Ok(())
    }

    /// At start: serve if it was on last time.
    pub fn start_if_enabled(&self) {
        if self.config().enabled {
            self.restart();
        }
    }

    fn stop(&self) {
        let old = self.running.lock().ok().and_then(|mut r| r.take());
        if let Some(mut r) = old {
            r.server.unblock();
            if let Some(t) = r.thread.take() {
                let _ = t.join();
            }
        }
    }

    fn restart(&self) {
        self.stop();
        let config = self.config();
        let result = if config.enabled { self.start(config.port) } else { Ok(()) };
        if let Ok(mut e) = self.error.lock() {
            *e = result.err();
        }
    }

    fn start(&self, port: u16) -> Result<(), String> {
        // A server just stopped on this port lets go of it a moment later.
        let mut bound = tiny_http::Server::http(("127.0.0.1", port));
        for _ in 0..20 {
            if bound.is_ok() {
                break;
            }
            std::thread::sleep(std::time::Duration::from_millis(100));
            bound = tiny_http::Server::http(("127.0.0.1", port));
        }
        let server = bound.map_err(|e| {
            let text = e.to_string();
            if text.contains("10048") || text.to_lowercase().contains("in use") {
                format!("Port {port} is already used by another program. Choose another port.")
            } else {
                format!("The live address book couldn't be started: {text}")
            }
        })?;
        let server = Arc::new(server);
        let (srv, lib, shared) = (server.clone(), self.library.clone(), self.shared.clone());
        let thread = std::thread::Builder::new()
            .name("carddav".into())
            .spawn(move || serve(&srv, &lib, &shared))
            .map_err(|e| e.to_string())?;
        if let Ok(mut r) = self.running.lock() {
            *r = Some(Running { server, thread: Some(thread) });
        }
        Ok(())
    }

    pub fn configure(&self, enabled: bool, port: u16, per_list: bool) -> Result<Status, String> {
        if port < 1024 {
            return Err("Choose a port from 1024 to 65535.".into());
        }
        let mut config = self.config();
        let restart = config.enabled != enabled || config.port != port || (enabled && !self.is_running());
        config.enabled = enabled;
        config.port = port;
        config.per_list = per_list;
        if config.password.is_empty() {
            config.password = new_password();
        }
        self.save(&config)?;
        if restart {
            self.restart();
        }
        Ok(self.status())
    }

    pub fn renew_password(&self) -> Result<Status, String> {
        let mut config = self.config();
        config.password = new_password();
        self.save(&config)?;
        Ok(self.status())
    }

    fn is_running(&self) -> bool {
        self.running.lock().map(|r| r.is_some()).unwrap_or(false)
    }

    pub fn status(&self) -> Status {
        let config = self.config();
        let (books, people_count) = self
            .library
            .lock()
            .map(|l| {
                let lists = l.resolve(None);
                (1 + if config.per_list { lists.len() } else { 0 }, people(&lists).len())
            })
            .unwrap_or((1, 0));
        let seen = self.shared.seen.lock().ok().and_then(|s| s.clone());
        Status {
            enabled: config.enabled,
            running: self.is_running(),
            port: config.port,
            url: format!("http://127.0.0.1:{}/", config.port),
            username: USERNAME.into(),
            password: config.password,
            per_list: config.per_list,
            error: self.error.lock().ok().and_then(|e| e.clone()),
            last_seen: seen.as_ref().map(|s| s.0),
            last_client: seen.map(|s| s.1),
            books,
            people: people_count,
        }
    }
}

fn serve(server: &tiny_http::Server, library: &Mutex<Library>, shared: &Shared) {
    while let Ok(mut rq) = server.recv() {
        let header = |name: &str| rq.headers().iter().find(|h| h.field.as_str().as_str().eq_ignore_ascii_case(name)).map(|h| h.value.as_str().to_string());
        let (host, auth, depth, accept) = (header("Host"), header("Authorization"), header("Depth"), header("Accept"));
        let agent = header("User-Agent").unwrap_or_default();
        let method = rq.method().as_str().to_uppercase();
        let url = rq.url().to_string();
        let mut body = Vec::new();
        let _ = rq.as_reader().take(4 << 20).read_to_end(&mut body);
        let body = String::from_utf8_lossy(&body).into_owned();
        let config = shared.config.lock().map(|c| c.clone()).unwrap_or_default();
        let req = Req {
            method: &method,
            url: &url,
            host: host.as_deref(),
            auth: auth.as_deref(),
            depth: depth.as_deref(),
            accept: accept.as_deref(),
            agent: &agent,
            body: &body,
        };
        let resp = match library.lock() {
            Ok(lib) => handle(&req, &lib, &config),
            Err(_) => Resp::text(500, "The library is unavailable."),
        };
        if resp.status != 401 && resp.status != 421 {
            if let Ok(mut s) = shared.seen.lock() {
                *s = Some((now_ms(), client_name(&agent)));
            }
        }
        let mut out = tiny_http::Response::from_data(resp.body.into_bytes()).with_status_code(resp.status);
        for (k, v) in resp.headers {
            if let Ok(h) = tiny_http::Header::from_bytes(k.as_bytes(), v.as_bytes()) {
                out.add_header(h);
            }
        }
        let _ = rq.respond(out);
    }
}

/// The mail app's name from its User-Agent, for "Last visit: Thunderbird".
pub fn client_name(agent: &str) -> String {
    let a = agent.to_lowercase();
    let known = [
        ("thunderbird", "Thunderbird"),
        ("em client", "eM Client"),
        ("emclient", "eM Client"),
        ("caldavsynchronizer", "CalDav Synchronizer"),
        ("davx5", "DAVx⁵"),
        ("evolution", "Evolution"),
        ("addressbook", "Apple Contacts"),
        ("dataaccessd", "Apple Contacts"),
        ("mailbird", "Mailbird"),
        ("cardbook", "CardBook"),
    ];
    if let Some((_, name)) = known.iter().find(|(k, _)| a.contains(k)) {
        return name.to_string();
    }
    let first = agent.split(['/', ' ', '(']).next().unwrap_or("").trim();
    if first.is_empty() { "?".into() } else { first.chars().take(40).collect() }
}

pub struct Req<'a> {
    pub method: &'a str,
    pub url: &'a str,
    pub host: Option<&'a str>,
    pub auth: Option<&'a str>,
    pub depth: Option<&'a str>,
    pub accept: Option<&'a str>,
    pub agent: &'a str,
    pub body: &'a str,
}

#[derive(Debug)]
pub struct Resp {
    pub status: u16,
    pub headers: Vec<(&'static str, String)>,
    pub body: String,
}

impl Resp {
    fn text(status: u16, text: &str) -> Resp {
        Resp { status, headers: vec![("Content-Type", "text/plain; charset=utf-8".into())], body: format!("{text}\n") }
    }
    fn xml(status: u16, body: String) -> Resp {
        Resp { status, headers: vec![("Content-Type", "application/xml; charset=utf-8".into())], body }
    }
}

// ---------- the address books ----------

enum Kind {
    Person(Member, Vec<String>),
    Group(Resolved),
}

struct Card {
    uid: String,
    kind: Kind,
}

impl Card {
    fn render(&self, version: u8) -> String {
        match &self.kind {
            Kind::Person(m, lists) => person_card(m, lists, version),
            Kind::Group(l) => group_card(l, version),
        }
    }
    fn etag(&self) -> String {
        format!("\"{}\"", fnv(&[&self.render(3)]))
    }
}

struct Book {
    slug: String,
    name: String,
    description: String,
    cards: Vec<Card>,
}

impl Book {
    fn ctag(&self) -> String {
        let tags: Vec<String> = self.cards.iter().map(|c| c.etag()).collect();
        let mut parts: Vec<&str> = vec![&self.slug, &self.name, &self.description];
        parts.extend(tags.iter().map(|s| s.as_str()));
        fnv(&parts)
    }
    fn card(&self, uid: &str) -> Option<&Card> {
        self.cards.iter().find(|c| c.uid.eq_ignore_ascii_case(uid))
    }
}

/// The address books as the library stands. Group cards are left out for Thunderbird,
/// which would show them as contacts without an address.
fn books(lib: &Library, per_list: bool, groups: bool) -> Vec<Book> {
    let lists = canonical(&lib.resolve(None));
    let everyone = people(&lists);
    let person = |m: &Member, names: &[String]| Card { uid: uid(&m.id), kind: Kind::Person(m.clone(), names.to_vec()) };
    let mut all: Vec<Card> = everyone.iter().map(|(m, names)| person(m, names)).collect();
    if groups {
        all.extend(lists.iter().map(|l| Card { uid: uid(&l.id), kind: Kind::Group(l.clone()) }));
    }
    let mut out = vec![Book { slug: "all".into(), name: "Mosaiq Studio".into(), description: "Your lists from Mosaiq Studio".into(), cards: all }];
    if per_list {
        let names: HashMap<String, &Vec<String>> = everyone.iter().map(|(m, n)| (m.email.to_lowercase(), n)).collect();
        for l in &lists {
            let mut seen = std::collections::HashSet::new();
            let cards = l
                .members
                .iter()
                .filter(|m| seen.insert(m.email.to_lowercase()))
                .map(|m| person(m, names.get(&m.email.to_lowercase()).map(|v| v.as_slice()).unwrap_or(&[])))
                .collect();
            out.push(Book { slug: format!("list-{}", uid(&l.id)), name: l.name.clone(), description: l.description.clone(), cards });
        }
    }
    out
}

// ---------- requests ----------

#[derive(Debug, PartialEq)]
enum Res {
    Root,
    Principal,
    Home,
    Book(String),
    Card(String, String),
}

fn percent_decode(s: &str) -> String {
    let b = s.as_bytes();
    let mut out = Vec::with_capacity(b.len());
    let mut i = 0;
    while i < b.len() {
        if b[i] == b'%' && i + 2 < b.len() {
            if let Ok(v) = u8::from_str_radix(&s[i + 1..i + 3], 16) {
                out.push(v);
                i += 3;
                continue;
            }
        }
        out.push(b[i]);
        i += 1;
    }
    String::from_utf8_lossy(&out).into_owned()
}

/// The path of a request or href: absolute URLs lose their scheme and host, queries go.
fn path_of(url: &str) -> String {
    let url = url.trim();
    let rest = match url.find("://") {
        Some(i) => {
            let after = &url[i + 3..];
            after.find('/').map(|j| &after[j..]).unwrap_or("/")
        }
        None => url,
    };
    let rest = rest.split(['?', '#']).next().unwrap_or("/");
    let p = percent_decode(rest);
    if p.starts_with('/') { p } else { format!("/{p}") }
}

fn route(path: &str) -> Option<Res> {
    let parts: Vec<&str> = path.split('/').filter(|p| !p.is_empty()).collect();
    match parts.as_slice() {
        [] => Some(Res::Root),
        [".well-known", "carddav"] => Some(Res::Root),
        ["principal"] => Some(Res::Principal),
        ["books"] => Some(Res::Home),
        ["books", b] => Some(Res::Book(b.to_string())),
        ["books", b, card] => card.strip_suffix(".vcf").map(|u| Res::Card(b.to_string(), u.to_string())),
        _ => None,
    }
}

fn href_of(res: &Res) -> String {
    match res {
        Res::Root => "/".into(),
        Res::Principal => "/principal/".into(),
        Res::Home => "/books/".into(),
        Res::Book(b) => format!("/books/{b}/"),
        Res::Card(b, u) => format!("/books/{b}/{u}.vcf"),
    }
}

fn host_ok(host: Option<&str>) -> bool {
    let Some(host) = host else { return false };
    let host = host.trim().to_lowercase();
    let name = if host.starts_with('[') {
        host.split(']').next().map(|h| format!("{h}]")).unwrap_or_default()
    } else {
        host.split(':').next().unwrap_or("").to_string()
    };
    matches!(name.as_str(), "127.0.0.1" | "localhost" | "[::1]")
}

fn auth_ok(auth: Option<&str>, password: &str) -> bool {
    let Some(auth) = auth else { return false };
    let Some(b64) = auth.trim().strip_prefix("Basic ").or_else(|| auth.trim().strip_prefix("basic ")) else { return false };
    let Some(bytes) = crate::codec::base64_decode(b64.trim()) else { return false };
    let text = String::from_utf8_lossy(&bytes);
    let Some((_user, pass)) = text.split_once(':') else { return false };
    // Any user name: some apps insist on their own. The password is what counts.
    !password.is_empty() && pass.len() == password.len() && pass.bytes().zip(password.bytes()).fold(0u8, |acc, (a, b)| acc | (a ^ b)) == 0
}

pub fn handle(req: &Req, lib: &Library, config: &Config) -> Resp {
    if !host_ok(req.host) {
        return Resp::text(421, "Mosaiq Studio only answers mail apps on this PC.");
    }
    let mut dav = vec![("DAV", "1, 3, addressbook".to_string()), ("Allow", "OPTIONS, GET, HEAD, PROPFIND, REPORT".to_string())];
    if req.method == "OPTIONS" {
        let mut r = Resp::text(200, "");
        r.body.clear();
        r.headers.append(&mut dav);
        return r;
    }
    if !auth_ok(req.auth, &config.password) {
        let mut r = Resp::text(401, "Enter the user name and password shown in Mosaiq Studio under Mail apps.");
        r.headers.push(("WWW-Authenticate", "Basic realm=\"Mosaiq Studio\", charset=\"UTF-8\"".into()));
        return r;
    }
    if matches!(req.method, "PUT" | "DELETE" | "PROPPATCH" | "MKCOL" | "MOVE" | "COPY" | "POST" | "LOCK" | "UNLOCK") {
        let mut r = Resp::text(403, "This address book is read-only: edit your lists in Mosaiq Studio.");
        r.headers.append(&mut dav);
        return r;
    }
    let groups = !req.agent.to_lowercase().contains("thunderbird");
    let books = books(lib, config.per_list, groups);
    let Some(res) = route(&path_of(req.url)) else { return Resp::text(404, "Not found.") };
    // A book or card that isn't there (any more).
    match &res {
        Res::Book(b) if !books.iter().any(|x| &x.slug == b) => return Resp::text(404, "This address book isn't there any more."),
        Res::Card(b, u) if !books.iter().any(|x| &x.slug == b && x.card(u).is_some()) => return Resp::text(404, "Not found."),
        _ => {}
    }
    let mut resp = match req.method {
        "GET" | "HEAD" => get(&res, &books, req),
        "PROPFIND" => propfind(&res, &books, req),
        "REPORT" => report(&res, &books, req),
        _ => Resp::text(405, "Not supported."),
    };
    resp.headers.append(&mut dav);
    resp
}

fn wants_v4(text: Option<&str>) -> bool {
    text.is_some_and(|t| t.replace(' ', "").contains("version=4.0") || t.replace(' ', "").contains("version=\"4.0\""))
}

fn get(res: &Res, books: &[Book], req: &Req) -> Resp {
    let version = if wants_v4(req.accept) { 4 } else { 3 };
    let vcard = |body: String| Resp {
        status: 200,
        headers: vec![("Content-Type", format!("text/vcard; charset=utf-8; version={version}.0"))],
        body,
    };
    match res {
        Res::Card(b, u) => {
            let card = books.iter().find(|x| &x.slug == b).and_then(|x| x.card(u)).expect("checked");
            let mut r = vcard(card.render(version));
            r.headers.push(("ETag", card.etag()));
            r
        }
        Res::Book(b) => {
            let book = books.iter().find(|x| &x.slug == b).expect("checked");
            vcard(book.cards.iter().map(|c| c.render(version)).collect())
        }
        _ => Resp::text(200, "Mosaiq Studio address book (CardDAV). Add this address as a CardDAV address book in your mail app."),
    }
}

// ---------- XML in ----------

type QName = (String, String);

#[derive(Debug, Default)]
struct Body {
    root: Option<QName>,
    allprop: bool,
    propname: bool,
    props: Vec<QName>,
    hrefs: Vec<String>,
    version4: bool,
}

fn entity(name: &str) -> String {
    match name {
        "amp" => "&".into(),
        "lt" => "<".into(),
        "gt" => ">".into(),
        "quot" => "\"".into(),
        "apos" => "'".into(),
        _ => {
            let n = name.strip_prefix("#x").map(|h| u32::from_str_radix(h, 16).ok()).unwrap_or_else(|| name.strip_prefix('#').and_then(|d| d.parse().ok()));
            n.and_then(char::from_u32).map(|c| c.to_string()).unwrap_or_default()
        }
    }
}

fn parse(body: &str) -> Result<Body, String> {
    let mut reader = NsReader::from_str(body);
    let mut out = Body::default();
    let mut stack: Vec<QName> = Vec::new();
    let mut href = String::new();
    loop {
        let (ns, ev) = reader.read_resolved_event().map_err(|e| e.to_string())?;
        let ns = match ns {
            ResolveResult::Bound(n) => AsRef::<str>::as_ref(&n).to_string(),
            _ => String::new(),
        };
        match ev {
            Event::Start(ref e) | Event::Empty(ref e) => {
                let name: QName = (ns, e.local_name().as_ref().to_string());
                if stack.is_empty() {
                    out.root = Some(name.clone());
                } else {
                    if name.0 == DAV && name.1 == "allprop" {
                        out.allprop = true;
                    }
                    if name.0 == DAV && name.1 == "propname" {
                        out.propname = true;
                    }
                    let parent = stack.last().expect("not empty");
                    if stack.len() == 2 && parent.0 == DAV && parent.1 == "prop" {
                        if name.1 == "address-data" {
                            for a in e.attributes().flatten() {
                                let key = a.key.local_name().as_ref().to_string();
                                let value = a.value.to_string();
                                if (key == "version" && value.trim() == "4.0") || (key == "content-type" && wants_v4(Some(&value))) {
                                    out.version4 = true;
                                }
                            }
                        }
                        out.props.push(name.clone());
                    }
                }
                if matches!(ev, Event::Start(_)) {
                    if name.0 == DAV && name.1 == "href" {
                        href.clear();
                    }
                    stack.push(name);
                }
            }
            Event::End(_) => {
                if let Some(top) = stack.pop() {
                    if top.0 == DAV && top.1 == "href" && stack.len() == 1 {
                        out.hrefs.push(href.trim().to_string());
                    }
                }
            }
            Event::Text(ref t) => {
                if stack.last().is_some_and(|n| n.0 == DAV && n.1 == "href") {
                    href.push_str(t.as_ref());
                }
            }
            Event::CData(ref t) => {
                if stack.last().is_some_and(|n| n.0 == DAV && n.1 == "href") {
                    href.push_str(t.as_ref());
                }
            }
            Event::GeneralRef(ref r) => {
                if stack.last().is_some_and(|n| n.0 == DAV && n.1 == "href") {
                    href.push_str(&entity(r.as_ref()));
                }
            }
            Event::Eof => break,
            _ => {}
        }
    }
    Ok(out)
}

// ---------- XML out ----------

fn esc(s: &str) -> String {
    s.replace('&', "&amp;").replace('<', "&lt;").replace('>', "&gt;").replace('"', "&quot;")
}

fn prefix(ns: &str) -> Option<&'static str> {
    match ns {
        DAV => Some("D"),
        CARD => Some("C"),
        CS => Some("CS"),
        _ => None,
    }
}

fn element(name: &QName, inner: &str) -> String {
    let (open, close) = match prefix(&name.0) {
        Some(p) => (format!("{p}:{}", name.1), format!("{p}:{}", name.1)),
        None => (format!("X:{} xmlns:X=\"{}\"", name.1, esc(&name.0)), format!("X:{}", name.1)),
    };
    if inner.is_empty() { format!("<{open}/>") } else { format!("<{open}>{inner}</{close}>") }
}

fn q(ns: &str, local: &str) -> QName {
    (ns.to_string(), local.to_string())
}

/// Every property a resource has, with its value as XML.
fn props_of(res: &Res, books: &[Book]) -> Vec<(QName, String)> {
    let href = |p: &str| format!("<D:href>{}</D:href>", esc(p));
    let privileges = "<D:privilege><D:read/></D:privilege><D:privilege><D:read-current-user-privilege-set/></D:privilege>".to_string();
    let mut p = vec![
        (q(DAV, "current-user-principal"), href("/principal/")),
        (q(DAV, "current-user-privilege-set"), privileges),
    ];
    match res {
        Res::Root => {
            p.push((q(DAV, "resourcetype"), "<D:collection/>".into()));
            p.push((q(DAV, "displayname"), "Mosaiq Studio".into()));
            p.push((q(CARD, "addressbook-home-set"), href("/books/")));
            p.push((q(DAV, "principal-collection-set"), href("/principal/")));
        }
        Res::Principal => {
            p.push((q(DAV, "resourcetype"), "<D:principal/>".into()));
            p.push((q(DAV, "displayname"), "Mosaiq Studio".into()));
            p.push((q(DAV, "principal-URL"), href("/principal/")));
            p.push((q(CARD, "addressbook-home-set"), href("/books/")));
            p.push((q(DAV, "principal-collection-set"), href("/principal/")));
        }
        Res::Home => {
            p.push((q(DAV, "resourcetype"), "<D:collection/>".into()));
            p.push((q(DAV, "displayname"), "Mosaiq Studio".into()));
            p.push((q(DAV, "owner"), href("/principal/")));
        }
        Res::Book(b) => {
            let book = books.iter().find(|x| &x.slug == b).expect("checked");
            let ctag = book.ctag();
            p.push((q(DAV, "resourcetype"), "<D:collection/><C:addressbook/>".into()));
            p.push((q(DAV, "displayname"), esc(&book.name)));
            p.push((q(CARD, "addressbook-description"), esc(&book.description)));
            p.push((q(DAV, "owner"), href("/principal/")));
            p.push((q(CS, "getctag"), ctag.clone()));
            p.push((q(DAV, "getetag"), format!("\"{ctag}\"")));
            p.push((
                q(DAV, "supported-report-set"),
                "<D:supported-report><D:report><C:addressbook-multiget/></D:report></D:supported-report><D:supported-report><D:report><C:addressbook-query/></D:report></D:supported-report>".into(),
            ));
            p.push((
                q(CARD, "supported-address-data"),
                "<C:address-data-type content-type=\"text/vcard\" version=\"3.0\"/><C:address-data-type content-type=\"text/vcard\" version=\"4.0\"/>".into(),
            ));
            p.push((q(CARD, "max-resource-size"), "1048576".into()));
        }
        Res::Card(b, u) => {
            let card = books.iter().find(|x| &x.slug == b).and_then(|x| x.card(u)).expect("checked");
            p.push((q(DAV, "resourcetype"), String::new()));
            p.push((q(DAV, "getetag"), esc(&card.etag())));
            p.push((q(DAV, "getcontenttype"), "text/vcard; charset=utf-8".into()));
        }
    }
    p
}

fn response(href: &str, found: &[(QName, String)], missing: &[QName]) -> String {
    let mut out = format!("<D:response><D:href>{}</D:href>", esc(href));
    if !found.is_empty() {
        out += "<D:propstat><D:prop>";
        for (n, v) in found {
            out += &element(n, v);
        }
        out += "</D:prop><D:status>HTTP/1.1 200 OK</D:status></D:propstat>";
    }
    if !missing.is_empty() {
        out += "<D:propstat><D:prop>";
        for n in missing {
            out += &element(n, "");
        }
        out += "</D:prop><D:status>HTTP/1.1 404 Not Found</D:status></D:propstat>";
    }
    out + "</D:response>"
}

fn multistatus(responses: String) -> Resp {
    Resp::xml(
        207,
        format!(
            "<?xml version=\"1.0\" encoding=\"utf-8\"?>\n<D:multistatus xmlns:D=\"DAV:\" xmlns:C=\"{CARD}\" xmlns:CS=\"{CS}\">{responses}</D:multistatus>\n"
        ),
    )
}

/// The asked-for properties of a resource, split into those it has and those it doesn't.
fn pick(res: &Res, books: &[Book], body: &Body) -> String {
    let all = props_of(res, books);
    if body.propname {
        let names: Vec<(QName, String)> = all.into_iter().map(|(n, _)| (n, String::new())).collect();
        return response(&href_of(res), &names, &[]);
    }
    if body.allprop || body.props.is_empty() {
        return response(&href_of(res), &all, &[]);
    }
    let mut found = Vec::new();
    let mut missing = Vec::new();
    for want in &body.props {
        match all.iter().find(|(n, _)| n == want) {
            Some(x) => found.push(x.clone()),
            None => missing.push(want.clone()),
        }
    }
    response(&href_of(res), &found, &missing)
}

fn propfind(res: &Res, books: &[Book], req: &Req) -> Resp {
    let body = if req.body.trim().is_empty() { Ok(Body { allprop: true, ..Default::default() }) } else { parse(req.body) };
    let Ok(body) = body else { return Resp::text(400, "The request couldn't be read.") };
    let deep = req.depth.map(|d| d.trim() != "0").unwrap_or(true);
    let mut out = pick(res, books, &body);
    if deep {
        let children: Vec<Res> = match res {
            Res::Root => vec![Res::Principal, Res::Home],
            Res::Home => books.iter().map(|b| Res::Book(b.slug.clone())).collect(),
            Res::Book(b) => books.iter().find(|x| &x.slug == b).map(|x| x.cards.iter().map(|c| Res::Card(b.clone(), c.uid.clone())).collect()).unwrap_or_default(),
            _ => vec![],
        };
        for c in &children {
            out += &pick(c, books, &body);
        }
    }
    multistatus(out)
}

/// A card with the asked-for properties, `address-data` among them.
fn card_response(book: &Book, card: &Card, body: &Body) -> String {
    let res = Res::Card(book.slug.clone(), card.uid.clone());
    let all = props_of(&res, std::slice::from_ref(book));
    let mut found = Vec::new();
    let mut missing = Vec::new();
    let wanted: Vec<QName> = if body.props.is_empty() { vec![q(DAV, "getetag"), q(CARD, "address-data")] } else { body.props.clone() };
    for want in &wanted {
        if want.0 == CARD && want.1 == "address-data" {
            found.push((want.clone(), esc(&card.render(if body.version4 { 4 } else { 3 }))));
        } else if let Some(x) = all.iter().find(|(n, _)| n == want) {
            found.push(x.clone());
        } else {
            missing.push(want.clone());
        }
    }
    response(&href_of(&res), &found, &missing)
}

fn report(res: &Res, books: &[Book], req: &Req) -> Resp {
    let Ok(body) = parse(req.body) else { return Resp::text(400, "The request couldn't be read.") };
    let kind = body.root.clone().map(|r| r.1).unwrap_or_default();
    let book = match res {
        Res::Book(b) | Res::Card(b, _) => books.iter().find(|x| &x.slug == b),
        _ => None,
    };
    match kind.as_str() {
        "addressbook-multiget" => {
            let mut out = String::new();
            for h in &body.hrefs {
                let path = path_of(h);
                let found = match route(&path) {
                    Some(Res::Card(b, u)) => books.iter().find(|x| x.slug == b).and_then(|bk| bk.card(&u).map(|c| (bk, c))),
                    _ => None,
                };
                match found {
                    Some((bk, c)) => out += &card_response(bk, c, &body),
                    None => out += &format!("<D:response><D:href>{}</D:href><D:status>HTTP/1.1 404 Not Found</D:status></D:response>", esc(h)),
                }
            }
            multistatus(out)
        }
        "addressbook-query" => {
            let Some(book) = book else { return Resp::text(403, "Ask an address book.") };
            let cards: Vec<&Card> = match res {
                Res::Card(_, u) => book.card(u).into_iter().collect(),
                _ => book.cards.iter().collect(),
            };
            multistatus(cards.iter().map(|c| card_response(book, c, &body)).collect())
        }
        _ => Resp::xml(403, "<?xml version=\"1.0\" encoding=\"utf-8\"?>\n<D:error xmlns:D=\"DAV:\"><D:supported-report/></D:error>\n".into()),
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::model::{Contact, MailList};

    fn lib() -> Library {
        Library {
            version: 1,
            contacts: vec![
                Contact { id: "0f8fad5b-d9cb-469f-a165-70867728950e".into(), email: "anna@x.de".into(), name: "Anna Müller".into(), ..Default::default() },
                Contact { id: "b".into(), email: "ben@x.de".into(), name: "Ben & Co <B>".into(), ..Default::default() },
            ],
            lists: vec![
                MailList { id: "11111111-1111-4111-8111-111111111111".into(), name: "Team".into(), description: "Alle".into(), members: vec!["0f8fad5b-d9cb-469f-a165-70867728950e".into(), "b".into()], ..Default::default() },
                MailList { id: "22222222-2222-4222-8222-222222222222".into(), name: "Vorstand".into(), members: vec!["b".into()], ..Default::default() },
            ],
            blocked: vec![],
            ..Default::default()
        }
    }

    fn config() -> Config {
        Config { enabled: true, port: DEFAULT_PORT, password: "pw".into(), per_list: true }
    }

    fn basic(user: &str, pass: &str) -> String {
        format!("Basic {}", crate::codec::base64_encode(format!("{user}:{pass}").as_bytes()))
    }

    fn ask(method: &str, url: &str, depth: Option<&str>, body: &str, agent: &str) -> Resp {
        let auth = basic("mosaiq", "pw");
        let req = Req { method, url, host: Some("127.0.0.1:37455"), auth: Some(&auth), depth, accept: None, agent, body };
        handle(&req, &lib(), &config())
    }

    #[test]
    fn needs_this_pc_and_the_password() {
        let auth = basic("x", "pw");
        let mut req = Req { method: "PROPFIND", url: "/", host: Some("evil.example:37455"), auth: Some(&auth), depth: None, accept: None, agent: "", body: "" };
        assert_eq!(handle(&req, &lib(), &config()).status, 421);
        req.host = Some("localhost:37455");
        assert_eq!(handle(&req, &lib(), &config()).status, 207);
        let wrong = basic("mosaiq", "nope");
        req.auth = Some(&wrong);
        let r = handle(&req, &lib(), &config());
        assert_eq!(r.status, 401);
        assert!(r.headers.iter().any(|(k, _)| *k == "WWW-Authenticate"));
        req.auth = None;
        assert_eq!(handle(&req, &lib(), &config()).status, 401);
        // Never with an empty password.
        let mut c = config();
        c.password.clear();
        let empty = basic("mosaiq", "");
        req.auth = Some(&empty);
        assert_eq!(handle(&req, &lib(), &c).status, 401);
    }

    #[test]
    fn discovery_leads_to_the_books() {
        let body = r#"<?xml version="1.0"?><d:propfind xmlns:d="DAV:" xmlns:card="urn:ietf:params:xml:ns:carddav"><d:prop><d:current-user-principal/><card:addressbook-home-set/><d:foo/></d:prop></d:propfind>"#;
        let r = ask("PROPFIND", "/.well-known/carddav", Some("0"), body, "");
        assert_eq!(r.status, 207);
        assert!(r.body.contains("<D:current-user-principal><D:href>/principal/</D:href></D:current-user-principal>"), "{}", r.body);
        assert!(r.body.contains("<C:addressbook-home-set><D:href>/books/</D:href></C:addressbook-home-set>"));
        assert!(r.body.contains("<D:foo/></D:prop><D:status>HTTP/1.1 404 Not Found"));
        let r = ask("PROPFIND", "/books/", Some("1"), r#"<propfind xmlns="DAV:"><prop><resourcetype/><displayname/></prop></propfind>"#, "");
        assert!(r.body.contains("<D:href>/books/all/</D:href><D:propstat><D:prop><D:resourcetype><D:collection/><C:addressbook/></D:resourcetype><D:displayname>Mosaiq Studio</D:displayname>"), "{}", r.body);
        assert!(r.body.contains("<D:displayname>Vorstand</D:displayname>"));
        assert_eq!(r.body.matches("<D:response>").count(), 4);
    }

    #[test]
    fn lists_cards_with_etags_and_groups_except_for_thunderbird() {
        let body = r#"<propfind xmlns="DAV:" xmlns:cs="http://calendarserver.org/ns/"><prop><getetag/><cs:getctag/></prop></propfind>"#;
        let r = ask("PROPFIND", "/books/all/", Some("1"), body, "DAVx5/4.4");
        assert_eq!(r.body.matches("<D:response>").count(), 1 + 2 + 2, "{}", r.body);
        assert!(r.body.contains("<CS:getctag>"));
        let tb = ask("PROPFIND", "/books/all/", Some("1"), body, "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:140.0) Gecko/20100101 Thunderbird/140.0");
        assert_eq!(tb.body.matches("<D:response>").count(), 1 + 2, "{}", tb.body);
        let ctag = |s: &str| s.split("<CS:getctag>").nth(1).unwrap().split('<').next().unwrap().to_string();
        assert_ne!(ctag(&r.body), ctag(&tb.body));
    }

    #[test]
    fn multiget_returns_vcards_in_the_asked_version() {
        let group = format!("/books/all/{}.vcf", uid("11111111-1111-4111-8111-111111111111"));
        let body = format!(
            r#"<C:addressbook-multiget xmlns:D="DAV:" xmlns:C="urn:ietf:params:xml:ns:carddav"><D:prop><D:getetag/><C:address-data content-type="text/vcard" version="4.0"/></D:prop><D:href>http://127.0.0.1:37455{group}</D:href><D:href>/books/all/0f8fad5b-d9cb-469f-a165-70867728950e.vcf</D:href><D:href>/books/all/gone.vcf</D:href></C:addressbook-multiget>"#
        );
        let r = ask("REPORT", "/books/all/", None, &body, "");
        assert_eq!(r.status, 207);
        assert!(r.body.contains("KIND:group"), "{}", r.body);
        assert!(r.body.contains("MEMBER:urn:uuid:0f8fad5b-d9cb-469f-a165-70867728950e"));
        assert!(r.body.contains("FN:Anna Müller"));
        assert!(r.body.contains("<D:href>/books/all/gone.vcf</D:href><D:status>HTTP/1.1 404"));
        // vCard 3 by default, with Apple's group form; names escaped in XML.
        let body3 = body.replace(" version=\"4.0\"", "");
        let r3 = ask("REPORT", "/books/all/", None, &body3, "");
        assert!(r3.body.contains("X-ADDRESSBOOKSERVER-KIND:group"));
        let ben = ask("REPORT", "/books/all/", None, r#"<C:addressbook-query xmlns:D="DAV:" xmlns:C="urn:ietf:params:xml:ns:carddav"><D:prop><C:address-data/></D:prop></C:addressbook-query>"#, "");
        assert!(ben.body.contains("FN:Ben &amp; Co &lt;B&gt;"), "{}", ben.body);
        assert_eq!(ben.body.matches("<D:response>").count(), 4);
    }

    #[test]
    fn one_book_per_list_and_get_and_read_only() {
        let book = format!("/books/list-{}/", uid("22222222-2222-4222-8222-222222222222"));
        let r = ask("PROPFIND", &book, Some("1"), "", "");
        assert_eq!(r.body.matches("<D:response>").count(), 2, "{}", r.body);
        let card = r.body.split("<D:href>").map(|h| h.split('<').next().unwrap()).find(|h| h.ends_with(".vcf")).unwrap().to_string();
        let g = ask("GET", &card, None, "", "");
        assert_eq!(g.status, 200);
        assert!(g.body.starts_with("BEGIN:VCARD\r\nVERSION:3.0"));
        assert!(g.body.contains("CATEGORIES:Team,Vorstand"));
        assert!(g.headers.iter().any(|(k, _)| *k == "ETag"));
        assert_eq!(ask("PUT", &card, None, "BEGIN:VCARD", "").status, 403);
        assert_eq!(ask("DELETE", &card, None, "", "").status, 403);
        assert_eq!(ask("PUT", "/books/all/new.vcf", None, "BEGIN:VCARD", "").status, 403, "a new card is refused as read-only, not as missing");
        assert_eq!(ask("GET", "/books/list-nothere/", None, "", "").status, 404);
        assert_eq!(ask("REPORT", "/books/all/", None, r#"<D:sync-collection xmlns:D="DAV:"><D:sync-token/></D:sync-collection>"#, "").status, 403);
    }

    #[test]
    fn etags_follow_changes() {
        let body = r#"<propfind xmlns="DAV:"><prop><getetag/></prop></propfind>"#;
        let books1 = books(&lib(), false, true);
        let mut l = lib();
        l.contacts[1].name = "Ben Neu".into();
        let books2 = books(&l, false, true);
        assert_ne!(books1[0].ctag(), books2[0].ctag());
        let anna = |b: &Vec<Book>| b[0].card("0f8fad5b-d9cb-469f-a165-70867728950e").unwrap().etag();
        assert_eq!(anna(&books1), anna(&books2));
        let _ = body;
    }

    #[test]
    fn names_the_client() {
        assert_eq!(client_name("Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:140.0) Gecko/20100101 Thunderbird/140.0"), "Thunderbird");
        assert_eq!(client_name("eM Client/10.1"), "eM Client");
        assert_eq!(client_name("curl/8.0"), "curl");
    }

    #[test]
    fn server_answers_on_localhost() {
        let dir = tempfile::tempdir().unwrap();
        let library = Arc::new(Mutex::new(lib()));
        let library_handle = library.clone();
        let dav = Carddav::new(dir.path().to_path_buf(), library);
        let status = dav.configure(true, 0, false);
        assert!(status.is_err(), "port 0 is refused");
        // A free port.
        let port = std::net::TcpListener::bind("127.0.0.1:0").unwrap().local_addr().unwrap().port();
        let s = dav.configure(true, port, false).unwrap();
        assert!(s.running, "{:?}", s.error);
        assert_eq!(s.people, 2);
        assert_eq!(s.password.len(), 23);
        use std::io::Write;
        let mut c = std::net::TcpStream::connect(("127.0.0.1", port)).unwrap();
        let auth = basic("mosaiq", &s.password);
        write!(c, "PROPFIND /books/all/ HTTP/1.1\r\nHost: 127.0.0.1:{port}\r\nAuthorization: {auth}\r\nDepth: 1\r\nUser-Agent: test/1\r\nContent-Length: 0\r\nConnection: close\r\n\r\n").unwrap();
        let mut text = String::new();
        c.read_to_string(&mut text).unwrap();
        assert!(text.starts_with("HTTP/1.1 207"), "{text}");
        assert!(text.contains("/books/all/0f8fad5b-d9cb-469f-a165-70867728950e.vcf"));
        assert_eq!(dav.status().last_client.as_deref(), Some("test"));
        // A save in the app changes the shared library: the next answer has the new name and a new ctag.
        let ask_book = |pw: &str| {
            let mut c = std::net::TcpStream::connect(("127.0.0.1", port)).unwrap();
            let auth = basic("mosaiq", pw);
            let body = r#"<propfind xmlns="DAV:" xmlns:cs="http://calendarserver.org/ns/"><prop><cs:getctag/></prop></propfind>"#;
            write!(c, "PROPFIND /books/all/ HTTP/1.1\r\nHost: localhost:{port}\r\nAuthorization: {auth}\r\nDepth: 0\r\nContent-Length: {}\r\nConnection: close\r\n\r\n{body}", body.len()).unwrap();
            let mut text = String::new();
            c.read_to_string(&mut text).unwrap();
            text.split("<CS:getctag>").nth(1).unwrap().split('<').next().unwrap().to_string()
        };
        let before = ask_book(&s.password);
        library_handle.lock().unwrap().contacts[1].name = "Ben Neu".into();
        assert_ne!(before, ask_book(&s.password));
        // Restarting on the same port works; then off.
        let s = dav.configure(true, port, true).unwrap();
        assert!(s.running && s.per_list && s.books == 3, "{s:?}");
        dav.stop();
        assert!(dav.configure(true, port, true).unwrap().running, "started again on the port it just let go of");
        let s = dav.configure(false, port, false).unwrap();
        assert!(!s.running);
        std::thread::sleep(std::time::Duration::from_millis(300));
        assert!(std::net::TcpStream::connect(("127.0.0.1", port)).is_err());
        // Remembered.
        let again = Carddav::new(dir.path().to_path_buf(), Arc::new(Mutex::new(lib())));
        assert_eq!(again.status().port, port);
    }
}
