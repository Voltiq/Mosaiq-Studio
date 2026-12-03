# A Mosaiq Studio kézikönyve

A Mosaiq Studio egy helyen tartja a levelezőlistáit: a csapata, klubja, osztálya vagy ügyfelei tagjait, elnevezett listákba gyűjtve. Innen kerülnek az Outlookba, a Thunderbirdbe és minden más levelezőprogramba, és ott maguktól naprakészek maradnak. Ez a kézikönyv először végigmegy az ablakon, aztán azon, amit a leggyakrabban csinál.

## Az ablak

- **A bal oldali sáv** a három oldal között vált: **Listák**, **Minden névjegy** és **Levelezőprogramok**. Alul vannak a **Beállítások**. A felső gomb elrejti az oldalneveket, hogy több hely legyen.
- **Listák** balra a listáit, jobbra a megnyitott listát mutatja: a nevét, a leírását, a címek hozzáadására szolgáló mezőt és a tagok táblázatát.
- **Minden névjegy** mindenkit egyszer mutat, akárhány listán szerepel.
- **Levelezőprogramok** összekapcsolja az Outlookot, a Thunderbirdöt és más levelezőprogramokat.
- **Az alsó sáv** megszámolja a listákat és címeket, mutatja, mikor frissültek utoljára a levelezőprogramok, és itt van a Visszavonás és az Újra.

## Listák

Új listát a `Ctrl+N` billentyűkkel vagy a listák feletti **+** gombbal hozhat létre, majd beírja a nevét. A név alá feljegyezheti, mire való a lista. A név melletti színes kör a lista színét választja, amely az Outlookban a kategóriája színe is lesz.

Jobb gombbal egy listára (vagy a jobb felső **…** gombbal) átnevezheti, kettőzheti, egyesítheti egy másikkal, összehasonlíthatja egy másikkal, megnézheti az előzményeit, ellenőrizheti a címeit vagy törölheti. Törlés előtt rákérdez, és a `Ctrl+Z` visszahozza a listát.

A listák feletti nyilas gomb rendezi őket: létrehozás sorrendjében, név, méret vagy utolsó módosítás szerint.

## Címek hozzáadása

Kattintson a táblázat feletti mezőbe (`Ctrl+L`), írjon vagy illesszen be, és nyomja meg az `Enter` billentyűt. Bármilyen forma működik:

- `anna@firma.de, ben@firma.de` és `;` jellel vagy új sorral elválasztott felsorolások
- `Anna Schmidt <anna@firma.de>` és `"Müller, Ben" <ben@firma.de>`
- Excelből másolt teljes sorok, vagy egy e-mail címsorai

A nevek megmaradnak, a listán már szereplő címeket kihagyja, a biztosan hibás címeket pirossal jelöli. Aki több listán szerepel, egyetlen névjegy: javítsa egyszer a nevét vagy címét, és mindenhol megváltozik.

## Importálás

A listák alatti **Importálás…** (`Ctrl+I`) vagy az ablakra húzott fájl Excel- (`.xlsx`, `.xls`, `.ods`), CSV-, vCard-, LDIF- és szöveges fájlokat olvas. Az importálás ablaka kitalálja, melyik oszlopban van a cím, a név, a cég és így tovább; minden választás módosítható importálás előtt. A címek új listába, meglévő listába vagy egy oszlop minden értékéhez külön listába kerülnek, például osztályonként egy listába.

Ugyanebből a menüből behozhatja az **Outlookban** már meglévő névjegycsoportjait vagy a **Thunderbird** levelezőlistáit: jelölje be a kívánt csoportokat, és mindegyikből lista lesz.

## A személyek és adataik

Kattintson a sor végén lévő ceruzára (vagy jobb gomb › **Részletek…**), és megnézheti, módosíthatja valaki nevét, címét, cégét, osztályát, telefonszámát és megjegyzését. Egy névre vagy címre duplán kattintva közvetlenül a táblázatban módosíthatja.

Ha a személyeknek van cégük vagy osztályuk, a táblázat **Cég** oszlopot mutat. A táblázat feletti **Szűrés** egy cégre vagy osztályra szűkít, a keresés pedig neveket, címeket és minden adatot megtalál.

## Okos listák

Az okos lista magától töltődik fel. Hozzon létre egyet a listák feletti ✦ gombbal, és válassza ki:

- a listákat, ahonnan a tagjai jönnek, és hogy **bármelyikben** vagy **mindegyikben** benne kell-e lenniük (ha nem választ, mindenki),
- azokat a listákat, amelyek tagjai kimaradnak,
- feltételeket, például *Cég egyenlő Nordwind* vagy *Domain egyenlő gmx.de*.

Választás közben látja, hány személy felel meg. Ettől kezdve az okos lista magától követ minden változást, és bármely más listához hasonlóan eljut a levelezőprogramokba. A menüjében az **Átalakítás normál listává** megtartja a jelenlegi tagjait.

## Írás egy listának

Az **E-mail írása** új e-mailt nyit a levelezőprogramban a lista minden tagjával, **titkos másolatban**, hogy ne lássák egymást (vagy a **Címzett** mezőben; ezt a **Beállítások › E-mailek írása** alatt választhatja). A `Ctrl+Enter` ugyanezt teszi. A gomb melletti nyíl mindkettőt felkínálja, a **Minden cím másolása** (`Ctrl+Shift+C`) pedig a vágólapra teszi őket, hogy bárhová beilleszthesse. Ha csak egyeseknek írna, előbb jelölje ki a soraikat.

## Leiratkozottak

Ha valaki kéri, hogy vegye le a listáiról, kattintson rá jobb gombbal, és válassza a **Leiratkoztatás minden listáról** lehetőséget. Kikerül minden listáról, és kimarad, valahányszor újra beírják, beillesztik vagy importálják. A **Minden névjegy › Leiratkozottak** mindenkit mutat, teljes domaineket is elfogad, például `@example.com`, és itt újra engedélyezhet valakit.

## Visszavonás, előzmények és biztonsági másolatok

Minden módosítás visszavonható a `Ctrl+Z` billentyűkkel és újra végrehajtható a `Ctrl+Y` billentyűkkel, a jobb alsó nyilakkal is.

Minden lista vezeti az **előzményeit**: ki lépett be, ki lépett ki, mikor és milyen művelettel. A **Vissza az előttre** visszaállítja a listát egy módosítás előtti állapotra, még azokkal a személyekkel is, akik azóta minden listát elhagytak.

A listák minden módosításkor mentésre kerülnek. Az előző verzió és két héten át napi egy másolat biztonsági másolatként megmarad abban a mappában, amely a **Beállítások › Listák és címek** alatt látható.

## Címek ellenőrzése

A táblázat feletti **Ellenőrzés** átnézi a lista címeit (a **Minden névjegy** oldalon mindet):

- a biztosan hibás címeket,
- az elgépeltnek tűnő domaineket, például `gmial.com`, egy kattintásnyira a javítással,
- ha a **Lekérdezés** lehetőséget választja, a nem létező vagy levelet nem fogadó domaineket. Csak a domainnevekre kérdez rá, a hálózat névkiszolgálóján keresztül.

## Outlook

Kapcsolja be az **Outlookot** a **Levelezőprogramok** oldalon. Minden lista névjegycsoport, minden személy névjegy lesz egy *Mosaiq Studio* nevű névjegymappában. Minden módosítás után néhány másodperccel az Outlook frissül. Írja be egy lista nevét a **Címzett** mezőbe, és az Outlook mindenkit kitölt.

- A **Fiók** kiválasztja a postafiókot vagy adatfájlt, ahová a listák kerülnek. Az új Outlook csak akkor ajánl fel egy listát, ha abból a fiókból ír, amelyben van: a **Minden fiók** választásával a listák minden beállított fiókba bekerülnek, így bármelyikből ír, ott vannak.
- **A listák helye** választ a saját mappa, a Névjegyekben lévő csoportok és a *Mosaiq Studio* mappában lévő személyek, illetve a minden a Névjegyekben lehetőségek között. Az új Outlookhoz, a webes Outlookhoz és a Teamshez az utolsó kettő közül válasszon: ezek csak a fő Névjegyek mappa névjegylistáit használják.
- A **Kategóriák a listák színeiben** minden csoportnak és tagjainak a lista nevét viselő kategóriát ad.

Ez a klasszikus Outlookkal működik. Exchange- vagy Microsoft 365-postafióknál az új Outlook és a webes Outlook ugyanazokat a csoportokat mutatja. Az Outlook egyszer megkérdezheti, hozzáférhet-e a Mosaiq Studio: válassza az *Engedélyezés* lehetőséget.

## Thunderbird

Kapcsolja be a **Thunderbirdöt**, és jelölje be a profilokat. A Mosaiq Studio hozzáad egy *Mosaiq Studio* nevű címjegyzéket, listánként egy levelezőlistával. A Thunderbirdben csak olvasható, így a listáit csak itt szerkeszti. A Thunderbird indításkor olvassa be: a nyitva tartása alatt végzett módosítások a következő indítás után jelennek meg.

## Élő címjegyzék

Az **élő címjegyzék** (CardDAV) megosztja a listáit a gép CardDAV-ot támogató levelezőprogramjaival, például a Thunderbirddel, az eM Clienttel, az Evolutionnel vagy a CalDav Synchronizer bővítményes Outlookkal. Kapcsolja be, majd adja hozzá egyszer a levelezőprogramban a kártyán látható címmel, felhasználónévvel és jelszóval. Ettől kezdve a program magától követ minden változást.

A címjegyzék csak erről a gépről érhető el, jelszót kér, és csak olvasható. A Thunderbird a személyeket mutatja, a csoportokat nem: kapcsolja be a **Listánként egy címjegyzék is** lehetőséget, hogy minden listát külön címjegyzékként lásson.

## Minden más levelezőprogram

Az **Exportálás…** bármely más program számára kiírja a listáit:

| Formátum | Mire |
| --- | --- |
| Excel | Listánként egy munkalap |
| CSV | Bármilyen táblázatkezelő vagy adatbázis |
| Google Névjegyek CSV | Gmail: minden listából címke lesz |
| Outlook CSV | Az új Outlook és az Outlook.com: minden listából kategória lesz |
| vCard 3.0 / 4.0 | Apple Mail, iCloud, eM Client, Mailbird és mások, csoportokkal |
| LDIF | Thunderbird egy másik gépen, Evolution |

A **Levelezőprogramok** oldal minden programnál elmagyarázza, hová kell importálni a fájlt.

## Beállítások

A **Beállítások** (`Ctrl+,`) bal felső sarkában keresés van, és ezek a részek:

- **Megjelenés**: téma, kiemelőszín, nyelv, az ablak tartalmának mérete, oldalnevek és kevesebb mozgás.
- **Listák és címek**: a listák sorrendje, az utolsó lista megnyitása, kérdés törlés előtt, elgépelések jelzése és a listák helye.
- **E-mailek írása**: titkos másolat vagy Címzett, a másolt címek elválasztója és az új e-mailek tárgya.
- **Levelezőprogramok**: mennyit várjon a szinkronizálás előtt, és jelezze-e a sikertelen szinkronizálásokat.
- **Importálás és exportálás**: a dátum az exportált fájlok nevében.
- **Frissítések és súgó**: új verziók, ez a kézikönyv, a billentyűparancsok és a beállítások visszaállítása.

## Billentyűparancsok

| Billentyű | Mit csinál |
| --- | --- |
| `Ctrl+1` … `Ctrl+3` | Ugrás a Listák, Minden névjegy vagy Levelezőprogramok oldalra |
| `Ctrl+N` | Új lista |
| `Ctrl+I` | Importálás fájlból |
| `Ctrl+L` | Címek hozzáadása a megnyitott listához |
| `Ctrl+F` | Keresés a listában |
| `Ctrl+Shift+F` | Lista keresése |
| `Ctrl+Enter` | E-mail írása a listának |
| `Ctrl+Shift+C` | Minden cím másolása |
| `F2` | A lista átnevezése |
| `Del` | A kijelölt címek eltávolítása |
| `Ctrl+Z` / `Ctrl+Y` | Visszavonás / újra |
| `Ctrl+,` | Beállítások |
| `F1` | Ez a kézikönyv |

## Az adatai

Minden ezen a gépen marad, abban a mappában, amely a **Beállítások › Listák és címek** alatt látható. Semmi sem kerül feltöltésre. A Mosaiq Studio csak a frissítések kereséséhez, és ha kéri, a címek domainjeinek lekérdezéséhez megy az internetre. A frissítések a projekt GitHub-kiadásaiból származnak, és alá vannak írva, így csak a valódiak települnek.
