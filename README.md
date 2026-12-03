# Mosaiq Studio

**Mail distribution lists, made easy.** Gather addresses into named lists, bring them in from Excel, and
use them in Outlook, Thunderbird and every other mail app. Built with Tauri 2, Rust and React.

[![CI](https://github.com/Voltiq/Mosaiq-Studio/actions/workflows/ci.yml/badge.svg)](https://github.com/Voltiq/Mosaiq-Studio/actions/workflows/ci.yml)
[![Latest release](https://img.shields.io/github/v/release/Voltiq/Mosaiq-Studio)](https://github.com/Voltiq/Mosaiq-Studio/releases/latest)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

## Download

Get **`Mosaiq.Studio_<version>_x64-setup.exe`** from the [latest release](https://github.com/Voltiq/Mosaiq-Studio/releases/latest)
and double-click it. It installs for your account only (no administrator rights) and keeps itself up to
date.

Windows 10 or 11, 64-bit. The installer isn't code-signed yet, so the first time SmartScreen says "Windows
protected your PC": choose **More info › Run anyway**.

## What it does

- **Lists in seconds**: name a list, then type or paste addresses into it in any form:
  `anna@firma.de, ben@firma.de`, `Anna Schmidt <anna@firma.de>`, `"Müller, Ben" <ben@firma.de>`,
  `carl@firma.de (Carl Lang)`, rows copied from Excel, or a whole email full of addresses. Names are kept,
  duplicates skipped, typos like `gmial.com` pointed out with a one-click fix, and invalid addresses marked.
- **Easy to change**: edit a name or address in place (double-click or `F2`), remove one or many with
  `Del`, copy or move them to another list, colour-tag, rename, duplicate and delete lists. Every change
  can be undone with `Ctrl+Z`.
- **One address book underneath**: someone in five lists is one contact, so a corrected address changes in
  all five. **All contacts** shows everyone once, with the lists they're in.
- **Import from Excel** (`.xlsx`, `.xlsm`, `.xls`, `.xlsb`), OpenDocument (`.ods`), CSV in any delimiter
  and encoding, vCard, LDIF and plain text, or simply drop the file on the window. Mosaiq Studio finds the
  sheet, the header row and the columns for address, first and last name by itself; you see a preview
  before anything is imported. Import into a new list, an existing one, or **one list per value of a
  column** ("Department", "Group"…), and vCard groups or LDIF mailing lists come in as lists.
- **Bring existing lists in**: import the contact groups you already have in Outlook (every account and
  folder) or the mailing lists in Thunderbird's address books, and pick which ones become lists.
- **Merge and compare**: merge one list into another, or see who is only in one of two lists, or in both,
  and make a new list of them.
- **Unsubscribed**: block an address or a whole domain once, and it leaves every list and is left out of
  every future paste and import.
- **Outlook**: each person becomes a contact and each list a contact group in a "Mosaiq Studio" contacts
  folder, which Outlook also shows as an address book. Type the list's name in *To* and Outlook fills in
  everyone. Under Mail apps you choose the account, whether the groups (or everything) go into your main
  Contacts folder instead, and whether each list becomes a category in its colour. Written through the
  classic Outlook on Windows; on an Exchange / Microsoft 365 mailbox the
  groups and people also appear in the new Outlook and Outlook on the web. Only that folder is ever
  touched; groups are updated in place, only lists that changed are written again, and lists too large
  for one contact group are split into parts.
- **Thunderbird**: a "Mosaiq Studio" address book with one mailing list per list, in the profiles you
  choose. It is read-only in Thunderbird, so your lists are only edited in one place.
- **Smart lists** that fill themselves from other lists and from people's details ("everyone in Customers
  or Newsletter, not in Partners, whose company is Nordwind"), kept up to date with every change.
- **Company, department, phone and notes** for each person, from imports or typed in; searchable, filterable
  and part of every export and mail app.
- **History** of every list: who joined and left, and when; go back to any earlier state.
- **Check addresses** before a mailing: typos like `gmial.com` with one-click fixes, and domains that don't
  exist or take no mail (DNS lookup of the domain names only, on request).
- **Live address book (CardDAV)** for Thunderbird, eM Client, Evolution, and Outlook with CalDav
  Synchronizer: add it once, and every change reaches the app by itself, lists included as contact groups.
- **Kept up to date by themselves**: switch an app on under **Mail apps**, and every change is synced a few
  seconds later.
- **Every other mail app**: export for Gmail / Google Contacts (each list becomes a label), Apple Mail and
  iCloud, eM Client, Mailbird and others (vCard 3.0 or 4.0 with groups), the new Outlook and Outlook.com
  (CSV with categories), Thunderbird elsewhere (LDIF), or Excel (one sheet per list).
- **Write to a list** in one click: your mail app opens with everyone in *Bcc* (or *To*), or copy all
  addresses separated the way your app expects.
- **Thirteen languages**: English, Deutsch, Español, Français, Italiano, Nederlands, Polski, Čeština, Magyar,
  Svenska, Русский, Português and Português (Brasil), following Windows or your choice in Settings.
- **A manual inside the app** (`F1`) in every language, with a search; the same text is in
  [docs/manual](docs/manual/en.md).
- **Settings to make it yours**: theme, accent colour, window size, less motion, list order, the subject of
  new emails, how quickly the mail apps follow, and more.

Your lists stay on your PC (`%APPDATA%\com.volti.mosaiq-studio`), saved on every change, with the previous
version and a daily copy for two weeks kept as backups. The only network request is the update check
against this repository's releases (and, when you check addresses, a DNS lookup of their domain names); the live address book, when you switch it on, listens on this PC only
(127.0.0.1) and asks for a password.

### How the mail apps are reached

- **Outlook**: through Outlook's own object model (the way add-ins work), from a small PowerShell script
  that ships inside the app. Outlook doesn't have to be open. Depending on your antivirus, Outlook may ask
  once whether another program may access it: choose *Allow*. The **new Outlook for Windows** offers no such
  interface to other apps, but with an Exchange or Microsoft 365 mailbox it shows what the classic Outlook
  wrote: the people under *People › Mosaiq Studio*, and the lists when you type their name in *To*. (It lists
  only contact lists from the main Contacts folder under *Your contact lists*.) Without the classic Outlook,
  use the CSV export.
- **Thunderbird**: its address books are SQLite files in the profile folder. Mosaiq Studio writes its own
  file, `mosaiq-studio.sqlite`, and registers it in the profile's `user.js`. Thunderbird keeps address books
  in memory, so changes made while it's open show after its next start. **Remove** under Mail apps takes
  it out again (with Thunderbird closed).

- **Live address book**: a small CardDAV server inside the app (RFC 6352), on `http://127.0.0.1:37455/`
  by default. Mail apps find the address books through `/.well-known/carddav`, and notice changes through
  each card's ETag and the book's CTag. It answers only requests addressed to this PC (so web pages can't
  reach it) with the password shown in the app, and refuses every write. Mail apps keep their last copy
  while Mosaiq Studio is closed.

## Build it yourself

You need [Node.js](https://nodejs.org) 20 or later, [Rust](https://rustup.rs) (stable, MSVC) and the
[Tauri prerequisites for Windows](https://v2.tauri.app/start/prerequisites/) (WebView2 and the C++ build tools).

```bash
npm install
npm run tauri dev
```

To work on the interface without the Rust side, run `npm run dev` and open http://localhost:1420: a mock
backend with a few invented lists loads when the page isn't running inside Tauri (`?empty` starts with no
lists, `?update` shows the update popup).

```bash
npm run installer
```

Builds a per-user NSIS installer at `release\Mosaiq Studio Setup <version>.exe` and prints its SHA-256.
Update files are signed with `%USERPROFILE%\.tauri\mosaiq-studio.key` when it exists; otherwise they're
left out.

Tests:

```bash
npm test                    # interface: address parsing, lists, import mapping, every string translated
cd src-tauri && cargo test  # Rust: Excel/CSV/vCard/LDIF import, exports, Thunderbird's address book, CardDAV, storage
```

## Releasing

1. `node scripts/bump.mjs 1.2.3` sets the version in `package.json`, `src-tauri/Cargo.toml` and
   `src-tauri/tauri.conf.json` and refreshes `package-lock.json`. Add a section to [CHANGELOG.md](CHANGELOG.md):
   it becomes the release notes and what the update popup shows.
2. Commit, push `main`, then tag and push: `git tag v1.2.3 && git push origin v1.2.3`.
3. [The release workflow](.github/workflows/release.yml) builds the installer, signs the update files with the
   `TAURI_SIGNING_PRIVATE_KEY` secret, and publishes a GitHub release with `latest.json`, which installed
   copies check for updates.

## How it's put together

- `src-tauri/src/store.rs`: the library on disk, written atomically, with backups
- `src-tauri/src/import.rs`: spreadsheets (calamine), CSV, vCard and LDIF into tables
- `src-tauri/src/export.rs`: Excel, CSV, Google and Outlook CSV, vCard 3.0 / 4.0, LDIF
- `src-tauri/src/outlook.rs`, `outlook.ps1`: contact groups in Outlook through its object model
- `src-tauri/src/thunderbird.rs`: profiles, the SQLite address book and its registration
- `src/lib/address.ts`: finding addresses in pasted text, validating them, typo hints
- `src/lib/library.ts`: every change to the lists as a pure function; `store.ts`: undo, redo and saving
- `src/lib/importer.ts`: guessing the columns of an import; `sync.ts`: keeping the mail apps up to date
- `src/components/MemberTable.tsx`: the virtualized address table
- `src/lib/i18n.ts`, `de.ts`, `es.ts`, `fr.ts`: translation; the English text is the key, and `npm test`
  checks that every string has one in each language (`node scripts/i18n-wrap.mjs --keys` lists them)

[ROADMAP.md](ROADMAP.md) has what's done and what's next.

## License

[MIT](LICENSE)
