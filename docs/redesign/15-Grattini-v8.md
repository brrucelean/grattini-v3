# Grattini v8 · Desktop

## Tre modi di giocare

- **Grattini-v8.html** avvia la partita normale. Nel menu trovi il campionario dei grattatori e degli oggetti, il medagliere, le reliquie, lo scontrino delle statistiche e le pedine scoperte.
- **Grattini-Scenario-v8.html** apre subito la mappa con 1.250 €, 17 biglietti, 10 pedine, 2 reliquie, 8 oggetti, 15 grattatori e il bonus ×8 pronto. Usa i tasti in alto per provare Tabaccaio, Cella e Lotta. Ricarica per ripartire.
- **Grattini-Banco-Prova-v8.html** permette di scegliere un biglietto alla volta e di riprovarlo. Esc torna al banco.

Scarica il file che preferisci e aprilo in Chrome. Scenario e Banco sono isolati dai progressi della partita. I file sono autonomi. Il browser può separare i dati di due file locali con nomi diversi. Conserva la versione precedente se vuoi ritrovare la vecchia collezione.

## Prova in due minuti

1. Premi il contatore dei biglietti e sfoglia il ventaglio trascinando, con le frecce o con la rotellina orizzontale. Nello scenario puoi giocare dalla mappa. Nella partita si rispettano i normali momenti di gioco.
2. Apri lo zaino. Sposta un grattatore per cercare gli oggetti dietro. Premi il saldo per le monete. Fino a dieci euro interi il numero dei pezzi segue il saldo. Oltre quella soglia fa fede la cifra.
3. Dal tabaccaio trascina i biglietti e scegli un pezzo nel cesto. Il pulsante accanto conferma l’acquisto. Hai fino a due copie per modello in quella tappa. La canna si compra dallo spacciatore. Il giro alla slot costa 1 €, con premi di 1 €, 12 € e 50 €.
4. In cella strofina un mattone in orizzontale, poi passa al successivo. Ogni mattone consuma una tacca. Puoi cambiare dito. Se perdi l’ultima unghia anche all’ottavo mattone la partita finisce.
5. In lotta leggi la prossima mossa del rivale prima di grattare. Attacco toglie vita, Parata protegge e Premio prepara l’incasso in caso di vittoria.

## Economia e progressione

Il portapedine parte con tre posti. Il primo boss lo porta a cinque, il secondo a dieci. I combattimenti vinti hanno un premio base minimo. Una vittoria dà un timbro, due contro un’élite o un boss. A tre timbri il prossimo premio positivo di un biglietto viene moltiplicato. Si passa da ×2 a ×4 e poi a ×8. Un biglietto perdente lascia il bonus pronto. Puoi tenere un solo bonus pronto alla volta. Se passi da due a quattro timbri quello in più rimane dopo l’incasso.

Una vittoria finale con almeno 5.000 € dà il titolo Banco saltato. A 10.000 € diventi Dio dei grattini.

## Verifiche e limiti

200 test automatici superati. Su Chromium desktop sono stati provati avvio e tutorial, collezioni vuote e piene, tasca, zaino, monete, scorrimento e acquisto, avvio di lotta e cella. Nel banco sono stati provati Banco 13, due contatti distinti e traguardo in Doppio o Nulla, comparsa del gatto in Porta Sfortuna. I passaggi dei boss sono stati verificati con stati di prova.

Il confronto comprende 3.000 partite simulate per ciascuna delle due strategie in ciascuna versione. Con la strategia rischiosa 438 partite su 3.000 nella v8 hanno chiuso con almeno 5.000 € contro 4 nella ricostruzione della v7. Nella v8 ne sono finite 130 con almeno 10.000 €. Con la strategia prudente la quota di vittorie complessive nella v8 è stata del 53,5% contro il 48,4% della strategia rischiosa.

Il simulatore usa percorsi e mani generati dal gioco, semplifica duelli, cure e usura e si ferma dopo tre giri per zona. Il gioco non ha questo limite. Le percentuali descrivono il modello. Il resoconto completo è in docs/redesign/15-simulazioni.txt nei sorgenti.

## Da verificare nella prossima sessione

- Una partita umana intera per valutare la difficoltà del primo boss, la frequenza dei bonus e il tetto di due copie.
- Sensazione del dito, attrito dello scorrimento con un trackpad fisico e leggibilità degli aiuti su schermi diversi. I test di scorrimento sono eventi inviati al browser.
- La luce è simulata in HTML, CSS e SVG. Restano da rivedere gli oggetti oltre ai sei ridisegnati e da valutare i materiali delle arene speciali. Mobile rimandato.

## Ricostruzione dai sorgenti

~~~sh
npm ci
npm test
npm run build
mkdir -p dist-single
node scripts/single-file.mjs dist-single/Grattini-v8.html
node scripts/single-file.mjs dist-single/Grattini-Scenario-v8.html --scenario
node scripts/single-file.mjs dist-single/Grattini-Banco-Prova-v8.html --banco
node scripts/simula-ricchezza.mjs 3000 9713 v7
node scripts/simula-ricchezza.mjs 3000 9713 v8
~~~
