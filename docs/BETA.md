# Grattini · Beta desktop del 27 dicembre 2026

File di presentazione unico Grattini-Beta.html, da aprire in Chrome su computer. La guida di otto pagine è consultabile anche da telefono. La build distribuita esclude i comandi di prova.

SHA-256 del file consegnato `43aecb8be7f01d35cfd44c378cba688588fcb886460003182d0b53cd5bc3773a`

## Riscontro sulle proposte delle guide

- **Guida v10**. Il Broker anticipa l'ordine attivo. Per il furto mostra il bottino del duello a rischio e l'importo effettivamente sottratto. Il saldo della run resta distinto. La versione successiva delle regole di Ripicca prevale sul vecchio esempio.
- **Finale v11, pagina 29**. Il patto e la controfirma passano dalla ricevuta con impronta. Tornare indietro non addebita nulla. Davanti al boss il tagliando del pegno permette il riscatto se restano cassa e riserva necessarie. La reliquia si perde entrando nel duello. Lo scontrino di sconfitta indica dove si è raggiunto per la prima volta il saldo massimo. Il saldo può includere prestiti.
- **Controfirma v12**. Il secondo dito paga subito alla conferma, il danno del patto arriva a fine biglietto. La guida della beta separa i risultati del modello economico dalle prove sul gioco.
- **Dalla v14**. Restano mappa notturna, asset originali, cursore a dito unico, alluce a usura tripla in termini di grattate disponibili, incasso a tappe. Verificare anche la visibilità del cursore nelle finestre di dialogo.

## Prove da ripetere a ogni modifica

1. Eseguire `npm test`, `npm run build` e `node scripts/single-file.mjs /tmp/Grattini-test.html`. La beta ha superato 283 test automatici.
2. Partire da Carmelo, impugnare il Bottone, finire il primo biglietto e scegliere un percorso. Provare combattimento, acquisto, slot, tasca vuota e zaino. Il percorso libero provato arriva al tabaccaio dopo un ladro élite.
3. Controllare l'anteprima del patto con e senza controfirma. Provare un pegno da 45 € con 250 € davanti alla soglia da 200 € e ripetere con 244,99 €. Controllare il picco a parità di saldo dopo una perdita.
4. Provare Bullone con Magnetica sul Miliardario, Bis del Disco Rotto con una combinazione quasi chiusa, Chiave d'Ottone dopo una perdita valida. Verificare riavvolgimento VHS sull'ultimo dito e costo di 10 € una sola volta nel quartiere. Controllare Flipper su A-B-A e Ferro da Stiro dopo cinque tappe tranquille.
5. Le prove con stato predisposto comprendono l'apertura dei 17 biglietti, ingresso e primo turno dei quattro boss, incasso Oro ×8 da 1.760 €, cella e alluce. Non coprono ogni finale e combinazione.

## Bilanciamento e prove aperte

Riprodurre il confronto con `node scripts/simula-ricchezza.mjs 1000 9713 v12 abituale audit riserva tutte`. Le dieci strategie condividono gli stessi semi. Il modello non copre tutte le interazioni con strumenti, pedine, reliquie, pegni ed eventi. Con due timbri e almeno otto stati di salute complessivi si ottengono 315 vittorie su 1.000 contro 222 controfirmando sempre. In entrambi i gruppi 68 vittorie da almeno 10.000 €.

Prima di presentare il bilanciamento come validato, completare una partita continua senza scenari, provare il computer della demo e osservare cinque persone senza istruzioni. Annotare se sanno dire il costo prima della firma, se vedono il pegno prima di entrare e quale decisione ricordano dopo la sconfitta. Queste prove restano aperte.
