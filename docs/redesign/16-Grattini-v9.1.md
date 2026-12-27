# Grattini v9.1 · Desktop

La partita normale conserva le regole della campagna. Lo scenario apre la mappa con 1.250 €, 17 biglietti, le due mani, il piede e tutti i grattatori. Ricaricando si azzera. Per gli HTML usa npm ci e npm test, poi esegui questi comandi.

~~~sh
node scripts/single-file.mjs dist-single/Grattini-v9.1.html
node scripts/single-file.mjs dist-single/Grattini-Scenario-v9.1.html --scenario
node scripts/single-file.mjs dist-single/Grattini-Duelli-v9.1.html --broker
node scripts/single-file.mjs dist-single/Grattini-Banco-Prova-v9.1.html --banco
~~~

## Comandi

- Doppio clic nello zaino per usare, impugnare o posare. Il negozio richiede il pulsante di acquisto.
- Apri il saldo per frugare tra banconote e monete. Le banconote da 100 si raccolgono in massimo sei mazzette. I centesimi restano nel conteggio.
- Clic sul contatore dei biglietti. Trascina la fila o usa la rotella, le frecce, Home e Fine. Esc chiude la tasca, anche se vuota.
- Scegli la mano e poi il dito. Il gioco ricorda l’ultimo dito valido per mano finché il pannello è aperto. Le cinque tacche mostrano la salute, crema e smalto hanno contatori autonomi.
- Se il Ladro trova solo grattatori li rifiuta. La fuga non li consuma.
- Nel duello scegli una carta e gratta l’argento. Puoi cambiare scelta prima di svelarla. Adrenalina offre la parata a tempo contro un attacco e può curare. Non genera monete.

## Controlli e prossime prove

207 test automatici. In Chromium verificati avvio e scenario, i quattro boss, il duello col Ladro, mouse e tastiera, doppio clic, selezione delle mani, ventaglio e acquisto. Con una partita di prova a 1280 × 720 verificati tasca vuota due volte, Ladro con solo Bottone, crema ×15, smalto ×3, Kawaii, 103 € in una banconota e tre monete.

Restano da misurare il ritmo in una campagna umana intera e la sensibilità sul trackpad fisico. Mobile fuori da questo passaggio. Per il confronto numerico eseguire node scripts/simula-ricchezza.mjs 3000 9713 v9 e ripetere con v8. Il bot presume il 90% di barre buone o perfette e dà priorità alla difesa. Dopo la correzione di Adrenalina le vittorie simulate salgono sensibilmente. Provare il gioco prima di intervenire sui premi. Idea da valutare per i dialoghi futuri, far restituire materialmente il Bottone dal Ladro.
