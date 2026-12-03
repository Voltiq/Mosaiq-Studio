# Příručka Mosaiq Studia

Mosaiq Studio drží vaše distribuční seznamy na jednom místě: lidi z vašeho týmu, klubu, třídy nebo zákazníky, shromážděné do pojmenovaných seznamů. Odtud se dostanou do Outlooku, Thunderbirdu a každé jiné poštovní aplikace a sami tam zůstávají aktuální. Tato příručka nejprve projde okno a potom to, co děláte nejčastěji.

## Okno

- **Lišta vlevo** přepíná mezi třemi stránkami: **Seznamy**, **Všechny kontakty** a **Poštovní aplikace**. Dole je **Nastavení**. Tlačítko nahoře skryje názvy stránek, aby bylo víc místa.
- **Seznamy** ukazuje vlevo vaše seznamy a vpravo otevřený seznam: název, popis, pole pro přidání adres a tabulku se všemi lidmi.
- **Všechny kontakty** ukazují každou osobu jen jednou, ať je v jakýchkoli seznamech.
- **Poštovní aplikace** propojují Outlook, Thunderbird a další poštovní aplikace.
- **Lišta dole** počítá seznamy a adresy, ukazuje, kdy byly poštovní aplikace naposledy aktualizovány, a má Zpět a Znovu.

## Seznamy

Seznam vytvoříte klávesami `Ctrl+N` nebo tlačítkem **+** nad seznamy a napíšete jeho název. Pod název můžete poznamenat, k čemu seznam slouží. Barevný kruh vedle názvu volí barvu seznamu, která se v Outlooku stane i barvou jeho kategorie.

Pravým tlačítkem na seznamu (nebo **…** vpravo nahoře) ho můžete přejmenovat, duplikovat, sloučit do jiného, porovnat s jiným, zobrazit jeho historii, zkontrolovat jeho adresy nebo ho smazat. Před smazáním se aplikace zeptá a `Ctrl+Z` seznam vrátí.

Tlačítko se šipkami nad seznamy je řadí: podle pořadí vytvoření, podle názvu, velikosti nebo poslední změny.

## Přidávání adres

Klikněte do pole nad tabulkou (`Ctrl+L`), napište nebo vložte adresy a stiskněte `Enter`. Funguje jakákoli forma:

- `anna@firma.de, ben@firma.de` a seznamy oddělené `;` nebo novými řádky
- `Anna Schmidt <anna@firma.de>` a `"Müller, Ben" <ben@firma.de>`
- celé řádky zkopírované z Excelu nebo řádky s adresami z e-mailu

Jména zůstanou, adresy, které už v seznamu jsou, se přeskočí a adresy, které nemohou být správné, se označí červeně. Osoba ve více seznamech je jeden kontakt: opravte jméno nebo adresu jednou a změní se všude.

## Import

**Importovat…** pod seznamy (`Ctrl+I`) nebo soubor přetažený do okna čte Excel (`.xlsx`, `.xls`, `.ods`), CSV, vCard, LDIF a textové soubory. Dialog importu odhadne, ve kterém sloupci je adresa, jméno, firma a tak dále; každou volbu lze před importem změnit. Adresy půjdou do nového seznamu, do existujícího nebo do jednoho seznamu pro každou hodnotu sloupce, například jeden seznam na oddělení.

Ze stejné nabídky můžete převzít skupiny kontaktů, které už máte v **Outlooku**, nebo poštovní seznamy z **Thunderbirdu**: zaškrtněte požadované skupiny a z každé bude seznam.

## Osoby a jejich údaje

Klikněte na tužku na konci řádku (nebo pravé tlačítko › **Podrobnosti…**) a uvidíte a změníte jméno, adresu, firmu, oddělení, telefon a poznámky osoby. Dvojklikem na jméno nebo adresu je změníte přímo v tabulce.

Když mají lidé firmu nebo oddělení, tabulka ukáže sloupec **Firma**. **Filtr** nad tabulkou ji zúží na jednu firmu nebo oddělení a hledání najde jména, adresy i všechny údaje.

## Chytré seznamy

Chytrý seznam se plní sám. Vytvořte ho tlačítkem ✦ nad seznamy a zvolte:

- seznamy, ze kterých pocházejí jeho osoby, a zda musí být v **kterémkoli** nebo ve **všech** z nich (bez výběru to jsou všichni),
- seznamy, jejichž osoby zůstanou venku,
- podmínky jako *Firma je Nordwind* nebo *Doména je gmx.de*.

Během výběru vidíte, kolik lidí odpovídá. Od té chvíle chytrý seznam sám sleduje každou změnu a jde do poštovních aplikací jako každý jiný seznam. **Udělat z něj běžný seznam** v jeho nabídce ponechá lidi, které má právě teď.

## Psaní seznamu

**Napsat e-mail** otevře v poštovní aplikaci nový e-mail se všemi ze seznamu, ve **Skryté kopii**, aby se navzájem neviděli (nebo v poli **Komu**; volí se v **Nastavení › Psaní e-mailů**). `Ctrl+Enter` dělá totéž. Šipka vedle tlačítka nabízí obojí a **Kopírovat všechny adresy** (`Ctrl+Shift+C`) je dá do schránky, abyste je mohli kamkoli vložit. Chcete-li psát jen některým, nejprve vyberte jejich řádky.

## Odhlášení

Když vás někdo požádá o vyřazení ze seznamů, klikněte na něj pravým tlačítkem a zvolte **Odhlásit ze všech seznamů**. Zmizí ze všech seznamů a bude vynechán, kdykoli ho znovu napíšete, vložíte nebo importujete. **Všechny kontakty › Odhlášení** ukazuje všechny, přijímá celé domény jako `@example.com` a dovoluje někoho znovu povolit.

## Zpět, historie a zálohy

Každou změnu vrátíte klávesami `Ctrl+Z` a zopakujete klávesami `Ctrl+Y`, také šipkami vpravo dole.

Každý seznam má **historii**: kdo přibyl, kdo odešel, kdy a jakou akcí. **Vrátit do stavu předtím** obnoví seznam do stavu před změnou, i s lidmi, kteří mezitím opustili všechny seznamy.

Seznamy se ukládají při každé změně. Předchozí verze a jedna kopie denně za dva týdny zůstávají jako zálohy ve složce uvedené v **Nastavení › Seznamy a adresy**.

## Kontrola adres

**Zkontrolovat** nad tabulkou projde adresy seznamu (na stránce **Všechny kontakty** všechny):

- adresy, které nemohou být správné,
- domény, které vypadají jako překlep, třeba `gmial.com`, s opravou na jedno kliknutí,
- když zvolíte **Ověřit**, domény, které neexistují nebo nepřijímají poštu. Dotazují se jen názvy domén, přes jmenný server vaší sítě.

## Outlook

Zapněte **Outlook** v části **Poštovní aplikace**. Každý seznam se stane skupinou kontaktů a každá osoba kontaktem ve složce kontaktů s názvem *Mosaiq Studio*. Pár sekund po každé změně se Outlook aktualizuje. Napište název seznamu do pole **Komu** a Outlook doplní všechny.

- **Účet** volí schránku nebo datový soubor, do kterého seznamy půjdou. Nový Outlook nabízí seznam, jen když píšete z účtu, ve kterém je: s volbou **Všechny účty** se seznamy dostanou do každého nastaveného účtu, takže jsou k dispozici, ať píšete z kteréhokoli.
- **Umístit seznamy** volí mezi vlastní složkou, skupinami v Kontaktech s lidmi v *Mosaiq Studio*, nebo vším v Kontaktech. Pro nový Outlook, Outlook na webu a Teams zvolte jednu z posledních dvou možností: používají jen seznamy kontaktů v hlavní složce Kontakty.
- **Kategorie v barvách seznamů** dá každé skupině a jejím lidem kategorii s názvem seznamu.

Funguje to s klasickým Outlookem. Se schránkou Exchange nebo Microsoft 365 ukazují stejné skupiny i nový Outlook a Outlook na webu. Outlook se může jednou zeptat, zda smí Mosaiq Studio přistupovat: zvolte *Povolit*.

## Thunderbird

Zapněte **Thunderbird** a zaškrtněte profily. Mosaiq Studio přidá adresář s názvem *Mosaiq Studio* s jedním poštovním seznamem na každý seznam. V Thunderbirdu je jen pro čtení, takže seznamy upravujete jen zde. Thunderbird ho čte při spuštění: změny provedené, když je otevřený, se ukážou po dalším spuštění.

## Živý adresář

**Živý adresář** (CardDAV) sdílí vaše seznamy s poštovními aplikacemi na tomto počítači, které podporují CardDAV, třeba Thunderbird, eM Client, Evolution nebo Outlook s doplňkem CalDav Synchronizer. Zapněte ho a jednou ho v poštovní aplikaci přidejte s adresou, uživatelským jménem a heslem z karty. Od té chvíle aplikace sama sleduje každou změnu.

Adresář je dostupný jen z tohoto počítače, vyžaduje heslo a je jen pro čtení. Thunderbird ukazuje osoby, ale ne skupiny: zapněte **Navíc jeden adresář na seznam**, abyste každý seznam viděli jako samostatný adresář.

## Každá jiná poštovní aplikace

**Exportovat…** zapíše seznamy pro jakoukoli jinou aplikaci:

| Formát | Pro |
| --- | --- |
| Excel | Jeden list na seznam |
| CSV | Jakoukoli tabulku nebo databázi |
| CSV Kontaktů Google | Gmail: z každého seznamu je štítek |
| CSV Outlooku | Nový Outlook a Outlook.com: z každého seznamu je kategorie |
| vCard 3.0 / 4.0 | Apple Mail, iCloud, eM Client, Mailbird a další, se skupinami |
| LDIF | Thunderbird na jiném počítači, Evolution |

Stránka **Poštovní aplikace** u každé aplikace vysvětluje, kam soubor importovat.

## Nastavení

**Nastavení** (`Ctrl+,`) má vlevo nahoře hledání a tyto části:

- **Vzhled**: motiv, barva zvýraznění, jazyk, velikost obsahu okna, názvy stránek a méně pohybu.
- **Seznamy a adresy**: pořadí seznamů, otevření posledního seznamu, dotaz před smazáním, upozorňování na překlepy a kde jsou seznamy uložené.
- **Psaní e-mailů**: Skrytá kopie nebo Komu, oddělovač kopírovaných adres a předmět nových e-mailů.
- **Poštovní aplikace**: jak dlouho čekat před synchronizací a zda hlásit neúspěšné synchronizace.
- **Import a export**: datum v názvech exportovaných souborů.
- **Aktualizace a nápověda**: nové verze, tato příručka, klávesové zkratky a obnovení nastavení.

## Klávesové zkratky

| Klávesa | Co dělá |
| --- | --- |
| `Ctrl+1` … `Ctrl+3` | Přejít na Seznamy, Všechny kontakty nebo Poštovní aplikace |
| `Ctrl+N` | Nový seznam |
| `Ctrl+I` | Importovat ze souboru |
| `Ctrl+L` | Přidat adresy do otevřeného seznamu |
| `Ctrl+F` | Hledat v seznamu |
| `Ctrl+Shift+F` | Najít seznam |
| `Ctrl+Enter` | Napsat e-mail seznamu |
| `Ctrl+Shift+C` | Kopírovat všechny adresy |
| `F2` | Přejmenovat seznam |
| `Del` | Odebrat vybrané adresy |
| `Ctrl+Z` / `Ctrl+Y` | Zpět / znovu |
| `Ctrl+,` | Nastavení |
| `F1` | Tato příručka |

## Vaše data

Vše zůstává na tomto počítači, ve složce uvedené v **Nastavení › Seznamy a adresy**. Nic se nenahrává. Mosaiq Studio se připojuje k internetu jen kvůli hledání aktualizací a, když o to požádáte, kvůli ověření domén adres. Aktualizace pocházejí z vydání projektu na GitHubu a jsou podepsané, takže se nainstalují jen pravé.
