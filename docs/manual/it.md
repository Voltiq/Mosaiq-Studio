# Manuale di Mosaiq Studio

Mosaiq Studio tiene le tue liste di distribuzione in un unico posto: le persone del tuo team, club, classe o clientela, raccolte in liste con un nome. Da qui arrivano in Outlook, Thunderbird e in ogni altra app di posta, e lì restano aggiornate da sole. Questo manuale percorre prima la finestra e poi le cose che fai più spesso.

## La finestra

- **La barra a sinistra** passa tra le tre pagine: **Liste**, **Tutti i contatti** e **App di posta**. In basso ci sono le **Impostazioni**. Il pulsante in alto nasconde i nomi delle pagine per fare spazio.
- **Liste** mostra le tue liste a sinistra e la lista aperta a destra: nome, descrizione, il campo per aggiungere indirizzi e la tabella con tutte le persone.
- **Tutti i contatti** mostra ogni persona una sola volta, in qualunque lista sia.
- **App di posta** collega Outlook, Thunderbird e altre app di posta.
- **La barra in basso** conta liste e indirizzi, mostra quando le app di posta sono state aggiornate l’ultima volta e ha Annulla e Ripeti.

## Liste

Crea una lista con `Ctrl+N` o con il **+** sopra le tue liste e scrivine il nome. Sotto il nome puoi annotare a cosa serve. Il cerchio colorato accanto al nome sceglie il colore della lista, che diventa anche il colore della sua categoria in Outlook.

Con il tasto destro su una lista (o **…** in alto a destra) puoi rinominarla, duplicarla, unirla a un’altra, confrontarla con un’altra, vederne la cronologia, controllarne gli indirizzi o eliminarla. Prima di eliminare viene chiesta conferma, e `Ctrl+Z` riporta indietro la lista.

Il pulsante con le frecce sopra le liste le ordina: per ordine di creazione, per nome, per dimensione o per ultima modifica.

## Aggiungere indirizzi

Fai clic nel campo sopra la tabella (`Ctrl+L`), scrivi o incolla e premi `Enter`. Va bene qualsiasi forma:

- `anna@firma.de, ben@firma.de` ed elenchi separati da `;` o da a capo
- `Anna Schmidt <anna@firma.de>` e `"Müller, Ben" <ben@firma.de>`
- intere righe copiate da Excel, o le righe degli indirizzi di un’e-mail

I nomi vengono mantenuti, gli indirizzi già nella lista vengono saltati e quelli che non possono essere giusti sono segnati in rosso. Una persona in più liste è un solo contatto: correggi nome o indirizzo una volta e cambia ovunque.

## Importare

**Importa…** sotto le liste (`Ctrl+I`), o un file trascinato sulla finestra, legge Excel (`.xlsx`, `.xls`, `.ods`), CSV, vCard, LDIF e file di testo. La finestra di importazione indovina quale colonna contiene l’indirizzo, il nome, l’azienda e così via; ogni scelta si può cambiare prima di importare. Gli indirizzi vanno in una nuova lista, in una esistente o in una lista per ogni valore di una colonna, ad esempio una lista per reparto.

Dallo stesso menu puoi portare i gruppi di contatti che hai già in **Outlook** o le liste di distribuzione di **Thunderbird**: spunta i gruppi che vuoi e ognuno diventa una lista.

## Le persone e i loro dati

Fai clic sulla matita alla fine di una riga (o tasto destro › **Dettagli…**) per vedere e cambiare nome, indirizzo, azienda, reparto, telefono e note di una persona. Con un doppio clic su un nome o un indirizzo li cambi direttamente nella tabella.

Quando le persone hanno un’azienda o un reparto, la tabella mostra una colonna **Azienda**. **Filtra** sopra la tabella la restringe a un’azienda o a un reparto, e la ricerca trova nomi, indirizzi e ogni dato.

## Liste intelligenti

Una lista intelligente si riempie da sola. Creane una con il pulsante ✦ sopra le tue liste e scegli:

- le liste da cui vengono le sue persone, e se devono essere in **una** o in **tutte** (nessuna scelta significa tutti),
- le liste le cui persone restano fuori,
- condizioni come *Azienda è Nordwind* o *Dominio è gmx.de*.

Mentre scegli vedi quante persone corrispondono. Da quel momento la lista intelligente segue ogni modifica da sola e va alle tue app di posta come qualsiasi altra lista. **Rendila una lista normale** nel suo menu tiene le persone che ha adesso.

## Scrivere a una lista

**Scrivi e-mail** apre una nuova e-mail nella tua app di posta con tutti i membri della lista, in **Ccn** così non si vedono tra loro (oppure in **A**; si sceglie in **Impostazioni › Scrivere e-mail**). `Ctrl+Enter` fa lo stesso. La freccia accanto al pulsante offre entrambe le cose, e **Copia tutti gli indirizzi** (`Ctrl+Shift+C`) li mette negli appunti da incollare ovunque. Seleziona prima delle righe per scrivere solo a loro.

## Disiscritti

Quando qualcuno chiede di essere tolto dalle tue liste, fai clic destro su quella persona e scegli **Disiscrivi da tutte le liste**. Esce da tutte le liste e resta fuori ogni volta che viene di nuovo digitata, incollata o importata. **Tutti i contatti › Disiscritti** li mostra tutti, accetta interi domini come `@example.com` e permette di riammettere qualcuno.

## Annulla, cronologia e backup

Ogni modifica si annulla con `Ctrl+Z` e si ripete con `Ctrl+Y`, anche con le frecce in basso a destra.

Ogni lista tiene una **cronologia**: chi è entrato, chi è uscito, quando e con quale azione. **Torna a prima** riporta la lista com’era prima di una modifica, anche con persone che nel frattempo hanno lasciato tutte le liste.

Le tue liste vengono salvate a ogni modifica. La versione precedente e una copia al giorno per due settimane restano come backup nella cartella indicata in **Impostazioni › Liste e indirizzi**.

## Controllare gli indirizzi

**Controlla** sopra la tabella esamina gli indirizzi della lista (in **Tutti i contatti**, tutti):

- gli indirizzi che non possono essere giusti,
- i domini che sembrano scritti male, come `gmial.com`, con la correzione a un clic,
- se scegli **Verifica**, i domini che non esistono o non ricevono posta. Vengono chiesti solo i nomi dei domini, al server dei nomi della tua rete.

## Outlook

Attiva **Outlook** in **App di posta**. Ogni lista diventa un gruppo di contatti e ogni persona un contatto, in una cartella contatti chiamata *Mosaiq Studio*. Pochi secondi dopo ogni modifica, Outlook viene aggiornato. Scrivi il nome di una lista in **A** e Outlook inserisce tutti.

- **Account** sceglie la casella o il file di dati in cui vanno le liste. Il nuovo Outlook suggerisce una lista solo quando scrivi dall’account in cui si trova: con **Tutti gli account** le liste vanno in ogni account configurato e ci sono da qualunque account scrivi.
- **Metti le liste** sceglie tra la loro cartella, i gruppi in Contatti con le persone in *Mosaiq Studio*, oppure tutto in Contatti. Per il nuovo Outlook, Outlook sul web e Teams scegli una delle ultime due: usano solo le liste di contatti della cartella Contatti principale.
- **Categorie nei colori delle liste** dà a ogni gruppo e alle sue persone una categoria con il nome della lista.

Funziona con Outlook classico. Con una casella Exchange o Microsoft 365, il nuovo Outlook e Outlook sul web mostrano gli stessi gruppi. Outlook può chiedere una volta se Mosaiq Studio può accedervi: scegli *Consenti*.

## Thunderbird

Attiva **Thunderbird** e spunta i profili da usare. Mosaiq Studio aggiunge una rubrica chiamata *Mosaiq Studio* con una lista di distribuzione per ogni lista. In Thunderbird è di sola lettura, così le tue liste si modificano solo qui. Thunderbird la legge all’avvio: le modifiche fatte mentre è aperto compaiono al prossimo avvio.

## Rubrica in tempo reale

La **rubrica in tempo reale** (CardDAV) condivide le tue liste con le app di posta di questo PC che supportano CardDAV, come Thunderbird, eM Client, Evolution oppure Outlook con il componente aggiuntivo CalDav Synchronizer. Attivala e aggiungila una volta nell’app di posta con indirizzo, nome utente e password mostrati sulla scheda. Da allora l’app segue ogni modifica da sola.

La rubrica è raggiungibile solo da questo PC, richiede la password ed è di sola lettura. Thunderbird mostra le persone ma non i gruppi: attiva **Anche una rubrica per ogni lista** per vedere ogni lista come rubrica a sé.

## Tutte le altre app di posta

**Esporta…** scrive le tue liste per qualsiasi altra app:

| Formato | Per |
| --- | --- |
| Excel | Un foglio per lista |
| CSV | Qualsiasi foglio di calcolo o database |
| CSV di Contatti Google | Gmail: ogni lista diventa un’etichetta |
| CSV di Outlook | Il nuovo Outlook e Outlook.com: ogni lista diventa una categoria |
| vCard 3.0 / 4.0 | Apple Mail, iCloud, eM Client, Mailbird e altre, con i gruppi |
| LDIF | Thunderbird su un altro PC, Evolution |

La pagina **App di posta** spiega per ogni app dove importare il file.

## Impostazioni

Le **Impostazioni** (`Ctrl+,`) hanno una ricerca in alto a sinistra e queste sezioni:

- **Aspetto**: tema, colore di accento, lingua, dimensione del contenuto della finestra, nomi delle pagine e meno animazioni.
- **Liste e indirizzi**: l’ordine delle liste, l’apertura dell’ultima lista, la conferma prima di eliminare, la segnalazione degli errori di battitura e dove sono conservate le tue liste.
- **Scrivere e-mail**: Ccn o A, il separatore degli indirizzi copiati e un oggetto per le nuove e-mail.
- **App di posta**: quanto aspettare prima di sincronizzare e se segnalare le sincronizzazioni non riuscite.
- **Importazione ed esportazione**: la data nei nomi dei file esportati.
- **Aggiornamenti e aiuto**: nuove versioni, questo manuale, le scorciatoie da tastiera e il ripristino delle impostazioni.

## Scorciatoie da tastiera

| Tasto | Cosa fa |
| --- | --- |
| `Ctrl+1` … `Ctrl+3` | Vai a Liste, Tutti i contatti o App di posta |
| `Ctrl+N` | Nuova lista |
| `Ctrl+I` | Importa da un file |
| `Ctrl+L` | Aggiungi indirizzi alla lista aperta |
| `Ctrl+F` | Cerca nella lista |
| `Ctrl+Shift+F` | Trova una lista |
| `Ctrl+Enter` | Scrivi un’e-mail alla lista |
| `Ctrl+Shift+C` | Copia tutti gli indirizzi |
| `F2` | Rinomina la lista |
| `Del` | Rimuovi gli indirizzi selezionati |
| `Ctrl+Z` / `Ctrl+Y` | Annulla / ripeti |
| `Ctrl+,` | Impostazioni |
| `F1` | Questo manuale |

## I tuoi dati

Tutto resta su questo PC, nella cartella indicata in **Impostazioni › Liste e indirizzi**. Non viene caricato nulla. Mosaiq Studio va online solo per cercare aggiornamenti e, quando lo chiedi, per verificare i domini degli indirizzi. Gli aggiornamenti arrivano dalle release del progetto su GitHub e sono firmati, così si installano solo quelli autentici.
