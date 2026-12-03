# Handbok för Mosaiq Studio

Mosaiq Studio samlar dina e-postlistor på ett ställe: personerna i ditt team, din förening, klass eller kundkrets, samlade i namngivna listor. Härifrån går de till Outlook, Thunderbird och alla andra e-postappar, och där hålls de uppdaterade av sig själva. Den här handboken går först igenom fönstret och sedan det du gör oftast.

## Fönstret

- **Fältet till vänster** växlar mellan de tre sidorna: **Listor**, **Alla kontakter** och **E-postappar**. Längst ned finns **Inställningar**. Knappen högst upp döljer sidnamnen för att ge mer plats.
- **Listor** visar dina listor till vänster och den öppna listan till höger: namn, beskrivning, fältet för att lägga till adresser och tabellen med alla i listan.
- **Alla kontakter** visar varje person en gång, oavsett vilka listor hen finns i.
- **E-postappar** ansluter Outlook, Thunderbird och andra e-postappar.
- **Fältet längst ned** räknar dina listor och adresser, visar när e-postapparna senast uppdaterades och har Ångra och Gör om.

## Listor

Skapa en lista med `Ctrl+N` eller **+** ovanför dina listor och skriv namnet. Under namnet kan du anteckna vad listan är till för. Den färgade cirkeln bredvid namnet väljer listans färg, som också blir färgen på dess kategori i Outlook.

Högerklicka på en lista (eller använd **…** uppe till höger) för att byta namn på den, duplicera den, slå ihop den med en annan, jämföra den med en annan, se dess historik, kontrollera dess adresser eller ta bort den. Innan något tas bort får du en fråga, och `Ctrl+Z` tar tillbaka listan.

Knappen med pilarna ovanför listorna sorterar dem: i den ordning de skapades, efter namn, storlek eller senaste ändring.

## Lägga till adresser

Klicka i fältet ovanför tabellen (`Ctrl+L`), skriv eller klistra in och tryck på `Enter`. Alla former fungerar:

- `anna@firma.de, ben@firma.de` och listor åtskilda med `;` eller nya rader
- `Anna Schmidt <anna@firma.de>` och `"Müller, Ben" <ben@firma.de>`
- hela rader kopierade från Excel, eller adressraderna i ett mejl

Namnen behålls, adresser som redan finns i listan hoppas över och adresser som inte kan vara rätt markeras med rött. En person i flera listor är en enda kontakt: rätta namnet eller adressen en gång så ändras det överallt.

## Importera

**Importera…** under listorna (`Ctrl+I`), eller en fil som du släpper på fönstret, läser Excel (`.xlsx`, `.xls`, `.ods`), CSV, vCard, LDIF och textfiler. Importdialogen gissar vilken kolumn som innehåller adressen, namnet, företaget och så vidare; varje val kan ändras före importen. Adresserna hamnar i en ny lista, en befintlig lista eller en lista per värde i en kolumn, till exempel en lista per avdelning.

Från samma meny kan du hämta in de kontaktgrupper du redan har i **Outlook** eller e-postlistorna i **Thunderbird**: kryssa i grupperna du vill ha, så blir var och en en lista.

## Personer och deras uppgifter

Klicka på pennan i slutet av en rad (eller högerklicka › **Detaljer…**) för att se och ändra en persons namn, adress, företag, avdelning, telefon och anteckningar. Dubbelklicka på ett namn eller en adress för att ändra det direkt i tabellen.

När personer har ett företag eller en avdelning visar tabellen kolumnen **Företag**. **Filter** ovanför tabellen begränsar den till ett företag eller en avdelning, och sökningen hittar namn, adresser och alla uppgifter.

## Smarta listor

En smart lista fyller sig själv. Skapa en med knappen ✦ ovanför dina listor och välj:

- listorna som personerna kommer från, och om de måste finnas i **någon** eller i **alla** av dem (inget val betyder alla),
- listor vars personer hålls utanför,
- villkor som *Företag är Nordwind* eller *Domän är gmx.de*.

Medan du väljer ser du hur många personer som matchar. Därefter följer den smarta listan varje ändring av sig själv och går till dina e-postappar som vilken lista som helst. **Gör den till en vanlig lista** i dess meny behåller personerna den har nu.

## Skriva till en lista

**Skriv mejl** öppnar ett nytt mejl i din e-postapp med alla i listan, i **Hemlig kopia** så att de inte ser varandra (eller i **Till**; väljs under **Inställningar › Skriva mejl**). `Ctrl+Enter` gör samma sak. Pilen bredvid knappen erbjuder båda, och **Kopiera alla adresser** (`Ctrl+Shift+C`) lägger dem i urklipp så att du kan klistra in dem var som helst. Markera rader först för att bara skriva till dem.

## Avregistrerade

När någon ber att tas bort från dina listor, högerklicka på personen och välj **Avregistrera från alla listor**. Personen försvinner från alla listor och hålls utanför när adressen skrivs, klistras in eller importeras igen. **Alla kontakter › Avregistrerade** visar alla, tar emot hela domäner som `@example.com` och låter dig tillåta någon igen.

## Ångra, historik och säkerhetskopior

Varje ändring kan ångras med `Ctrl+Z` och göras om med `Ctrl+Y`, även med pilarna nere till höger.

Varje lista har en **historik**: vem som kom till, vem som lämnade, när och genom vad. **Gå tillbaka till före** gör listan som den var före en ändring, även med personer som sedan dess har lämnat alla listor.

Dina listor sparas vid varje ändring. Föregående version och en kopia per dag i två veckor sparas som säkerhetskopior i mappen som visas under **Inställningar › Listor och adresser**.

## Kontrollera adresser

**Kontrollera** ovanför tabellen går igenom listans adresser (på **Alla kontakter**, alla):

- adresser som inte kan vara rätt,
- domäner som ser felstavade ut, som `gmial.com`, med rättelsen ett klick bort,
- när du väljer **Slå upp**: domäner som inte finns eller inte tar emot e-post. Bara domännamnen frågas efter, via ditt nätverks namnserver.

## Outlook

Slå på **Outlook** under **E-postappar**. Varje lista blir en kontaktgrupp och varje person en kontakt, i en kontaktmapp som heter *Mosaiq Studio*. Några sekunder efter varje ändring uppdateras Outlook. Skriv en listas namn i **Till** så fyller Outlook i alla.

- **Konto** väljer postlådan eller datafilen som listorna hamnar i. Nya Outlook föreslår en lista bara när du skriver från kontot den ligger i: med **Alla konton** hamnar listorna i alla konton du har lagt till, så de finns där vilket konto du än skriver från.
- **Lägg listorna** väljer mellan en egen mapp, grupper i Kontakter med personerna i *Mosaiq Studio*, eller allt i Kontakter. För nya Outlook, Outlook på webben och Teams väljer du ett av de två sista: de använder bara kontaktlistor i huvudmappen Kontakter.
- **Kategorier i listornas färger** ger varje grupp och dess personer en kategori med listans namn.

Det fungerar med klassiska Outlook. Med en Exchange- eller Microsoft 365-postlåda visar nya Outlook och Outlook på webben samma grupper. Outlook kan fråga en gång om Mosaiq Studio får komma åt det: välj *Tillåt*.

## Thunderbird

Slå på **Thunderbird** och kryssa i profilerna. Mosaiq Studio lägger till en adressbok som heter *Mosaiq Studio* med en e-postlista per lista. Den är skrivskyddad i Thunderbird, så dina listor redigeras bara här. Thunderbird läser den vid start: ändringar medan programmet är öppet syns efter nästa start.

## Levande adressbok

Den **levande adressboken** (CardDAV) delar dina listor med e-postappar på den här datorn som stöder CardDAV, som Thunderbird, eM Client, Evolution eller Outlook med tillägget CalDav Synchronizer. Slå på den och lägg till den en gång i e-postappen med adressen, användarnamnet och lösenordet från kortet. Därefter följer appen varje ändring av sig själv.

Adressboken nås bara från den här datorn, kräver lösenordet och är skrivskyddad. Thunderbird visar personerna men inte grupperna: slå på **Även en adressbok per lista** för att se varje lista som en egen adressbok.

## Alla andra e-postappar

**Exportera…** skriver dina listor för vilken annan app som helst:

| Format | För |
| --- | --- |
| Excel | Ett blad per lista |
| CSV | Alla kalkylprogram och databaser |
| Google Kontakter-CSV | Gmail: varje lista blir en etikett |
| Outlook-CSV | Nya Outlook och Outlook.com: varje lista blir en kategori |
| vCard 3.0 / 4.0 | Apple Mail, iCloud, eM Client, Mailbird och andra, med grupper |
| LDIF | Thunderbird på en annan dator, Evolution |

Sidan **E-postappar** förklarar för varje app var filen ska importeras.

## Inställningar

**Inställningar** (`Ctrl+,`) har en sökning uppe till vänster och de här avsnitten:

- **Utseende**: tema, accentfärg, språk, storlek på fönstrets innehåll, sidnamn och mindre rörelse.
- **Listor och adresser**: listornas ordning, att öppna den senaste listan, fråga innan något tas bort, påpeka stavfel och var dina listor sparas.
- **Skriva mejl**: Hemlig kopia eller Till, avgränsaren för kopierade adresser och ett ämne för nya mejl.
- **E-postappar**: hur länge det väntas före synkronisering och om misslyckade synkroniseringar ska rapporteras.
- **Import och export**: datumet i namnen på exporterade filer.
- **Uppdateringar och hjälp**: nya versioner, den här handboken, kortkommandona och återställning av inställningarna.

## Kortkommandon

| Tangent | Vad den gör |
| --- | --- |
| `Ctrl+1` … `Ctrl+3` | Gå till Listor, Alla kontakter eller E-postappar |
| `Ctrl+N` | Ny lista |
| `Ctrl+I` | Importera från en fil |
| `Ctrl+L` | Lägg till adresser i den öppna listan |
| `Ctrl+F` | Sök i listan |
| `Ctrl+Shift+F` | Hitta en lista |
| `Ctrl+Enter` | Skriv ett mejl till listan |
| `Ctrl+Shift+C` | Kopiera alla adresser |
| `F2` | Byt namn på listan |
| `Del` | Ta bort de markerade adresserna |
| `Ctrl+Z` / `Ctrl+Y` | Ångra / gör om |
| `Ctrl+,` | Inställningar |
| `F1` | Den här handboken |

## Dina uppgifter

Allt stannar på den här datorn, i mappen som visas under **Inställningar › Listor och adresser**. Ingenting laddas upp. Mosaiq Studio går bara ut på nätet för att leta efter uppdateringar och, när du ber om det, för att slå upp domänerna för adresser. Uppdateringarna kommer från projektets releaser på GitHub och är signerade, så att bara äkta installeras.
