# Changelog

## 1.0.1 — 2026-12-02

Outlook sync works.

### Fixed
- **Syncing with Outlook** failed every time with an error about an "unexpected token". Your lists now
  arrive in Outlook as contact groups in the "Mosaiq Studio" contacts folder, as intended; nothing else
  needs to be done after updating.

## 1.0.0 — 2026-12-02

The first release: mail distribution lists for Outlook, Thunderbird and every other mail app.

### Added
- **Lists**: name them, colour-tag them, describe them; duplicate, rename and delete. Sort by name, size or
  last change, and find one by typing.
- **Add addresses in any form**: type or paste `anna@firma.de`, `Anna Schmidt <anna@firma.de>`,
  `"Müller, Ben" <ben@firma.de>`, rows from Excel or a whole email. Names are kept, duplicates skipped,
  invalid addresses marked, and typos like `gmial.com` come with a one-click fix.
- **Edit in place**, remove one or many, copy or move them to another list. **Undo and redo** for every
  change (`Ctrl+Z`, `Ctrl+Y`).
- **All contacts**: everyone once, with the lists they're in; a change there changes every list.
- **Import** from Excel, OpenDocument, CSV, vCard, LDIF and text, or drop a file on the window: the columns
  are found automatically, with a preview, into a new list, an existing one, or one list per value of a
  column.
- **Outlook** (classic): every list as a contact group in the "Mosaiq Studio" contacts folder, kept up to
  date after every change.
- **Thunderbird**: a read-only "Mosaiq Studio" address book with one mailing list per list, in the profiles
  you choose.
- **Exports** for Gmail and Google Contacts, Apple Mail and iCloud, the new Outlook and Outlook.com,
  eM Client, Mailbird and others (vCard 3.0 / 4.0, CSV, LDIF), and Excel.
- **Write an email** to a list in one click (Bcc or To), or copy all addresses.
- English, German, French and Spanish; dark and light themes; accent colours; keyboard shortcuts (`F1`).
- Updates from GitHub, with what's new shown before installing.
