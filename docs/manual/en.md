# Mosaiq Studio manual

Mosaiq Studio keeps your mail distribution lists in one place: the people in your team, club, class or customer base, gathered into named lists. From here they go into Outlook, Thunderbird and every other mail app, and stay up to date there by themselves. This manual goes through the window, then through the things you do most.

## The window

- **The bar on the left** switches between the three pages: **Lists**, **All contacts** and **Mail apps**. **Settings** is at the bottom. The button at the top hides the page names to make room.
- **Lists** shows your lists on the left and the open list on the right: its name, description, the field to add addresses and the table of everyone in it.
- **All contacts** shows every person once, whichever lists they are in.
- **Mail apps** connects Outlook, Thunderbird and other mail apps.
- **The bar at the bottom** counts your lists and addresses, shows when the mail apps were last brought up to date, and has Undo and Redo.

## Lists

Make a list with `Ctrl+N` or the **+** above your lists, and type its name. Below the name you can write what the list is for. The coloured circle beside the name chooses the list's colour, which also becomes its category colour in Outlook.

Right-click a list (or use **…** at the top right) to rename, duplicate, merge it into another list, compare it with another list, look at its history, check its addresses or delete it. Deleting asks first, and `Ctrl+Z` brings the list back.

The button with the arrows above the lists sorts them: in the order you made them, by name, by size or by the last change.

## Adding addresses

Click into the field above the table (`Ctrl+L`), then type or paste and press `Enter`. Any form works:

- `anna@firma.de, ben@firma.de` and lists separated by `;` or new lines
- `Anna Schmidt <anna@firma.de>` and `"Müller, Ben" <ben@firma.de>`
- whole rows copied from Excel, or the address lines of an email

Names are kept, addresses already in the list are skipped, and addresses that can't be right are marked in red. A person in several lists is one contact: correct their name or address once and it changes everywhere.

## Importing

**Import…** at the bottom of the lists (`Ctrl+I`), or a file dropped onto the window, reads Excel (`.xlsx`, `.xls`, `.ods`), CSV, vCard, LDIF and text files. The import dialog guesses which column holds the address, the name, the company and so on; change any choice before importing. The addresses go into a new list, an existing list, or one list per value of a column, for example one list per department.

From the same menu you can bring in the contact groups you already have in **Outlook** or the mailing lists of **Thunderbird**: tick the groups you want, and each becomes a list.

## People and their details

Click the pencil at the end of a row (or right-click › **Details…**) to see and change a person's name, address, company, department, phone and notes. Double-click a name or address to change it right in the table.

When people have a company or department, the table shows a **Company** column. **Filter** above the table narrows it to one company or department, and the search finds names, addresses and every detail.

## Smart lists

A smart list fills itself. Make one with the ✦ button above your lists and choose:

- the lists its people come from, and whether they must be in **any** or **all** of them (choose none for everyone),
- lists whose people stay out,
- conditions such as *Company is Nordwind* or *Domain is gmx.de*.

The number of people who match shows while you choose. From then on the smart list follows every change by itself and goes to your mail apps like any other list. **Make it an ordinary list** in its menu keeps the people it has now.

## Writing to a list

**Write email** opens a new email in your mail app with everyone in the list, in **Bcc** so they don't see each other (or in **To**; choose under **Settings › Writing emails**). `Ctrl+Enter` does the same. The arrow beside the button offers both, and **Copy all addresses** (`Ctrl+Shift+C`) puts them on the clipboard to paste anywhere. Select rows first to write only to them.

## Unsubscribed

When someone asks to be taken off, right-click them and choose **Unsubscribe from all lists**. They leave every list and are left out whenever they are typed, pasted or imported again. **All contacts › Unsubscribed** lists everyone, takes whole domains such as `@example.com`, and lets you allow someone again.

## Undo, history and backups

Every change can be undone with `Ctrl+Z` and redone with `Ctrl+Y`, also with the arrows at the bottom right.

Each list keeps a **history**: who joined, who left, when, and through what. **Go back to before** brings the list back as it was before a change, even people who have since left every list.

Your lists are saved on every change. The previous version and one copy a day for two weeks are kept as backups in the folder shown under **Settings › Lists and addresses**.

## Checking addresses

**Check** above the table looks through the addresses of the list (on **All contacts**, through all of them):

- addresses that can't be right,
- domains that look mistyped, such as `gmial.com`, with the correction one click away,
- when you choose **Look up**, domains that don't exist or take no mail. Only the domain names are asked, through your network's name server.

## Outlook

Switch on **Outlook** under **Mail apps**. Each list becomes a contact group and each person a contact, in a contacts folder called *Mosaiq Studio*. A few seconds after every change, Outlook is brought up to date. Type a list's name in **To** and Outlook fills in everyone.

- **Account** chooses the mailbox or data file the lists go into. The new Outlook suggests a list only when you write from the account it is in: with **All accounts**, the lists go into every account you have set up, so they are there whichever one you write from.
- **Put the lists** chooses between their own folder, groups in Contacts with the people in *Mosaiq Studio*, or everything in Contacts. Choose one of the last two for the new Outlook, Outlook on the web and Teams: they only use contact lists in the main Contacts folder.
- **Categories in the lists' colours** gives each group and its people a category named after the list.

This works with the classic Outlook. With an Exchange or Microsoft 365 mailbox, the new Outlook and Outlook on the web show the same groups. Outlook may ask once whether Mosaiq Studio may access it: choose *Allow*.

## Thunderbird

Switch on **Thunderbird** and tick the profiles to use. Mosaiq Studio adds an address book called *Mosaiq Studio* with one mailing list per list. It is read-only in Thunderbird, so your lists are only edited here. Thunderbird reads it when it starts: changes made while it is open show after its next start.

## Live address book

The **live address book** (CardDAV) shares your lists with mail apps on this PC that support CardDAV, such as Thunderbird, eM Client, Evolution, or Outlook with the CalDav Synchronizer add-on. Switch it on, then add it once in the mail app with the address, user name and password shown on the card. From then on the app follows every change by itself.

The address book is only reachable from this PC, needs the password and is read-only. Thunderbird shows the people but not the groups: switch on **One address book per list as well** to see each list as an address book of its own.

## Every other mail app

**Export…** writes your lists for any other app:

| Format | For |
| --- | --- |
| Excel | One sheet per list |
| CSV | Any spreadsheet or database |
| Google Contacts CSV | Gmail: each list becomes a label |
| Outlook CSV | The new Outlook and Outlook.com: each list becomes a category |
| vCard 3.0 / 4.0 | Apple Mail, iCloud, eM Client, Mailbird and others, with groups |
| LDIF | Thunderbird on another PC, Evolution |

The **Mail apps** page explains for each app where to import the file.

## Settings

**Settings** (`Ctrl+,`) has a search at the top left and these sections:

- **Appearance**: theme, accent colour, language, size of the window's contents, page names and less motion.
- **Lists and addresses**: the order of the lists, opening the last list, asking before deleting, pointing out typos, and where your lists are kept.
- **Writing emails**: Bcc or To, the separator for copied addresses, and a subject for new emails.
- **Mail apps**: how long to wait before syncing, and whether failed syncs are reported.
- **Import and export**: the date in the names of exported files.
- **Updates and help**: new versions, this manual, the keyboard shortcuts and resetting the settings.

## Keyboard shortcuts

| Key | What it does |
| --- | --- |
| `Ctrl+1` … `Ctrl+3` | Go to Lists, All contacts or Mail apps |
| `Ctrl+N` | New list |
| `Ctrl+I` | Import from a file |
| `Ctrl+L` | Add addresses to the open list |
| `Ctrl+F` | Search the list |
| `Ctrl+Shift+F` | Find a list |
| `Ctrl+Enter` | Write an email to the list |
| `Ctrl+Shift+C` | Copy all addresses |
| `F2` | Rename the list |
| `Del` | Remove the selected addresses |
| `Ctrl+Z` / `Ctrl+Y` | Undo / redo |
| `Ctrl+,` | Settings |
| `F1` | This manual |

## Your data

Everything stays on this PC, in the folder shown under **Settings › Lists and addresses**. Nothing is uploaded. Mosaiq Studio goes online only to look for updates, and, when you ask it to, to look up the domains of addresses. Updates come from the project's releases on GitHub and are signed, so only real ones install.
