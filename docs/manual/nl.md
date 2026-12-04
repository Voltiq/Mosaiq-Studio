# Handleiding van Mosaiq Studio

Mosaiq Studio houdt je mailinglijsten op één plek bij: de mensen van je team, club, klas of klanten, verzameld in lijsten met een naam. Van hieruit gaan ze naar Outlook, Thunderbird en elke andere mail-app, en daar blijven ze vanzelf actueel. Deze handleiding loopt eerst door het venster en daarna door wat je het vaakst doet.

## Het venster

- **De balk links** wisselt tussen de drie pagina’s: **Lijsten**, **Alle contacten** en **Mail-apps**. Onderaan staan de **Instellingen**. De knop bovenaan verbergt de paginanamen om ruimte te maken.
- **Lijsten** toont links je lijsten en rechts de geopende lijst: naam, beschrijving, het veld om adressen toe te voegen en de tabel met iedereen erin.
- **Alle contacten** toont iedereen één keer, in welke lijsten ze ook staan.
- **Mail-apps** koppelt Outlook, Thunderbird en andere mail-apps.
- **De balk onderaan** telt je lijsten en adressen, toont wanneer de mail-apps voor het laatst zijn bijgewerkt en heeft Ongedaan maken en Opnieuw.

## Lijsten

Maak een lijst met `Ctrl+N` of de **+** boven je lijsten en typ de naam. Onder de naam kun je noteren waarvoor de lijst is. De gekleurde cirkel naast de naam kiest de kleur van de lijst, die in Outlook ook de kleur van haar categorie wordt.

Klik met rechts op een lijst (of op **…** rechtsboven) om haar te hernoemen, te dupliceren, samen te voegen met een andere, te vergelijken met een andere, haar geschiedenis te bekijken, haar adressen te controleren of haar te verwijderen. Voor het verwijderen wordt het gevraagd, en `Ctrl+Z` haalt de lijst terug.

De knop met de pijlen boven de lijsten sorteert ze: in de volgorde van aanmaken, op naam, op grootte of op laatste wijziging.

## Adressen toevoegen

Klik in het veld boven de tabel (`Ctrl+L`), typ of plak en druk op `Enter`. Elke vorm werkt:

- `anna@firma.de, ben@firma.de` en lijsten gescheiden door `;` of nieuwe regels
- `Anna Schmidt <anna@firma.de>` en `"Müller, Ben" <ben@firma.de>`
- hele rijen gekopieerd uit Excel, of de adresregels van een e-mail

Namen blijven behouden, adressen die al in de lijst staan worden overgeslagen en adressen die niet kunnen kloppen worden rood gemarkeerd. Iemand in meerdere lijsten is één contact: verbeter naam of adres één keer en het verandert overal.

## Importeren

**Importeren…** onder de lijsten (`Ctrl+I`), of een bestand dat je op het venster sleept, leest Excel (`.xlsx`, `.xls`, `.ods`), CSV, vCard, LDIF en tekstbestanden. Het importvenster raadt welke kolom het adres, de naam, het bedrijf enzovoort bevat; elke keuze kun je vóór het importeren wijzigen. De adressen gaan naar een nieuwe lijst, een bestaande lijst of één lijst per waarde van een kolom, bijvoorbeeld één lijst per afdeling.

Via hetzelfde menu haal je de contactgroepen binnen die je al in **Outlook** hebt, of de mailinglijsten van **Thunderbird**: vink de gewenste groepen aan en elk wordt een lijst.

## Personen en hun gegevens

Klik op het potlood aan het eind van een rij (of rechtsklik › **Details…**) om naam, adres, bedrijf, afdeling, telefoon en notities van iemand te zien en te wijzigen. Dubbelklik op een naam of adres om het direct in de tabel te wijzigen.

Als mensen een bedrijf of afdeling hebben, toont de tabel een kolom **Bedrijf**. **Filter** boven de tabel beperkt haar tot één bedrijf of afdeling, en zoeken vindt namen, adressen en elk gegeven.

## Slimme lijsten

Een slimme lijst vult zichzelf. Maak er een met de knop ✦ boven je lijsten en kies:

- de lijsten waaruit de personen komen, en of ze in **een** of in **alle** daarvan moeten staan (niets kiezen betekent iedereen),
- lijsten waarvan de personen buiten blijven,
- voorwaarden zoals *Bedrijf is Nordwind* of *Domein is gmx.de*.

Terwijl je kiest, zie je hoeveel mensen voldoen. Daarna volgt de slimme lijst elke wijziging vanzelf en gaat ze naar je mail-apps zoals elke andere lijst. **Er een gewone lijst van maken** in haar menu houdt de mensen die ze nu heeft.

## Schrijven aan een lijst

**E-mail schrijven** opent een nieuwe e-mail in je mail-app met iedereen uit de lijst, in **Bcc** zodat ze elkaar niet zien (of in **Aan**; te kiezen onder **Instellingen › E-mails schrijven**). `Ctrl+Enter` doet hetzelfde. De pijl naast de knop biedt beide, en **Alle adressen kopiëren** (`Ctrl+Shift+C`) zet ze op het klembord om overal te plakken. Selecteer eerst rijen om alleen aan hen te schrijven.

## Afgemeld

Als iemand vraagt om van je lijsten te worden gehaald, klik dan met rechts op die persoon en kies **Afmelden voor alle lijsten**. Die verlaat elke lijst en blijft buiten wanneer het adres opnieuw wordt getypt, geplakt of geïmporteerd. **Alle contacten › Afgemeld** toont iedereen, neemt hele domeinen zoals `@example.com` aan en laat je iemand weer toestaan.

## Ongedaan maken, geschiedenis en back-ups

Elke wijziging maak je ongedaan met `Ctrl+Z` en doe je opnieuw met `Ctrl+Y`, ook met de pijlen rechtsonder.

Elke lijst houdt een **geschiedenis** bij: wie erbij kwam, wie ging, wanneer en waardoor. **Terug naar daarvoor** zet de lijst terug zoals ze vóór een wijziging was, ook met mensen die inmiddels elke lijst hebben verlaten.

Je lijsten worden bij elke wijziging opgeslagen. De vorige versie en twee weken lang één kopie per dag blijven als back-up bewaard in de map die onder **Instellingen › Lijsten en adressen** staat.

## Adressen controleren

**Controleren** boven de tabel bekijkt de adressen van de lijst (bij **Alle contacten** alle):

- adressen die niet kunnen kloppen,
- domeinen die verkeerd getypt lijken, zoals `gmial.com`, met de correctie één klik verderop,
- als je **Opzoeken** kiest, domeinen die niet bestaan of geen e-mail ontvangen. Alleen de domeinnamen worden gevraagd, aan de naamserver van je netwerk.

## Outlook

Zet **Outlook** aan onder **Mail-apps**. Elke lijst wordt een contactgroep en elke persoon een contact, in een contactenmap met de naam *Mosaiq Studio*. Een paar seconden na elke wijziging wordt Outlook bijgewerkt. Typ de naam van een lijst in **Aan** en Outlook vult iedereen in.

- **Account** kiest de mailbox of het gegevensbestand waarin de lijsten komen. De nieuwe Outlook stelt een lijst alleen voor als je schrijft vanuit het account waarin hij staat: met **Alle accounts** komen de lijsten in elk ingesteld account, zodat ze er zijn vanuit welk account je ook schrijft.
- **Zet de lijsten** kiest tussen een eigen map, groepen in Contacten met de personen in *Mosaiq Studio*, of alles in Contacten. Kies voor de nieuwe Outlook, Outlook op het web en Teams een van de laatste twee: die gebruiken alleen contactlijsten in de hoofdmap Contacten.
- **Categorieën in de kleuren van de lijsten** geeft elke groep en haar personen een categorie met de naam van de lijst.

Dit werkt met de klassieke Outlook. Met een Exchange- of Microsoft 365-mailbox tonen de nieuwe Outlook en Outlook op het web dezelfde groepen. Outlook vraagt misschien één keer of Mosaiq Studio toegang mag hebben: kies *Toestaan*.

## Thunderbird

Zet **Thunderbird** aan en vink de profielen aan. Mosaiq Studio voegt een adresboek met de naam *Mosaiq Studio* toe, met één mailinglijst per lijst. Het is alleen-lezen in Thunderbird, dus je lijsten bewerk je alleen hier. Thunderbird leest het bij het starten: wijzigingen terwijl het open is, verschijnen na de volgende start.

## Live-adresboek

Het **live-adresboek** (CardDAV) deelt je lijsten met mail-apps op deze pc die CardDAV ondersteunen, zoals Thunderbird, eM Client, Evolution, of Outlook met de invoegtoepassing CalDav Synchronizer. Zet het aan en voeg het één keer toe in de mail-app met het adres, de gebruikersnaam en het wachtwoord van de kaart. Daarna volgt de app elke wijziging vanzelf.

Het adresboek is alleen vanaf deze pc bereikbaar, vraagt om het wachtwoord en is alleen-lezen. Thunderbird toont de personen maar niet de groepen: zet **Ook één adresboek per lijst** aan om elke lijst als eigen adresboek te zien.

## Elke andere mail-app

**Exporteren…** schrijft je lijsten voor elke andere app:

| Formaat | Voor |
| --- | --- |
| Excel | Eén blad per lijst |
| CSV | Elk rekenblad of elke database |
| Google Contacten-CSV | Gmail: elke lijst wordt een label |
| Outlook-CSV | De nieuwe Outlook en Outlook.com: elke lijst wordt een categorie |
| vCard 3.0 / 4.0 | Apple Mail, iCloud, eM Client, Mailbird en andere, met groepen |
| LDIF | Thunderbird op een andere pc, Evolution |

De pagina **Mail-apps** legt voor elke app uit waar je het bestand importeert.

## Instellingen

**Instellingen** (`Ctrl+,`) heeft linksboven een zoekveld en deze onderdelen:

- **Weergave**: thema, accentkleur, taal, grootte van de inhoud van het venster, paginanamen en minder beweging.
- **Lijsten en adressen**: de volgorde van de lijsten, de laatste lijst openen, vragen voor het verwijderen, typfouten aanwijzen en waar je lijsten worden bewaard.
- **E-mails schrijven**: Bcc of Aan, het scheidingsteken voor gekopieerde adressen en een onderwerp voor nieuwe e-mails.
- **Mail-apps**: hoe lang er voor het synchroniseren wordt gewacht en of mislukte synchronisaties worden gemeld.
- **Importeren en exporteren**: de datum in de namen van geëxporteerde bestanden.
- **Updates en hulp**: nieuwe versies, deze handleiding, de sneltoetsen en het terugzetten van de instellingen.

## Sneltoetsen

| Toets | Wat het doet |
| --- | --- |
| `Ctrl+1` … `Ctrl+3` | Naar Lijsten, Alle contacten of Mail-apps |
| `Ctrl+N` | Nieuwe lijst |
| `Ctrl+I` | Importeren uit een bestand |
| `Ctrl+L` | Adressen toevoegen aan de geopende lijst |
| `Ctrl+F` | Zoeken in de lijst |
| `Ctrl+Shift+F` | Een lijst zoeken |
| `Ctrl+Enter` | Een e-mail aan de lijst schrijven |
| `Ctrl+Shift+C` | Alle adressen kopiëren |
| `F2` | De lijst hernoemen |
| `Del` | De geselecteerde adressen verwijderen |
| `Ctrl+Z` / `Ctrl+Y` | Ongedaan maken / opnieuw |
| `Ctrl+,` | Instellingen |
| `F1` | Deze handleiding |

## Je gegevens

Alles blijft op deze pc, in de map die onder **Instellingen › Lijsten en adressen** staat. Er wordt niets geüpload. Mosaiq Studio gaat alleen online om naar updates te zoeken en, als je daarom vraagt, om de domeinen van adressen op te zoeken. Updates komen uit de releases van het project op GitHub en zijn ondertekend, zodat alleen echte worden geïnstalleerd.
