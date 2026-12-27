# Serie ’97 v7 · Banco di prova desktop

Apri l’HTML del banco nel browser. Scegli un biglietto o usa «Pesca a caso», premi Esc per tornare alla griglia o Riprova per una nuova estrazione. Il banco usa le stesse schermate della partita. Ogni prova riparte da cinque unghie sane, 100 € e un Bottone. Le scritture dei progressi sono disattivate.

## Regole di questa edizione

- Il Poveraccio permette di risparmiare un punto di usura per ogni tratto preciso a mano libera. Segui la striscia da un bordo all’altro. Gratta tutto usa il normale conteggio.
- Doppio o Nulla usa la stessa corsia sul biglietto e nel raddoppio facoltativo. Gratta da VIA al traguardo seguendo la curva. In alternativa seleziona la corsia con Tab e guidati con le frecce. Ogni nuovo contatto col rosso danneggia l’unghia. Riparti dalla tacca gialla se interrompi il movimento. L’esito in denaro è indipendente dai contatti.
- Il Finto Milionario ha tre verifiche. Gratta la lamina, poi tieni premuta una cifra per 620 ms. Con la tastiera usa Tab ed Enter. La serie 97 è autentica. L’inchiostro storto e la serie 79 tradiscono i falsi. Un incasso senza verifica resta possibile. La penalità è di 5 € fuori dall’introduzione. Il biglietto di contrabbando mantiene la truffa dello spacciatore.
- Nella Bocca del Drago il rubino raddoppia anche l’oro futuro, fino a 155 €. L’incenso abbassa l’allerta di un punto. Due fuochi senza una pausa fanno perdere tutto il bottino e danneggiano l’unghia. Un dente fumante è un indizio. Scoprendo tutti e dodici i denti senza svegliare il drago ottieni la reliquia Dente d’oro. La prima grattata manuale soggetta a usura su ogni nuovo biglietto è gratuita.
- Banco 13 sostituisce Tredici. Gratta il credito e incassa oppure punta metà o tutto su uno dei quattro numeri. Gratta il centro della ruota. Se indovini, la puntata viene restituita quadruplicata. Il resto del credito si conserva. Si applicano i normali modificatori della partita.
- Il Maledetto permette di offrire zero, una o due unghie prima di grattare. Con due offerte il premio nominale triplica, fino a 4.500 € prima degli altri modificatori. Le dita indicate si perdono alla firma. Il dito attivo, gli impianti e le unghie con un oggetto sono esclusi.
- Il Labirinto offre un salto singolo di due passi. La casella ignorata non paga. Quella di arrivo conserva i suoi rischi.
- In Porta Sfortuna il primo incontro nella scheda è garantito. Il gatto arriva dopo 1–3 caselle. Poi ha una probabilità del 50% di tornare, con ritorno garantito dopo un’assenza. Gratta tutto si ferma al suo arrivo. Il jolly resta disponibile anche quando non compare. Il riepilogo spiega il miglior gruppo di simboli visibili, contando il jolly una volta sola. In caso di parità il quadrifoglio viene mostrato per primo.
- Puzzle, Mahjong, Lavoro e Turista per Sempre scoprono un pezzo aggiuntivo in condizioni diverse. La stampa del biglietto rimane la stessa. Gli altri biglietti conservano le proprie regole.

## Riproduzione

Dalla radice del progetto con Node e npm installati.

```sh
npm ci
npm test
npm run build
node scripts/single-file.mjs dist-single/Grattini-Serie97-v7.html
node scripts/single-file.mjs dist-single/Grattini-Banco-Prova-v7.html --banco
node scripts/prova-drago.mjs
```

La simulazione del Drago confronta quattro strategie su 40.000 biglietti generati a ogni esecuzione. Gli importi sono incassi lordi, senza costo di acquisto, effetti sull’unghia o bonus della partita. Il modello lascia il dente fumante per ultimo. Il valore della reliquia nei turni successivi è escluso.
