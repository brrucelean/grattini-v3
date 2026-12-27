# Grattini · v11 desktop

## Generare i file autonomi

Con le dipendenze del progetto installate, dalla radice del repository eseguire

```sh
npm test
npm run build
node scripts/single-file.mjs dist-single/Grattini-v11.html
node scripts/single-file.mjs dist-single/Grattini-Scenario-v11.html --scenario
```

La partita normale parte dal menu. Lo scenario apre la scelta fra due Vizi e permette di saltare alla cella, al negozio, al Ladro o direttamente a uno dei quattro boss. Ha 1.250 €, 17 biglietti, 10 pedine e uno zaino pieno. Ricaricando si ricomincia. Il salvataggio della collezione è disattivato nello scenario.

## Decisioni di gioco

- Tre Vizi si possono scegliere dopo i primi tre boss. Il quarto boss offre un Vizio da ereditare una volta dopo Carmelo nella prossima partita. La cedola è una scelta separata.
- La GrattaMania è facoltativa. Il riepilogo registra il costo del patto ed evita di attribuirgli una morte avvenuta prima.
- Il banco rispetta la soglia sigillata per acquisti, slot e riscatto. Le altre perdite possono rompere il sigillo. Una reliquia in pegno è inattiva e non può uscire di nuovo. Il pegno è definitivo entrando nel duello del boss.
- Le soglie delle tre stampe finali dipendono dal saldo alla vittoria. A 5.000 € il banco salta. A 10.000 € si ottiene Dio dei Grattini.

## Riprodurre il confronto

```sh
node scripts/simula-ricchezza.mjs 3000 9713 v11 abituale audit riserva tutte
node scripts/simula-ricchezza.mjs 3000 9713 v11 abituale audit busta tutte
```

I due comandi riusano gli stessi semi iniziali. Le dodici strategie generano 36.000 partite simulate. I risultati si riferiscono a tutte le partenze, incluse quelle arrivate al limite di giri.

| Strategia con riserva | Vittorie su 3.000 | Vittorie con almeno 5.000 € |
| --- | ---: | ---: |
| Senza Vizi e senza patti | 1.106 | 208 |
| Carta straccia, poi Scaramanzia, senza patti | 1.106 | 363 |
| Stessi Vizi, patto prudente | 1.078 | 370 |
| Stessi Vizi, ogni patto | 908 | 372 |

Il modello ipotizza un tempismo e un’introduzione, usa cinque dita e impone tre giri per zona. Ignora tra l’altro pegni, attrezzi da duello, ricette, reliquie, pedine e debiti. Le cifre servono a confrontare scelte sotto queste ipotesi.

## Verifiche e prossima prova

260 test automatici passati. In Chromium sono stati controllati i due file autonomi e, con stato ed esiti impostati in una copia di prova, il passaggio tra i quattro boss, l’eredità, le cedole, i tre titoli e la sconfitta. I comandi di controllo della copia di prova non sono inclusi nella distribuzione.

Resta da misurare il comportamento di giocatori senza istruzioni esterne. Verificare se ricordano il riscatto prima di entrare dal boss, se prevedono il danno del patto e se sanno spiegare il motivo della sconfitta.
