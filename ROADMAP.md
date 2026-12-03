# Mosaiq Studio — Roadmap

Mail distribution lists, made easy: gather addresses into named lists, bring them in from Excel, and have
them show up as contact groups in Outlook, Thunderbird and other mail apps.
Built with Tauri 2, Rust and React, in the Graphiq design language of Inq, Logiq and Tasq Studio.
`[x]` = done, `[ ]` = to do. Work top to bottom: each milestone builds on the one before it.

**Ground rules for every milestone**

- **Your addresses stay yours.** Everything is stored on this PC (`%APPDATA%\com.volti.mosaiq-studio`).
  Nothing is uploaded; the only thing that goes online is the update check.
- **Never lose a list.** Every change can be undone (`Ctrl+Z`); the library is written atomically and the
  previous copy is kept as a backup; deleting asks first or offers Undo.
- **Only touch what's ours.** In Outlook, Mosaiq Studio writes into its own contacts folder; in Thunderbird
  into its own address book. Your existing contacts and groups are never changed.
- **Every word in thirteen languages.** English, German, French, Spanish, Italian, Dutch, Polish, Czech,
  Hungarian, Swedish, Russian, Portuguese and Brazilian Portuguese, with the manual in each; a test fails
  if a string or a chapter is missing.

---

## v1.0 — Lists, import and mail apps

### Lists and addresses
- [x] Create, rename, describe and colour-tag lists; duplicate, delete (with Undo)
- [x] Lists sidebar with search and member counts; sort by name, size or last change
- [x] Add addresses by typing or pasting anything: `anna@firma.de`, `Ben Müller <ben@firma.de>`,
      whole columns from Excel, text from an email; names are kept, duplicates skipped
- [x] Inline editing of name and address; invalid addresses and duplicates flagged
- [x] Delete one, several or all selected addresses (with Undo); copy or move them to another list
- [x] One address book underneath: a person in several lists is one contact, so a corrected name or
      address changes everywhere
- [x] **All contacts** page: every address with the lists it's in, edit or remove it everywhere
- [x] Undo / redo for every change (`Ctrl+Z`, `Ctrl+Y`)
- [x] Fast with large lists: virtualised table, smooth with 10,000+ addresses

**Measured (v1.0, browser preview):** a list of 20,000 addresses redraws in about 13 ms per scroll step
and 9 ms per keystroke in the add field; pasting 10,000 addresses at once parses in under 0.2 s.

### Import
- [x] Excel (`.xlsx`, `.xlsm`, `.xls`, `.xlsb`), OpenDocument (`.ods`), CSV / TSV (any delimiter,
      UTF-8 or Windows encoding), vCard (`.vcf`), LDIF (`.ldif`), plain text
- [x] Import dialog: choose the sheet, header row, which column holds the address and which the name
      (guessed automatically), preview with invalid rows marked
- [x] Into a new list, an existing list, or **one list per value** of a column (e.g. "Department")
- [x] Drag and drop files onto the window
- [x] Lists in vCard and LDIF files (from Thunderbird, Apple Contacts…) come in as lists

### Mail apps
- [x] **Outlook (classic, Windows)**: people become contacts and lists contact groups in a "Mosaiq Studio"
      contacts folder that Outlook shows as an address book; groups updated in place, only changed lists
      rewritten, large lists split into parts; on Exchange / Microsoft 365 also visible in the new Outlook
- [x] **Thunderbird**: a "Mosaiq Studio" address book with one mailing list per list, in every profile you
      choose; read-only there, so edits happen in one place
- [x] Automatic sync after every change (per app, can be turned off), or Sync now
- [x] Remove everything Mosaiq Studio added, per app
- [x] **Every other mail app**: export to Excel, CSV, Google Contacts CSV (Gmail labels), vCard 3 / 4 with
      groups (Apple Mail, eM Client, Mailbird…), LDIF
- [x] Write an email to a list: opens your mail app with everyone in To or Bcc; or copy all addresses
      (separated by `;` for Outlook or `,` for others)

### App
- [x] Own title bar (icon, name, minimise / maximise / close), Graphite (dark) and Porcelain (light) themes,
      accent colours
- [x] English, German, French, Spanish (follows Windows, or chosen in Settings)
- [x] Update popup when a new version is out (release notes, Update now / Later / Skip this version),
      signed updates from GitHub Releases
- [x] Keyboard shortcuts (`F1` lists them)
- [x] Installer (NSIS), GitHub release with automatic updates

## v1.1 — Bring existing lists in
- [x] Import contact groups from Outlook (every account and contacts folder; Exchange users by their SMTP
      address, groups inside groups opened up)
- [x] Import mailing lists from Thunderbird address books (every profile and book, read from a copy)
- [x] Merge two lists; compare two lists: only in A, only in B, in both, as a new list
- [x] Blocklist: addresses or whole domains (@example.com) that never go into any list (unsubscribed)

## v1.2 — More control in Outlook
- [x] Option to put the contact groups in the main Contacts folder, so the new Outlook also lists them under
      "Your contact lists" (people stay in the Mosaiq Studio folder)
- [x] Choose the Outlook account / data file the groups go into (switching takes them out of the old one)
- [x] Optionally write into the main Contacts folder instead of a separate one (your own contacts are used
      instead of adding the same person twice); switching layouts moves the items instead of recreating them
- [x] Sync the groups' notes (description) and categories (one per list, in its colour, on the group and
      its people)

## v1.3 — Live sync for every app (CardDAV)
- [x] Built-in CardDAV server on this PC (127.0.0.1 only, password, read-only) with one address book:
      Thunderbird, eM Client, Evolution and Outlook with CalDav Synchronizer subscribe once and see changes
      live, without a restart
- [x] Groups as vCard 4 `KIND:group`, with Apple's group extension (vCard 3.0) where needed
- [x] One address book per list as well, for apps without group support (Thunderbird's CardDAV)

## v1.4 — Smarter lists
- [x] Smart lists: everyone in any or all of some lists, without the people in others, and only those whose
      company, department, domain… match; kept up to date with every change, and synced like any list
- [x] Custom fields (company, department, phone, notes): edited per person, picked up on import, searched,
      filtered by, and carried into every export, Outlook, Thunderbird and the live address book
- [x] History of each list: who was added or removed, and when; go back to any earlier state (people who
      left every list since come back as they were)
- [x] Check addresses: typo suggestions (`gmial.com`, `.con`), and whether each domain exists and takes
      mail (MX lookup; only the domain names leave the PC, and only when you ask)

## v1.5 — Settings, languages and manual
- [x] Settings laid out as in Logiq Studio (sections, search, theme cards) with more options: window size,
      less motion, list order, opening the last list, typo marks, an email subject, a sync delay, failed-sync
      notices, dates in export names, and resetting everything
- [x] Italian, Dutch, Polish, Czech, Hungarian, Swedish, Russian, Portuguese and Brazilian Portuguese
- [x] A manual inside the app (F1) in every language, with chapters and a search
- [x] A pass through every page, menu and dialog for layout bugs (narrow windows, long words, light theme)

## v1.6 — Cloud mail
- [ ] Gmail / Google Contacts: labels through the Google People API (sign in once)
- [ ] Outlook.com / Microsoft 365 contacts through Microsoft Graph (contact folders)
      (needs a sign-in app registered with Google and Microsoft; Google also verifies apps that read contacts)

## Later
- [ ] macOS and Linux builds (Thunderbird sync already works there)
- [ ] Shared lists through a folder (OneDrive, Dropbox, network drive) with change merging
- [x] More languages (see v1.5)
