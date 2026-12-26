# Grattini · Serie ’97
## Piano di regia e di gioco · 26 dicembre 2026

**Stato** — Nel ramo desktop sono integrati i quattro duelli, i nuovi ritratti dei quattro boss e degli altri 19 personaggi, le scene degli incontri e le prime modifiche ai biglietti. Ogni carta e ogni ordine espongono il simbolo e il nome della categoria. Sullo scontrino resta esplicito l’effetto dell’ordine. Il Napoletano annuncia la quarta mossa già a inizio turno.

**Prova** — `node scripts/single-file.mjs dist-single/Grattini-Duelli97.html --broker` genera il selettore dei quattro duelli e la galleria interattiva. Esc torna al selettore. Ogni duello riparte con cinque unghie sane, senza attrezzi e senza modificare i progressi. Per la partita completa usare `node scripts/single-file.mjs dist-single/Grattini-Serie97.html`.

**Biglietti** — Il Poveraccio permette di risparmiare un punto di usura con una passata precisa. Sette e Mezzo mostra i valori che fanno sballare. Nel Labirinto si può spendere un uso del grattatore per esaminare la casella successiva. Lo scontrino e il saldo condividono il calcolo dei moltiplicatori. La cronologia registra anche i tre minigiochi e distingue i prestiti dalle vincite.

**Priorità** — Desktop, con mouse e tastiera. Verificare la leggibilità sul portatile e in Full HD. Il lavoro specifico sui telefoni è sospeso.

**Metodo** — Una scena giocabile alla volta. Prima si guarda e si prova il risultato, poi si estende al resto del gioco. Le scene e le regole proposte sotto sono ipotesi da testare. Il bilanciamento della v2 rimane il riferimento.

## Direzione artistica

Una ricevitoria italiana del 1997 ripresa con la sobrietà di un horror contemporaneo. Il riferimento A24 riguarda il ritmo, il silenzio e lo spazio lasciato allo spettatore. Da Mario Bava interessa il modo in cui un colore cambia il significato di un volto. Scenografie, personaggi, inquadrature e suoni devono avere un’identità propria.

- **Luoghi.** Formica, vetro fumé, insegne scolorite, schedine piegate, carta termica. Un dettaglio impossibile alla volta. La sala continua a vivere anche quando il giocatore sta fermo.
- **Persone.** Riscrivere visivamente tutto il cast partendo da cosa ciascuno vuole dal giocatore. Variare età, postura, figura, distanza e direzione dello sguardo. Scartare la posa ripetuta a tre quarti con un oggetto alzato, il ghigno di serie e i fondali intercambiabili.
- **Dialoghi.** I personaggi possono occupare metà schermo o uscire dall’inquadratura. Niente scheda attorno al volto. Le risposte restano leggibili e selezionabili anche durante un primo piano.
- **2,5D.** Separare ambiente, corpo, volto, occhi, mani e primo piano. Palpebre e sguardo reagiscono a scelte precise. Un gesto riconoscibile per persona. Prevedere anche tocco, tastiera e movimento ridotto.
- **Materia.** Ritratti fotografici, interfaccia e oggetti in pixel art a scala coerente, ombre nette e luce motivata dalla scena. Il suono distingue carta, moneta, vetro e metallo. Conservare il carattere tipografico, la leggibilità dei comandi e il tatto degli oggetti della Serie ’97.

## Step 1 · Il Broker, una scena completa

**Obiettivo** — Capire se il giocatore riconosce il Broker anche nascondendo nome e barra della vita.

1. **Ingresso.** Ricevitoria chiusa, serranda a metà. Il giocatore è dal lato del pubblico. La luce verde del terminale taglia il volto del Broker dietro al vetro. Sul fondo, una tenda rosso scuro. Si sente la stampante anche se lui ha entrambe le mani in vista.
2. **Dialogo.** Primo piano decentrato. Nel vetro si riflettono solo luci e insegna della ricevitoria. Il volto compare una sola volta. Quando si passa su una risposta, il Broker ne segue il prezzo con gli occhi. Una pausa precede la replica.
3. **Primo turno.** Il piano delle mosse esce dalla stampante come uno scontrino. Ogni riga riporta il nome della mossa e il suo effetto reale. Il giocatore vede sempre le nove caselle, le tre risposte del turno, i danni e il bottino.
4. **Reazione.** Una parata perfetta inceppa per un istante la stampante. Una commissione sottratta lascia una riga rossa sul conto. In furia, la stampante accelera. Le cifre restano leggibili.

**Verifica della scena** — Un breve passaggio giocabile dall’ingresso al primo turno, con confronto fra attesa, scelta e impatto. Valutare il risultato a 1280 × 720, sul portatile e a 1920 × 1080. Provare anche senza audio. Controllare che il personaggio non copra mai una carta.

## Step 2 · Regia degli altri boss

Conservare la lettura delle intenzioni. Far cambiare il modo in cui il giocatore le scopre.

| Boss | Proposta di scena | Segnale utile |
|---|---|---|
| Romanaccio | Notte in taxi. Gli occhi appaiono nello specchietto, i lampioni scandiscono il turno. | Il tassametro indica la cifra a rischio prima del furto. |
| Napoletano | Il bordo del tavolo nasconde una seconda mano. Una quarta ombra cade sulla tovaglia. | Rendere visibile la quarta mossa già presente nel gioco e chiarire quando arriva e se si può parare. |
| Drago d’Oro | Una serranda dorata si apre per scatti. Il giocatore comprende la scala della creatura solo quando un occhio occupa la vetrina. | Il respiro anticipa l’attacco. Le scaglie indicano quanto scudo rimane. |

## Step 3 · Il cast e le interazioni

- **Nonno Carmelo** tiene i biglietti sul banco. Li avvicina alla lampada uno alla volta. Durante la scelta del premio guarda la mano del giocatore.
- **Tabaccaio, locandiera e Pedinaro** vanno messi nei loro ambienti. Dare al bancone, allo scambio di chiavi e all’esame di una pedina tre ritmi diversi.
- **Restante cast** — Ladro di dita, spacciatore, poliziotto, mini boss, chirurgo, macellaio, anziana, sacerdote, stregone, maestro del tè, guantaio, mendicante, bambino, streamer e figure degli eventi e del retrobottega. Per ciascuno preparare una silhouette, una motivazione, una reazione e un dettaglio sonoro. Verificare anche la miniatura sulla mappa.
- Mantenere gli aiuti al passaggio del cursore. I grattatori suonano in sequenza quando si scorrono, con timbri brevi diversi e volume controllato.

## Step 4 · Grattini con decisioni e tecnica

Partire da tre prototipi, mantenendo almeno un biglietto immediato per chi sta imparando.

| Prova | Decisione | Cosa misurare |
|---|---|---|
| Il Poveraccio | Usare una passata precisa lungo una striscia argentata per risparmiare usura, oppure scoprire subito la casella. | Il giocatore capisce l’effetto della precisione? Il gesto è ripetibile anche su touch e tastiera? |
| Sette e Mezzo | Mettere al sicuro un premio piccolo oppure provare ad avvicinarsi a 7½ con rischio di sballare. | Esistono situazioni in cui conviene davvero fermarsi e altre in cui conviene continuare? |
| Il Labirinto | Spendere un uso del grattatore per leggere un indizio su un bivio oppure conservare l’attrezzo e incassare. | Il valore dell’informazione cambia la scelta? Quanto pesa sull’economia della run? |

Tenere separati esito casuale e abilità. Mostrare prima del gesto che cosa si rischia. Definire un equivalente per «Gratta tutto». Confrontare durata, usura, rendimento e frequenza di accesso ai boss prima di estendere la meccanica agli altri biglietti.

## Step 5 · Il momento della vincita

1. L’argento si stacca seguendo la direzione e la velocità del gesto. Il timbro dell’attrezzo cambia il rumore. Il simbolo si legge mentre emerge.
2. La combinazione vincente resta visibile sul biglietto. Breve pausa, poi si accendono i simboli nell’ordine in cui hanno contribuito al premio.
3. Mostrare premio base, effetti dell’unghia, grattatore e moltiplicatori in sequenza. La cifra finale coincide con l’accredito. Il saldo cambia una volta sola.
4. Differenziare rimborso, piccola vincita e colpo grosso. Riservare il pieno musicale e visivo agli eventi rari. Niente falsi quasi-premi. Consentire di accelerare le sequenze ripetute.

## Collaudo della base · 006ef0de

**Run senza salti** — Menu, tutorial, rifiuto dei biglietti di Carmelo, partenza, primo mini boss vinto con 59 € di bottino, locanda, zaino, multa di 20 €, locanda, Bottone comprato per 5 €, sconfitta contro un mini boss élite. Game Over all’ottava tappa con 34 €. Ritorno al titolo riuscito. In una prova separata sono stati grattati tutti e tre i biglietti di Carmelo.

**Controlli isolati** — 159 test automatici superati. Su 4.000 mappe, 1.000 per quartiere, il boss risultava raggiungibile senza passaggi segreti. Provati 19 tipi di tappa, tutti i 17 biglietti con ritorno al banco, acquisti, equipaggiamento, Cerotto e slot. I quattro boss respingono con un centesimo in meno ed entrano in combattimento a 200, 300, 500 e 700 €. Controllati anche il primo turno di ciascuno e la schermata di vittoria aperta direttamente.

**Limiti** — La run naturale è finita nel primo quartiere. Le prove isolate usano stati preparati e touch emulato in Chromium. Restano da verificare una vittoria completa senza salti, i dispositivi fisici, le combinazioni rare e il bilanciamento su molte partite. La raggiungibilità sulla mappa non implica che si riesca ad accumulare il denaro necessario.

### Correzioni da tenere separate dal lavoro grafico

| Priorità | Problema osservato | Prova di accettazione |
|---|---|---|
| Alta | La tessera della vittoria resta coperta dopo quattro passate touch. Col mouse si apre. | Scoprire il finale con tocco, mouse e tastiera e iniziare una nuova partita. |
| Alta | Dallo Stregone, col messaggio Doppia Mano ancora aperto, il tasto 1 compra l’Unghia del Piede. Saldo da 150 a 50 € senza chiudere la conferma. | Finché un avviso è aperto, solo i suoi comandi rispondono. |
| Alta | Il Napoletano genera quattro mosse e ne mostra tre. La quarta si risolve senza parata. | Annunciare la quarta in anticipo e verificarne la risoluzione. |
| Alta | Lo scontrino della run riporta 0 € guadagnati, 0 € spesi e zero duelli persi. Anche la slot registra il giro ma omette l’euro pagato. | Riconciliare 59 − 20 − 5 = 34 €, mostrare la sconfitta e distinguere entrate, uscite e prestiti. |
| Media | I tre minigiochi dedicati non aggiungono il biglietto allo storico. Una vincita di 20 € a Gratta & Combina ha lasciato l’ultimo premio a zero. | Aggiornare conteggi e premio una sola volta. Verificare il successivo Doppio o Nulla. |
| Media | Persa l’ultima unghia, sopra il Game Over appare ancora l’avviso che si passerà al prossimo dito vivo. | A zero dita vive mostrare direttamente la fine della partita. |

**Da conservare** — Slot visibile dal banco, leva a scatto a pieno schermo, tiro incompleto gratuito, giro da 1 €, coppia da 1 €, tris da 12 €, 777 da 50 €. Pedine riconoscibili, tabaccaio ordinato, atmosfera della Serie ’97.
