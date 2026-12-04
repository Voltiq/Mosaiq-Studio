# Changelog

## 1.5.6 — 2026-12-04

### Fixed
- All contacts › **Unsubscribed**: the text under the input field stuck to the left edge.

## 1.5.5 — 2026-12-04

### Fixed
- The **Remove from Outlook** dialog says what really happens: contact groups in your Contacts folder are
  deleted permanently, and only the “Mosaiq Studio” folder goes to Deleted Items.
- Spanish and Dutch: some newer texts used the formal form of address.

## 1.5.4 — 2026-12-04

### Fixed
- Syncing could crash Outlook (“The RPC server is unavailable”). 1.5.3 deleted old “Mosaiq Studio” folders
  from Deleted Items on every sync, and Outlook crashed on it. That cleanup is gone: Mosaiq Studio leaves
  those folders alone. If lists are still suggested twice, delete the old “Mosaiq Studio” folders in
  Outlook's Deleted Items yourself.
- **Remove from Outlook** moves the “Mosaiq Studio” folder to Deleted Items again, as its dialog says. In
  1.5.3 its contents were deleted permanently.

## 1.5.3 — 2026-12-03

Contact lists that open with their members in the new Outlook, Outlook on the web and Teams.

### Fixed
- In the new Outlook a list opened as an empty contact list. The new Outlook, Outlook on the web and Teams
  only use contact lists in the main Contacts folder, but the lists went into their own folder “Mosaiq
  Studio” by default. They now go into Contacts, with the people in “Mosaiq Studio”; if you had the own
  folder, the lists are moved over once (the same items, so nothing is suggested twice). The own folder is
  still there for classic Outlook, with a note on what it means.
- The new Outlook and Teams suggested a list several times, and showed people three times. Earlier
  versions left a copy of the “Mosaiq Studio” folder in Deleted Items when the lists were removed or moved
  to another account, and Exchange kept searching it. Those copies are now cleared for good (only folders
  that hold nothing but what Mosaiq Studio made), and removing or moving the lists no longer leaves one.

## 1.5.2 — 2026-12-03

Lists reach the new Outlook complete, and in every account if you like.

### Fixed
- A new list showed up in the new Outlook as an empty contact list. The new Outlook keeps showing the first
  version of a group it sees for a while, so a new list now goes to Outlook only once it has addresses and
  you have stopped changing it for a few seconds. A list without addresses gets no group at all.
- After choosing another account under **Account**, the lists were nowhere to be found when writing from
  your usual account: the new Outlook suggests only the lists of the account you write from. Now only the
  accounts you no longer chose lose the lists, and the panel says what your choice means.

### Added
- **All accounts** under **Account**: the lists go into every account set up in Outlook, so the new Outlook
  suggests them whichever account you write from. Shared mailboxes and extra data files are left out.
- The account list says which entries are shared mailboxes, data files, or accounts that keep their
  contacts on this PC only (like IMAP accounts), which the new Outlook can't see.

## 1.5.1 — 2026-12-03

The Mail apps page, rearranged so everything is easy to find.

### Changed
- **Mail apps** now works like the Lists page: Outlook, Thunderbird, the live address book and every other
  mail app on the left, each with its state at a glance (a green dot when it's on, red when a sync failed),
  and the chosen one on the right.
- Every app is laid out the same way: its switch and buttons at the top, a row of facts (where the lists
  are, when they were last synced), **How it works** next to its **Options**, then **Good to know**.
  Nothing was left out; it just has a fixed place now, so the page no longer leaves gaps or scrolls through
  long cards.
- The live address book shows its connection details next to how it works, and the steps for Thunderbird,
  eM Client and Outlook next to its options. Thunderbird points to it for changes without a restart.
- When Outlook or Thunderbird isn't installed, the page offers the export for other apps right there.

## 1.5.0 — 2026-12-03

New settings, nine more languages and a manual.

### Added
- **Settings, rebuilt** in the style of Logiq Studio: sections on the left with a search, the theme as
  pictures, and switches with a line on what they do. New options:
  - **Size** of everything in the window (90–125 %) and **Less motion**.
  - **Order of the lists**, **Open the last list at start** and **Point out typos**.
  - A **Subject** for new emails to a list (`{list}` becomes the list's name).
  - **Wait before syncing** (1 s to 1 min) and **Report failed syncs**.
  - **Date in file names** for exports, so older ones aren't overwritten.
  - Two more accent colours (Amber, Graphite) and **Reset all settings**.
- **Nine more languages**: Italiano, Nederlands, Polski, Čeština, Magyar, Svenska, Русский, Português and
  Português (Brasil), also in the installer.
- **A manual** in every language: press `F1`, or Settings › Updates and help › Manual. Chapters on the left,
  a search that finds every chapter mentioning a word. `Ctrl+/` now shows the keyboard shortcuts.

### Fixed
- The first screen without lists cut off its "New list" button in narrow windows.
- In narrow windows the address table could scroll sideways, the "All / Invalid" switch broke over several
  lines, the hint in the add field was cut mid-line, and toolbar buttons ran out of the panel.
- Long menus (colours, filters) could run off small windows; they scroll now, and colours show their dot.
- Long page names in some languages pushed the counts out of the bar on the left.
- The green "on" dot of Mail apps sat in a tinted pill that looked like an eye.

## 1.4.0 — 2026-12-03

Smarter lists: lists that fill themselves, more about each person, a history for every list, and a check
before you send.

### Added
- **Smart lists** (the ✦ button above your lists): choose which lists the people come from (any or all of
  them), which lists keep people out, and conditions like *Company is Nordwind* or *Domain is gmx.de*. The
  list keeps itself up to date with every change and goes to Outlook, Thunderbird and the live address book
  like any other. *Make it an ordinary list* keeps the people it has.
- **Company, department, phone and notes** for every person: click the pencil (or *Details…*) to edit them.
  They're picked up when you import (columns like *Firma*, *Abteilung*, *Telefon*), shown in the table,
  found by the search, and go into every export (Excel, CSV, Google, Outlook CSV, vCard, LDIF), into Outlook
  and Thunderbird contacts and the live address book. **Filter** narrows a list to one company or department.
- **History** of each list (list menu › History…): who joined and who left, when, and through what. *Go back
  to before* brings the list back as it was, even people who have left every list since. Undo still works.
- **Check addresses** (the *Check* button): finds addresses that can't be right, domains that look mistyped
  (gmial.com, .con, gmailcom) with one-click corrections, and, when you ask, domains that don't exist or take
  no mail. Only the domain names are looked up, through your network's name server.

### Changed
- A column named *Department* or *Abteilung* in an import now fills the department; one list per department
  is still a choice in the import dialog.

## 1.3.0 — 2026-12-03

A live address book for every mail app that speaks CardDAV. Under Mail apps › Live address book.

### Added
- **Live address book (CardDAV)**: Mosaiq Studio can share your lists as an address book on this PC. Add it
  once in Thunderbird, eM Client, Evolution or Outlook with the CalDav Synchronizer add-on, and from then on
  every change you make here reaches the app by itself, without exporting or restarting anything. The card
  shows the address, user name and password to enter, and which mail app last checked in.
- **Lists as contact groups**: each list is a group card, as vCard 4.0 `KIND:group` or, for apps that ask
  for vCard 3.0, Apple's group form. Thunderbird can't show groups from CardDAV yet, so it gets just the
  people; switch on **One address book per list as well** to get each list as an address book of its own.
- Only apps on this PC can reach it, and only with the password, which you can renew at any time. It is
  read-only in the mail apps, so your lists are still edited in one place. It is off until you switch it on.

## 1.2.0 — 2026-12-02

More control over where your lists go in Outlook. All of it is under Mail apps › Outlook.

### Added
- **Put the lists**: in their own folder "Mosaiq Studio" (as before), **groups in Contacts with the people
  in "Mosaiq Studio"** (the new Outlook then lists them under "Your contact lists" too), or **everything in
  Contacts**. There, people you already have as a contact are used as they are instead of being added
  twice. Switching moves the groups and contacts that are there, so Outlook's search doesn't fill up with
  deleted copies.
- **Account**: choose which Outlook account or data file gets the lists, for example a shared mailbox. When
  you switch, the lists are taken out of the previous account.
- **Categories in the lists' colours**: each group and the people in it get a category named after the list,
  in the list's colour, so you can sort and filter by list in Outlook. The list's description was already
  the group's notes.

## 1.1.0 — 2026-12-02

Bring the lists you already have, and keep them tidy.

### Added
- **Import contact groups from Outlook**: every contact group in every account and contacts folder, with
  where it is and how many people it has. Tick the ones you want; each becomes a list, or joins your list of
  the same name. Exchange colleagues come in with their e-mail address, and a group inside a group is opened
  up. Import… › Contact groups from Outlook, or on the Mail apps page.
- **Import mailing lists from Thunderbird**: the same for every address book in every profile. Thunderbird
  can stay open; nothing is changed there.
- **Merge** a list into another (list menu › Merge into another list…).
- **Compare** two lists (list menu › Compare with another list…): who is only in one, only in the other, or
  in both, with one click to make a new list of them, copy the addresses, or take the shared ones out.
- **Unsubscribed**: when someone asks to be taken off, choose *Unsubscribe from all lists* in their menu, or
  add addresses and whole domains (@example.com) under All contacts › Unsubscribed. They leave every list
  and are left out whenever they are typed, pasted or imported again, with a note saying so.

## 1.0.4 — 2026-12-02

Outlook follows your lists more quickly and more closely.

### Changed
- Syncing starts about a second after a change instead of two and a half.
- A group renamed or edited by hand in Outlook is put back to match the list at the next sync.
- The Mail apps page says how quickly changes arrive, and how to clear a deleted list from the new
  Outlook's suggestions at once: Exchange keeps deleted items for 14 days, and its search still offers
  them until they are emptied from Deleted Items › Recover items deleted from this folder.

## 1.0.3 — 2026-12-02

Your lists in the new Outlook, too.

### Added
- **Everyone in your lists is now a contact** in the "Mosaiq Studio" contacts folder. In the new Outlook
  and Outlook on the web they appear under People › Mosaiq Studio, and the contact groups point at them.

### Fixed
- **Empty and repeated groups in the new Outlook**: every change used to replace a list's contact group
  with a new one, and the new Outlook kept suggesting the old copies for hours, each opening as an empty
  contact list. Groups are now changed where they are, so each list is one group that keeps its members.
  The old empty suggestions disappear once Exchange's search catches up.
- Outlook's member count isn't refreshed until a group is opened again; removing members no longer relies
  on it.

## 1.0.2 — 2026-12-02

Outlook keeps up with every change.

### Fixed
- **Changing a list** that was already in Outlook failed with "Object reference not set to an instance of an
  object". Outlook now gets a fresh contact group for the list, and the old one is only removed once the new
  one is complete, so a failed sync never leaves a list half written.
- **"Call was rejected by callee"** when Outlook was busy (still starting, or showing a dialog): Mosaiq
  Studio now waits and tries again for up to a minute instead of giving up.
- Groups replaced or removed by a sync no longer pile up in Outlook's Deleted Items.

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
