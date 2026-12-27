# Grattini · Beta 2 desktop

Apri Grattini-Beta-2.html in Chrome da computer. Il gioco funziona offline. La prima beta e la sua guida restano separate.

## A cosa serve comprare dopo il colpo grosso

Finisci biglietti di tipo diverso pagati almeno 5 € ciascuno nel quartiere. Valgono anche i perdenti. I doppioni, i biglietti abbandonati, quelli di Carmelo, i falsi e quelli di contrabbando sono esclusi. Le etichette rosa al banco indicano quali biglietti fanno avanzare la serie.

1. **Taglio** sposta la prima mossa del boss in fondo alla fila. Usalo prima di giocare una carta nel turno scelto.
2. **Strappo** si aggiunge al Taglio. Attivalo prima di grattare una carta per saltare la risposta del boss a quella carta. Puoi cambiare idea prima di grattare. Non copre la quarta mossa extra del Napoletano.
3. **Strappo +15** aggiunge 15 danni diretti allo stesso Strappo.

Usi Taglio e Strappo una volta ciascuno. La serie si azzera quando batti il boss.

## Come leggere un duello

Scegli tre carte su nove. La lamina mostra la tecnica, il valore si scopre grattando. Il verde segnala un effetto già disponibile. Guarda cosa sta per fare il rivale prima di giocare la prima carta. Ogni mano offre sei tecniche, due per tipo, al massimo due copie per tecnica. Dal secondo turno l’ultima tecnica giocata per ciascun tipo riposa per una mano. Se scegli Carica, Affondo e Rilancio, al turno seguente trovi Specchio e Agguato al posto di Carica e Rilancio.

| Tecnica | Effetto |
| --- | --- |
| Carica | +12 danni se giochi subito dopo un Attacco. |
| Affondo | Attraversa lo scudo già attivo. |
| Revoca | Annulla la cura o lo scudo in arrivo. |
| Spina | Subito dopo una Parata, 12 danni oltre lo scudo. |
| Taglia | Subito dopo un Attacco, 8 € extra nel bottino dello scontro. |
| Rilancio | Subito dopo un Premio, se hai almeno 10 € nel bottino, ne spendi 10 per 14 danni in più. |
| Agguato | +10 danni contro un Attacco, anche un furto. Il colpo del rivale passa. |
| Specchio | Contro una difesa infliggi 12 danni diretti prima che il rivale alzi lo scudo. |
| Scippo | Annulla la cura e infligge 10 danni diretti anche in furia. |

Con il Guanto da Boss, lasciare passare un colpo fisico pieno può regalare 8 punti di scudo al rivale. I furti seguono le proprie regole.

## Quattro avversari, quattro regole

- **Il Broker** offre l'ingresso anticipato da 140 € fino a poco meno di 200 €. Guadagna 1 vita per euro mancante, arrotondato in alto. Puoi sempre rifare il giro. Il prezzo d'ingresso non si paga, ma i debiti vanno restituiti. Il primo Premio di ogni turno aggiunge 12 € al bottino, che può ancora essere rubato.
- **Il Romanaccio** guadagna 8 di scudo quando ripeti un tipo di carta di fila. Alterna i tipi e chiudi con Premio per 18 € extra.
- **Il Napoletano** perde la sua quarta mossa se hai giocato Attacco, Parata e Premio nello stesso turno, in qualsiasi ordine.
- **Il Drago d’Oro** espone una scaglia. La seconda carta deve corrispondere al simbolo indicato per distruggere lo scudo e infliggere 8 danni diretti. Da metà vita in giù ne infliggi 16.

## Quattro combinazioni sui biglietti acquistati

| Attrezzo e compagno | Effetto |
| --- | --- |
| Bottone e Gettone d’Ottone | Una sconfitta su un biglietto da almeno 5 € ti dà un Cerotto se c’è spazio nello zaino. |
| Unghia Finta e Cornetto Rosso | Un petalo in più se perdi, fino a quattro per biglietto. |
| Disco Rotto e Retino Tipografico | Sui tris e poker compatibili, quando manca un simbolo il Bis può aprirsi con cinque caselle ancora coperte. |
| Bottone o Ditale con Dado Truccato | A Sette e Mezzo scarti la prima carta che ti farebbe sballare. Il secondo sballo vale. |

Impugna lo strumento e, se serve, attiva la pedina prima della grattata. La combinazione appare accanto al biglietto. I grattini introduttivi e quelli di contrabbando sono esclusi.

## Favori

Lo scontrino del Mendicante può darti una copia dell’attrezzo dalla Guantaia oppure un passaggio sicuro dal Ladro. Il cero del Sacerdote vale una cura dall’Anziana o Fortuna dallo Stregone. Il verbale del Poliziotto interessa allo Streamer e allo Spacciatore. Puoi controllarli in Effetti. Un favore usato non torna nella stessa partita.

## Cose da provare

- Torna dal Mendicante per trovare quattro assortimenti a rotazione. Il Bambino ricorda le serie comprate e paga meno i doppioni. Se sei senza biglietti, prova a parlare con lo Streamer.
- Controlla sotto la mano le cariche di smalto e confrontale con i riflessi sull'unghia. Il timbro oltre i tre necessari per l'Oro resta in riserva.
- Prova a incassare prima sul Miliardario. Il massimo teorico di 1.210 € è la somma di undici premi da 110 € prima dei moltiplicatori.

## Come leggere un incasso

Il biglietto distingue le caselle che pagano dagli STOP che hai bloccato. Sul Miliardario, il primo STOP protetto porta il segno del Bullone. Con la Magnetica puoi fermarne anche un secondo, segnato in viola.

Lo scontrino parte dal premio base e stampa una riga per ogni effetto che modifica il totale. Premi **Salta** per vedere subito il risultato, poi **Vedi calcolo** per controllare le singole variazioni. Puoi ritirare anche durante il conteggio. **Rapido** conserva la preferenza per i biglietti successivi se il browser consente il salvataggio locale. Il movimento ridotto del sistema salta il conteggio.

I cinque livelli di vincita dipendono dall'importo e dal prezzo pagato. Un recupero parziale o un rimborso ha un messaggio separato.

## Riproducibilità

Eseguire `npm test`, `npm run build` e `node scripts/single-file.mjs /tmp/Grattini-Beta-2.html`. Per confrontare le strategie attuali eseguire `node scripts/simula-attuale.mjs 1000 421 abituale`. La simulazione di ricchezza v7–v12 conserva la pesca storica. Le sue statistiche non misurano il nuovo duello. Risultati e limiti delle verifiche in PLAYTEST-2026-12-27.md.

SHA-256 del file distribuito `1aa9d35b3ff5d0966a16f637df69fb5363bcfd165bb78776f702b82857e165e6`
