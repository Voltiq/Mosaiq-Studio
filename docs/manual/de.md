# Handbuch zu Mosaiq Studio

Mosaiq Studio hält Ihre Verteilerlisten an einem Ort: die Menschen aus Ihrem Team, Verein, Ihrer Klasse oder Kundschaft, gesammelt in benannten Listen. Von hier aus gelangen sie in Outlook, Thunderbird und jede andere Mail-App und bleiben dort von selbst aktuell. Dieses Handbuch geht zuerst durch das Fenster und dann durch das, was Sie am häufigsten tun.

## Das Fenster

- **Die Leiste links** wechselt zwischen den drei Seiten: **Listen**, **Alle Kontakte** und **Mail-Apps**. Unten sind die **Einstellungen**. Die Schaltfläche oben blendet die Seitennamen aus, um Platz zu schaffen.
- **Listen** zeigt links Ihre Listen und rechts die geöffnete Liste: Name, Beschreibung, das Feld zum Hinzufügen von Adressen und die Tabelle mit allen darin.
- **Alle Kontakte** zeigt jede Person einmal, egal in welchen Listen sie ist.
- **Mail-Apps** verbindet Outlook, Thunderbird und andere Mail-Apps.
- **Die Leiste unten** zählt Listen und Adressen, zeigt, wann die Mail-Apps zuletzt aktualisiert wurden, und hat Rückgängig und Wiederholen.

## Listen

Eine neue Liste erstellen Sie mit `Ctrl+N` oder dem **+** über Ihren Listen; dann tippen Sie den Namen. Unter dem Namen können Sie notieren, wofür die Liste ist. Der farbige Kreis neben dem Namen wählt die Farbe der Liste, die in Outlook auch die Farbe ihrer Kategorie wird.

Mit einem Rechtsklick auf eine Liste (oder **…** oben rechts) können Sie sie umbenennen, duplizieren, mit einer anderen zusammenführen, mit einer anderen vergleichen, ihren Verlauf ansehen, ihre Adressen prüfen oder sie löschen. Vor dem Löschen wird gefragt, und `Ctrl+Z` holt die Liste zurück.

Die Schaltfläche mit den Pfeilen über den Listen sortiert sie: in der Reihenfolge der Erstellung, nach Name, nach Größe oder nach der letzten Änderung.

## Adressen hinzufügen

Klicken Sie in das Feld über der Tabelle (`Ctrl+L`), tippen oder fügen Sie ein und drücken Sie `Enter`. Jede Form funktioniert:

- `anna@firma.de, ben@firma.de` und Listen, getrennt durch `;` oder neue Zeilen
- `Anna Schmidt <anna@firma.de>` und `"Müller, Ben" <ben@firma.de>`
- ganze Zeilen aus Excel oder die Adresszeilen einer E-Mail

Namen bleiben erhalten, Adressen, die schon in der Liste sind, werden übersprungen, und Adressen, die nicht stimmen können, werden rot markiert. Eine Person in mehreren Listen ist ein Kontakt: Korrigieren Sie Name oder Adresse einmal, und es ändert sich überall.

## Importieren

**Importieren…** unter den Listen (`Ctrl+I`) oder eine ins Fenster gezogene Datei liest Excel (`.xlsx`, `.xls`, `.ods`), CSV, vCard, LDIF und Textdateien. Der Import-Dialog erkennt, welche Spalte die Adresse, den Namen, die Firma usw. enthält; jede Wahl lässt sich vor dem Import ändern. Die Adressen kommen in eine neue Liste, in eine bestehende oder in eine Liste je Wert einer Spalte, zum Beispiel eine Liste je Abteilung.

Im selben Menü holen Sie die Kontaktgruppen, die Sie schon in **Outlook** haben, oder die Verteilerlisten aus **Thunderbird**: Haken Sie die gewünschten Gruppen an, und jede wird eine Liste.

## Personen und ihre Angaben

Ein Klick auf den Stift am Ende einer Zeile (oder Rechtsklick › **Details…**) zeigt Name, Adresse, Firma, Abteilung, Telefon und Notizen einer Person und lässt sie ändern. Ein Doppelklick auf Name oder Adresse ändert sie direkt in der Tabelle.

Wenn Personen eine Firma oder Abteilung haben, zeigt die Tabelle eine Spalte **Firma**. **Filter** über der Tabelle grenzt auf eine Firma oder Abteilung ein, und die Suche findet Namen, Adressen und jede Angabe.

## Intelligente Listen

Eine intelligente Liste füllt sich selbst. Erstellen Sie eine mit der Schaltfläche ✦ über Ihren Listen und wählen Sie:

- die Listen, aus denen ihre Personen kommen, und ob sie in **einer** oder **allen** davon sein müssen (keine Wahl heißt: alle),
- Listen, deren Personen draußen bleiben,
- Bedingungen wie *Firma ist Nordwind* oder *Domain ist gmx.de*.

Während Sie wählen, sehen Sie, wie viele Personen passen. Danach folgt die intelligente Liste jeder Änderung von selbst und geht wie jede andere Liste an Ihre Mail-Apps. **In eine normale Liste umwandeln** in ihrem Menü behält die Personen, die sie gerade hat.

## An eine Liste schreiben

**E-Mail schreiben** öffnet in Ihrer Mail-App eine neue E-Mail an alle in der Liste, in **Bcc**, damit sie sich nicht sehen (oder in **An**; wählbar unter **Einstellungen › E-Mails schreiben**). `Ctrl+Enter` tut dasselbe. Der Pfeil neben der Schaltfläche bietet beides an, und **Alle Adressen kopieren** (`Ctrl+Shift+C`) legt sie in die Zwischenablage, um sie überall einzufügen. Markieren Sie vorher Zeilen, um nur an diese zu schreiben.

## Abgemeldet

Wenn jemand von Ihren Listen genommen werden möchte, klicken Sie die Person mit der rechten Maustaste an und wählen **Von allen Listen abmelden**. Sie verlässt jede Liste und bleibt draußen, wann immer sie wieder getippt, eingefügt oder importiert wird. **Alle Kontakte › Abgemeldet** zeigt alle, nimmt ganze Domains wie `@example.com` an und erlaubt jemanden wieder.

## Rückgängig, Verlauf und Sicherungen

Jede Änderung lässt sich mit `Ctrl+Z` rückgängig machen und mit `Ctrl+Y` wiederholen, auch mit den Pfeilen unten rechts.

Jede Liste hat einen **Verlauf**: wer dazukam, wer ging, wann und wodurch. **Zurück zu davor** stellt die Liste so her, wie sie vor einer Änderung war, auch mit Personen, die inzwischen jede Liste verlassen haben.

Ihre Listen werden bei jeder Änderung gespeichert. Die vorige Fassung und zwei Wochen lang eine Kopie pro Tag bleiben als Sicherungen in dem Ordner, der unter **Einstellungen › Listen und Adressen** steht.

## Adressen prüfen

**Prüfen** über der Tabelle sieht sich die Adressen der Liste an (bei **Alle Kontakte** alle):

- Adressen, die nicht stimmen können,
- Domains, die vertippt aussehen, etwa `gmial.com`, mit der Korrektur einen Klick entfernt,
- wenn Sie **Nachschlagen** wählen, Domains, die es nicht gibt oder die keine E-Mails annehmen. Gefragt werden nur die Domainnamen, über den Namensserver Ihres Netzwerks.

## Outlook

Schalten Sie unter **Mail-Apps** **Outlook** ein. Jede Liste wird eine Kontaktgruppe und jede Person ein Kontakt, in einem Kontaktordner namens *Mosaiq Studio*. Wenige Sekunden nach jeder Änderung wird Outlook aktualisiert. Tippen Sie den Namen einer Liste in **An**, und Outlook setzt alle ein.

- **Konto** wählt das Postfach oder die Datendatei, in die die Listen kommen. Das neue Outlook schlägt eine Liste nur vor, wenn Sie von dem Konto schreiben, in dem sie liegt: Mit **Alle Konten** kommen die Listen in jedes eingerichtete Konto und sind da, egal von welchem Sie schreiben.
- **Listen ablegen** wählt zwischen eigenem Ordner, Gruppen in Kontakte mit den Personen in *Mosaiq Studio* oder allem in Kontakte. Für das neue Outlook, Outlook im Web und Teams wählen Sie eine der letzten beiden: Sie verwenden nur Kontaktlisten im Hauptordner Kontakte.
- **Kategorien in den Farben der Listen** gibt jeder Gruppe und ihren Personen eine Kategorie mit dem Namen der Liste.

Das funktioniert mit dem klassischen Outlook. Mit einem Exchange- oder Microsoft-365-Postfach zeigen das neue Outlook und Outlook im Web dieselben Gruppen. Outlook fragt eventuell einmal, ob Mosaiq Studio zugreifen darf: Wählen Sie *Zulassen*.

## Thunderbird

Schalten Sie **Thunderbird** ein und haken Sie die Profile an. Mosaiq Studio fügt ein Adressbuch namens *Mosaiq Studio* mit einer Verteilerliste je Liste hinzu. Es ist in Thunderbird schreibgeschützt, also bearbeiten Sie Ihre Listen nur hier. Thunderbird liest es beim Start: Änderungen, während es offen ist, erscheinen nach dem nächsten Start.

## Live-Adressbuch

Das **Live-Adressbuch** (CardDAV) teilt Ihre Listen mit Mail-Apps auf diesem PC, die CardDAV können, etwa Thunderbird, eM Client, Evolution oder Outlook mit dem Add-in CalDav Synchronizer. Schalten Sie es ein und fügen Sie es einmal in der Mail-App hinzu, mit Adresse, Benutzername und Passwort von der Karte. Danach folgt die App jeder Änderung von selbst.

Das Adressbuch ist nur von diesem PC aus erreichbar, braucht das Passwort und ist schreibgeschützt. Thunderbird zeigt die Personen, aber nicht die Gruppen: Schalten Sie **Zusätzlich ein Adressbuch pro Liste** ein, um jede Liste als eigenes Adressbuch zu sehen.

## Jede andere Mail-App

**Exportieren…** schreibt Ihre Listen für jede andere App:

| Format | Für |
| --- | --- |
| Excel | Ein Blatt je Liste |
| CSV | Jede Tabellenkalkulation oder Datenbank |
| Google-Kontakte-CSV | Gmail: Jede Liste wird ein Label |
| Outlook-CSV | Das neue Outlook und Outlook.com: Jede Liste wird eine Kategorie |
| vCard 3.0 / 4.0 | Apple Mail, iCloud, eM Client, Mailbird und andere, mit Gruppen |
| LDIF | Thunderbird auf einem anderen PC, Evolution |

Die Seite **Mail-Apps** erklärt für jede App, wo die Datei importiert wird.

## Einstellungen

**Einstellungen** (`Ctrl+,`) haben oben links eine Suche und diese Bereiche:

- **Darstellung**: Design, Akzentfarbe, Sprache, Größe des Fensterinhalts, Seitennamen und weniger Bewegung.
- **Listen und Adressen**: Reihenfolge der Listen, letzte Liste öffnen, vor dem Löschen fragen, Tippfehler anzeigen und wo Ihre Listen liegen.
- **E-Mails schreiben**: Bcc oder An, das Trennzeichen kopierter Adressen und ein Betreff für neue E-Mails.
- **Mail-Apps**: wie lange vor dem Abgleich gewartet wird und ob fehlgeschlagene Abgleiche gemeldet werden.
- **Import und Export**: das Datum in den Namen exportierter Dateien.
- **Updates und Hilfe**: neue Versionen, dieses Handbuch, die Tastenkürzel und das Zurücksetzen der Einstellungen.

## Tastenkürzel

| Taste | Was sie tut |
| --- | --- |
| `Ctrl+1` … `Ctrl+3` | Zu Listen, Alle Kontakte oder Mail-Apps |
| `Ctrl+N` | Neue Liste |
| `Ctrl+I` | Aus einer Datei importieren |
| `Ctrl+L` | Adressen zur geöffneten Liste hinzufügen |
| `Ctrl+F` | In der Liste suchen |
| `Ctrl+Shift+F` | Eine Liste finden |
| `Ctrl+Enter` | E-Mail an die Liste schreiben |
| `Ctrl+Shift+C` | Alle Adressen kopieren |
| `F2` | Liste umbenennen |
| `Del` | Markierte Adressen entfernen |
| `Ctrl+Z` / `Ctrl+Y` | Rückgängig / wiederholen |
| `Ctrl+,` | Einstellungen |
| `F1` | Dieses Handbuch |

## Ihre Daten

Alles bleibt auf diesem PC, in dem Ordner, der unter **Einstellungen › Listen und Adressen** steht. Nichts wird hochgeladen. Mosaiq Studio geht nur online, um nach Updates zu sehen und, wenn Sie es wünschen, um die Domains von Adressen nachzuschlagen. Updates kommen aus den Releases des Projekts auf GitHub und sind signiert, sodass nur echte installiert werden.
