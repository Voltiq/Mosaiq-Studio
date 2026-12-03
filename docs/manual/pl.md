# Instrukcja Mosaiq Studio

Mosaiq Studio trzyma Twoje listy mailingowe w jednym miejscu: osoby z zespołu, klubu, klasy czy grona klientów, zebrane w nazwanych listach. Stąd trafiają do Outlooka, Thunderbirda i każdej innej aplikacji pocztowej i same pozostają tam aktualne. Ta instrukcja przechodzi najpierw przez okno, a potem przez to, co robisz najczęściej.

## Okno

- **Pasek po lewej** przełącza między trzema stronami: **Listy**, **Wszystkie kontakty** i **Aplikacje pocztowe**. Na dole są **Ustawienia**. Przycisk u góry ukrywa nazwy stron, aby zrobić miejsce.
- **Listy** pokazuje po lewej Twoje listy, a po prawej otwartą listę: nazwę, opis, pole do dodawania adresów i tabelę ze wszystkimi osobami.
- **Wszystkie kontakty** pokazuje każdą osobę raz, niezależnie od tego, na ilu listach jest.
- **Aplikacje pocztowe** łączy Outlooka, Thunderbirda i inne aplikacje pocztowe.
- **Pasek na dole** liczy listy i adresy, pokazuje, kiedy ostatnio zaktualizowano aplikacje pocztowe, i ma Cofnij oraz Ponów.

## Listy

Utwórz listę skrótem `Ctrl+N` lub przyciskiem **+** nad listami i wpisz jej nazwę. Pod nazwą możesz zapisać, do czego służy lista. Kolorowe kółko obok nazwy wybiera kolor listy, który w Outlooku staje się też kolorem jej kategorii.

Kliknij listę prawym przyciskiem (albo **…** w prawym górnym rogu), aby zmienić jej nazwę, zduplikować ją, scalić z inną, porównać z inną, zobaczyć jej historię, sprawdzić jej adresy lub ją usunąć. Przed usunięciem pojawia się pytanie, a `Ctrl+Z` przywraca listę.

Przycisk ze strzałkami nad listami je sortuje: w kolejności utworzenia, według nazwy, rozmiaru lub ostatniej zmiany.

## Dodawanie adresów

Kliknij pole nad tabelą (`Ctrl+L`), wpisz lub wklej adresy i naciśnij `Enter`. Działa każda forma:

- `anna@firma.de, ben@firma.de` oraz listy rozdzielone `;` lub nowymi wierszami
- `Anna Schmidt <anna@firma.de>` i `"Müller, Ben" <ben@firma.de>`
- całe wiersze skopiowane z Excela albo wiersze adresowe wiadomości

Nazwiska są zachowywane, adresy, które już są na liście, są pomijane, a te, które nie mogą być poprawne, są oznaczane na czerwono. Osoba z kilku list to jeden kontakt: popraw jej nazwę lub adres raz, a zmieni się wszędzie.

## Importowanie

**Importuj…** pod listami (`Ctrl+I`) albo plik upuszczony na okno odczytuje Excela (`.xlsx`, `.xls`, `.ods`), CSV, vCard, LDIF i pliki tekstowe. Okno importu odgaduje, która kolumna zawiera adres, nazwę, firmę i tak dalej; każdy wybór można zmienić przed importem. Adresy trafiają do nowej listy, istniejącej listy albo do jednej listy na każdą wartość kolumny, na przykład jednej listy na dział.

W tym samym menu możesz przenieść grupy kontaktów, które masz już w **Outlooku**, lub listy dystrybucyjne z **Thunderbirda**: zaznacz potrzebne grupy, a każda stanie się listą.

## Osoby i ich dane

Kliknij ołówek na końcu wiersza (lub prawy przycisk › **Szczegóły…**), aby zobaczyć i zmienić nazwę, adres, firmę, dział, telefon i notatki osoby. Dwukrotne kliknięcie nazwy lub adresu pozwala zmienić je od razu w tabeli.

Gdy osoby mają firmę lub dział, tabela pokazuje kolumnę **Firma**. **Filtruj** nad tabelą zawęża ją do jednej firmy lub działu, a wyszukiwanie znajduje nazwy, adresy i wszystkie dane.

## Listy inteligentne

Lista inteligentna wypełnia się sama. Utwórz ją przyciskiem ✦ nad listami i wybierz:

- listy, z których pochodzą jej osoby, oraz czy mają być na **dowolnej** czy na **wszystkich** z nich (brak wyboru oznacza wszystkich),
- listy, których osoby pozostają poza nią,
- warunki takie jak *Firma jest Nordwind* lub *Domena jest gmx.de*.

Podczas wybierania widzisz, ile osób pasuje. Od tej chwili lista inteligentna sama śledzi każdą zmianę i trafia do aplikacji pocztowych jak każda inna lista. **Zmień w zwykłą listę** w jej menu zachowuje osoby, które ma teraz.

## Pisanie do listy

**Napisz wiadomość** otwiera nową wiadomość w aplikacji pocztowej ze wszystkimi osobami z listy, w polu **UDW**, aby się nie widziały (albo w polu **Do**; wybór w **Ustawienia › Pisanie wiadomości**). `Ctrl+Enter` robi to samo. Strzałka obok przycisku oferuje oba warianty, a **Kopiuj wszystkie adresy** (`Ctrl+Shift+C`) umieszcza je w schowku do wklejenia gdziekolwiek. Zaznacz najpierw wiersze, aby napisać tylko do nich.

## Wypisani

Gdy ktoś poprosi o usunięcie z list, kliknij tę osobę prawym przyciskiem i wybierz **Wypisz ze wszystkich list**. Znika ze wszystkich list i jest pomijana za każdym razem, gdy zostanie znowu wpisana, wklejona lub zaimportowana. **Wszystkie kontakty › Wypisani** pokazuje wszystkich, przyjmuje całe domeny, np. `@example.com`, i pozwala ponownie kogoś dopuścić.

## Cofanie, historia i kopie zapasowe

Każdą zmianę można cofnąć skrótem `Ctrl+Z` i ponowić skrótem `Ctrl+Y`, także strzałkami w prawym dolnym rogu.

Każda lista ma **historię**: kto dołączył, kto odszedł, kiedy i w wyniku czego. **Wróć do stanu sprzed** przywraca listę do stanu sprzed zmiany, także z osobami, które w międzyczasie opuściły wszystkie listy.

Listy są zapisywane przy każdej zmianie. Poprzednia wersja i jedna kopia dziennie z dwóch tygodni są przechowywane jako kopie zapasowe w folderze wskazanym w **Ustawienia › Listy i adresy**.

## Sprawdzanie adresów

**Sprawdź** nad tabelą przegląda adresy listy (na stronie **Wszystkie kontakty** wszystkie):

- adresy, które nie mogą być poprawne,
- domeny, które wyglądają na wpisane z literówką, np. `gmial.com`, z poprawką o jedno kliknięcie,
- po wybraniu **Sprawdź** w oknie domen: domeny, które nie istnieją lub nie przyjmują poczty. Pytane są tylko nazwy domen, przez serwer nazw Twojej sieci.

## Outlook

Włącz **Outlook** w sekcji **Aplikacje pocztowe**. Każda lista staje się grupą kontaktów, a każda osoba kontaktem w folderze kontaktów o nazwie *Mosaiq Studio*. Kilka sekund po każdej zmianie Outlook jest aktualizowany. Wpisz nazwę listy w polu **Do**, a Outlook wstawi wszystkich.

- **Konto** wybiera skrzynkę lub plik danych, do którego trafiają listy. Nowy Outlook podpowiada listę tylko wtedy, gdy piszesz z konta, w którym się znajduje: przy **Wszystkie konta** listy trafiają do każdego skonfigurowanego konta, więc są dostępne niezależnie od tego, z którego piszesz.
- **Umieść listy** wybiera między własnym folderem, grupami w Kontaktach z osobami w *Mosaiq Studio* albo wszystkim w Kontaktach. Dla nowego Outlooka, Outlooka w sieci Web i Teams wybierz jedną z dwóch ostatnich opcji: używają tylko list kontaktów z głównego folderu Kontakty.
- **Kategorie w kolorach list** nadaje każdej grupie i jej osobom kategorię o nazwie listy.

Działa to z klasycznym Outlookiem. Przy skrzynce Exchange lub Microsoft 365 nowy Outlook i Outlook w przeglądarce pokazują te same grupy. Outlook może raz zapytać, czy Mosaiq Studio może uzyskać dostęp: wybierz *Zezwalaj*.

## Thunderbird

Włącz **Thunderbird** i zaznacz profile. Mosaiq Studio dodaje książkę adresową o nazwie *Mosaiq Studio* z jedną listą dystrybucyjną na każdą listę. W Thunderbirdzie jest tylko do odczytu, więc listy edytujesz tylko tutaj. Thunderbird odczytuje ją przy uruchomieniu: zmiany wprowadzone, gdy jest otwarty, pojawią się po następnym uruchomieniu.

## Książka adresowa na żywo

**Książka adresowa na żywo** (CardDAV) udostępnia listy aplikacjom pocztowym na tym komputerze, które obsługują CardDAV, takim jak Thunderbird, eM Client, Evolution czy Outlook z dodatkiem CalDav Synchronizer. Włącz ją, a potem dodaj raz w aplikacji pocztowej z adresem, nazwą użytkownika i hasłem z karty. Od tej chwili aplikacja sama śledzi każdą zmianę.

Książka adresowa jest dostępna tylko z tego komputera, wymaga hasła i jest tylko do odczytu. Thunderbird pokazuje osoby, ale nie grupy: włącz **Dodatkowo jedna książka adresowa na listę**, aby widzieć każdą listę jako osobną książkę.

## Każda inna aplikacja pocztowa

**Eksportuj…** zapisuje listy dla każdej innej aplikacji:

| Format | Dla |
| --- | --- |
| Excel | Jeden arkusz na listę |
| CSV | Każdy arkusz kalkulacyjny lub baza danych |
| CSV Kontaktów Google | Gmail: każda lista staje się etykietą |
| CSV Outlooka | Nowy Outlook i Outlook.com: każda lista staje się kategorią |
| vCard 3.0 / 4.0 | Apple Mail, iCloud, eM Client, Mailbird i inne, z grupami |
| LDIF | Thunderbird na innym komputerze, Evolution |

Strona **Aplikacje pocztowe** wyjaśnia dla każdej aplikacji, gdzie zaimportować plik.

## Ustawienia

**Ustawienia** (`Ctrl+,`) mają wyszukiwanie w lewym górnym rogu i takie sekcje:

- **Wygląd**: motyw, kolor akcentu, język, rozmiar zawartości okna, nazwy stron i mniej ruchu.
- **Listy i adresy**: kolejność list, otwieranie ostatniej listy, pytanie przed usunięciem, wskazywanie literówek i miejsce przechowywania list.
- **Pisanie wiadomości**: UDW lub Do, separator kopiowanych adresów i temat nowych wiadomości.
- **Aplikacje pocztowe**: jak długo czekać przed synchronizacją i czy zgłaszać nieudane synchronizacje.
- **Import i eksport**: data w nazwach eksportowanych plików.
- **Aktualizacje i pomoc**: nowe wersje, ta instrukcja, skróty klawiszowe i przywracanie ustawień.

## Skróty klawiszowe

| Klawisz | Działanie |
| --- | --- |
| `Ctrl+1` … `Ctrl+3` | Przejdź do Listy, Wszystkie kontakty lub Aplikacje pocztowe |
| `Ctrl+N` | Nowa lista |
| `Ctrl+I` | Importuj z pliku |
| `Ctrl+L` | Dodaj adresy do otwartej listy |
| `Ctrl+F` | Szukaj na liście |
| `Ctrl+Shift+F` | Znajdź listę |
| `Ctrl+Enter` | Napisz wiadomość do listy |
| `Ctrl+Shift+C` | Kopiuj wszystkie adresy |
| `F2` | Zmień nazwę listy |
| `Del` | Usuń zaznaczone adresy |
| `Ctrl+Z` / `Ctrl+Y` | Cofnij / ponów |
| `Ctrl+,` | Ustawienia |
| `F1` | Ta instrukcja |

## Twoje dane

Wszystko zostaje na tym komputerze, w folderze wskazanym w **Ustawienia › Listy i adresy**. Nic nie jest wysyłane. Mosaiq Studio łączy się z internetem tylko po to, by szukać aktualizacji, a gdy o to poprosisz, by sprawdzić domeny adresów. Aktualizacje pochodzą z wydań projektu na GitHubie i są podpisane, więc instalują się tylko prawdziwe.
