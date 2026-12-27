# Grattini · Serie ’97 v7
## Promemoria di ripresa · 27 dicembre 2026

Questa versione è per desktop. Per provarla apri Grattini-Serie97-v7.html in Chrome. Per scegliere subito fra i 17 biglietti apri Grattini-Banco-Prova-v7.html. Il banco ha una partita separata da 100 €, cinque unghie sane e un Bottone. Esc torna al banco. Il gioco principale e la prova sono file autonomi.

## Da provare nella v7

1. **Porta Sfortuna.** Il gatto arriva dopo 1–3 caselle sul primo biglietto della scheda. Anche «Gratta tutto» si ferma al salto. Cerca due volte gli occhi verdi. In seguito c’è il 50% di probabilità di vederlo, con recupero sicuro dopo un’assenza. Su una serie lunga la frequenza teorica è circa due biglietti su tre.
2. **Lamina.** Prova a sfiorare una casella e a lasciarla a metà. Sotto compare solo carta. Il simbolo viene inserito quando il gioco registra la grattata. La soglia ordinaria è oltre il 35% della superficie. Restano le condizioni speciali dei singoli giochi.
3. **Doppio o Nulla.** Segui l’argento da VIA alla bandiera. Tre percorsi, due strettoie, una penalità per ogni contatto distinto. Puoi mollare e ripartire dalla tacca gialla. La precisione protegge il dito, l’esito economico è già stampato.
4. **Banco 13.** Il prezzo è 50 €. Scopri il credito e scegli fra incasso, metà o tutto su un numero. La ruota ha quattro settori equiprobabili. Il premio lordo comprende il credito tenuto da parte più quattro volte la puntata se indovini. Esempio con 50 € e puntata di 25 € a esito positivo ottieni 125 €, altrimenti 25 €. Il saldo in tasca resta fuori dalla puntata. Con fortuna base il valore medio teorico è di 62,80 € prima dei modificatori. Puntare aumenta la variabilità, senza cambiare la media.
5. **Nonno Carmelo e mano.** Ritratto incappucciato nel riquadro, un Bottone in regalo da impugnare prima di grattare. Vale un biglietto. Sulla mappa passa da un dito all’altro e controlla quante grattate mancano al cambio di stato. Sulla lamina la punta si piega col movimento.
6. **Mappa e pedine.** Scontrino apribile in alto, più spazio al quartiere. La custodia accoglie cinque pedine. Puoi farle urtare e trascinarne una sulla mappa per usarla. Il trascinamento ha sfondo trasparente. Il menu mostra in scatola solo le pedine scoperte. La frequenza dei ritrovamenti è quella della v6.
7. **Zaino e portamonete.** Solleva e lascia cadere gli oggetti oppure scuoti il contenitore. Per usare qualcosa nello zaino scegli il pezzo e conferma l’azione. Clic sul saldo per vedere anche i grattatori. Un pezzo per euro fino a 24, poi i valori si raggruppano. I centesimi occupano al massimo un pezzo a parte. A riposo il ciclo della fisica si ferma.

## Verifiche eseguite

- Build di produzione e 191 test automatici superati. Controllati anche contatti ripetuti, scorciatoie, arresto della fisica, importi e probabilità della ruota.
- Prove desktop in Chromium con banco, avvio della partita e scenari di sviluppo. Verificati incasso e puntata, interruzione della grattata, caccia al gatto, tragitto con due danni, 3 € in monete, 33 pedine in collezione, cambio di pedina sulla mappa e Bottone impugnato dallo zaino.

## Da riprendere alla prossima sessione

1. Giocare una partita completa dall’introduzione all’ultimo boss con questa build. Controllare i saldi a ogni quartiere, il consumo delle unghie e il peso di Banco 13 sui premi. Testare a lungo anche il raddoppio facoltativo e i biglietti con effetti speciali.
2. Far provare le tre piste con mouse e trackpad. Valutare quante volte si urta il bordo prima di ritoccare la difficoltà. Verificare anche la leggibilità del dito sulle caselle piccole.
3. La mano illustrata copre le cinque dita standard. Con la seconda mano o il piede resta la lista compatta. Progettare la selezione fisica anche per le configurazioni estese.
4. Misurare il framerate con inventario pieno e collezione completa su un portatile reale. La dimensione dell’HTML è scesa da 16.204.171 a 16.064.185 byte. Questo dato da solo non misura la fluidità.
5. Valutare con i dati della partita se aumentare la frequenza delle pedine. Il limite è già salito da tre a cinque. Mobile rimandato per scelta. Nessuna pubblicazione su GitHub in questa consegna.

## Metodo per le prossime consegne

Prima di aprire un altro blocco di modifiche, conservare un HTML giocabile, il banco e i sorgenti. Aggiornare questo elenco con i problemi osservati e i controlli ancora da eseguire. Il saldo dei crediti non è visibile dalla sessione di sviluppo.
