# Le regole vere di Grattini

Regole ricavate leggendo il codice, non i testi mostrati. Percorsi relativi a `src/`.
I numeri di riga valgono per il commit `2a3d9a8`. Il nuovo stile, non ancora salvato in un commit, li sta spostando.
Per rivederli: `git show 2a3d9a8:src/percorso/del/file`.

**Parole da usare sempre uguali:** biglietto, casella, unghia, stato (dell'unghia), tappa, quartiere, oggetto, grattatore, pedina, bottino.
"Turno" vale solo in combattimento: la Fortuna dura **tappe**, non turni.

---

## 1. Il gioco in 6 righe

1. Gratti biglietti per fare soldi e attraversi 4 quartieri. In fondo a ognuno c'è un boss.
2. Le tue vite sono le unghie: ne hai 5. Se muoiono tutte, hai perso.
3. Parti con €0 e 3 biglietti di Nonno Carmelo. Dei premi usciti ne tieni **uno solo**.
4. Per sfidare il boss devi avere abbastanza soldi. Devi solo mostrarli: non li paghi.
5. Se ne hai meno, torni all'inizio della mappa. Soldi e biglietti restano a te.
6. Batti il quarto boss e hai vinto. Scegli anche un vantaggio per la partita dopo.

---

## 2. Unghie

**Ordine:** Kawaii → Sana → Graffiata → Sanguinante → Marcia → Morta (`data/nails.js:4`)

| Stato | Quanto paga un premio |
|---|---|
| Kawaii | il doppio |
| Sana, Graffiata, Sanguinante | tutto |
| Marcia | solo il 25% |
| Morta | non gratta |
| Piede (speciale) | il triplo, calcolato su massimo €500 |
| Pollice Verde (speciale) | ×2,5 |
| Unghia Nera (speciale) | ×0,4 e 15% di rischio che il premio salti |

**Quando si consumano** (`hooks/useNailHandlers.js:52-62`)
- Poveraccio, Sette e Mezzo, Porta Sfortuna, Finto Milionario: 1 stato ogni **4 caselle**. Lo stesso ritmo vale per Ruota e Doppio o Nulla, che però hanno 3 e 1 casella.
- Puzzle, Drago, Miliardario, Mahjong, Jackpot Mix, Turista: 1 stato ogni **3 caselle**.
- Tredici e Maledetto: 1 stato ogni **2 caselle**.
- Combattimento: 1 stato ogni **3 carte**, cioè circa uno per turno (`:146-155`).
- Labirinto, Gratta & Combina e Mappa del Tesoro non consumano unghie: fanno male solo 💀 e 💣.
- Il conto delle caselle non riparte a ogni biglietto: resta sull'unghia.

**Da sapere**
- Se l'unghia muore mentre gratti, passi da solo alla prossima viva e **il biglietto continua** (`:73-76`).
- Mentre gratti non puoi cambiare unghia. Sceglila prima.
- Se gratti anche una sola casella con la Marcia, quel biglietto paga il 25% anche se poi la curi (`components/ScratchCardView.jsx:207-212, 323`).
- Kawaii **si consuma**: senza smalto torna Sana al primo calo (`utils/nail.js:190-194`).
- Con un grattatore in mano l'unghia non si consuma e il premio è almeno intero. Fuoco, sballo e penalità però fanno male lo stesso (`ScratchCardView.jsx:370, 379, 400`).

**Cosa cura**
- Cerotto: +1 stato. Disinfettante: +2 stati. Entrambi arrivano al massimo a Sana.
- Siero Ricrescita: una Morta torna Sana. Mano Protesica: tutte le vive tornano Sane.
- Locanda: vedi sezione 6.
- Ogni combattimento vinto: la prima unghia Morta torna Sana (`hooks/useNodeHandlers.js:492-498`).

---

## 3. I 17 biglietti

`come` massimo 110 caratteri, `rischio` massimo 60. Rischio vuoto = perdi solo il prezzo del biglietto.

| id | come | rischio | verificato |
|---|---|---|---|
| fortunaFlash | Gratta le 6 caselle. Con 2 simboli uguali vinci. | | `data/cards.js:46`, `ScratchCardView.jsx:429-433` |
| setteEMezzo | Scopri le tue carte e somma. Vinci se superi il Banco senza passare 7½. A pari punti vince lui. | Oltre 7½ perdi e l'unghia scende di 1 stato. | `ScratchCardView.jsx:394-406`, `utils/card.js:246-271` |
| portaFortuna | Trova 4 simboli uguali tra 9 caselle. Il jolly ✨ vale come qualsiasi simbolo. | | `data/cards.js:57`, `utils/card.js:374-389` |
| fintoMilionario | Trova 3 simboli uguali tra 9 caselle. | Se perdi o abbandoni, paghi altri €5. | `data/cards.js:60-61`, `ScratchCardView.jsx:516-520` |
| puzzle | Trova 3 forme uguali tra 12 caselle. | Se perdi o abbandoni, l'unghia scende di 1 o 2 stati. | `data/cards.js:63-64`, `hooks/useScratchHandlers.js:300-307` |
| boccaDrago | Trova 4 simboli uguali tra 12 caselle. Due caselle nascondono un fuoco 🔥. | Ogni 🔥 toglie 1 stato all'unghia. Se perdi, un altro. | `ScratchCardView.jsx:369-370`, `utils/card.js:362-371` |
| miliardario | Ogni casella aggiunge soldi. Incassa quando vuoi, prima di trovare uno dei 5 STOP 🛑. | STOP: perdi tutto. Se abbandoni, paghi altri €10. | `utils/card.js:285-294`, `ScratchCardView.jsx:384-391, 489-494` |
| tredici | I numeri che scopri si sommano. Vinci se arrivi a 13 esatto. | Oltre 13 l'unghia perde 1 stato. Se abbandoni, fino a 2. | `ScratchCardView.jsx:374-381, 510` |
| maledetto | Trova 3 simboli uguali tra 16 caselle. | Appena lo apri, tutte le unghie diventano Sanguinanti. | `ScratchCardView.jsx:183-185`, `scratchlite.jsx:1138-1149` |
| ruota | Ferma i 3 rulli. Con 3 simboli uguali vinci il premio grosso, con 2 vinci €20. | | `utils/card.js:297-320`, `ScratchCardView.jsx:297-306` |
| labirinto | Segui la freccia: €8 a casella, più €70 se trovi l'uscita 🏆. Incassa quando vuoi. | Con 💀 perdi tutto e l'unghia scende di 1 stato. | `utils/map.js:332-334`, `scratchlite.jsx:2602-2650` |
| grattaCombina | Gratta una casella in A e una in B. Se sono uguali vinci €20. Con 3 coppie prendi €180. | | `utils/map.js:407-419`, `scratchlite.jsx:2744-2798` |
| mappaTesor0 | Trova i 2 💎: €40 l'uno, €185 se li trovi entrambi. Il numero dice quanti passi mancano al più vicino. | Con 💣 perdi tutto e l'unghia scende di 1 stato. | `utils/map.js:427-440`, `scratchlite.jsx:2904-2945` |
| doppioOnulla | Gratta l'unica casella. Con ✅ raddoppi l'ultima vincita, fino al premio del biglietto. | | `ScratchCardView.jsx:110-115, 421-425` |
| mahjong | Trova 3 tessere uguali tra 9 caselle. | | `data/cards.js:93-95` |
| jackpotMix | Ti serve un grattatore in mano. Trova 3 simboli uguali tra 9 caselle. | Se perdi o abbandoni, l'unghia scende di 1 o 2 stati. | `hooks/useNodeHandlers.js:230-233`, `data/cards.js:96-99` |
| turistaPerSempre | Trova 4 simboli uguali tra 16 caselle. Il jolly ✨ vale come qualsiasi simbolo. | | `data/cards.js:101-105` |

**Prezzi, premi e probabilità di base** (`data/cards.js:45-144`, premi prima di unghia e bonus)

| Biglietto | Costa | Premio | Vince |
|---|---|---|---|
| Il Poveraccio | €0,50 | €1–2 | 32% |
| Sette e Mezzo | €1 | €2–4 | 34% |
| Porta Sfortuna | €2 | €5–10 | 30% |
| Il Finto Milionario | €5 | €18–46 | 30% |
| Puzzle | €10 | €24–60 | 30% |
| Bocca del Drago | €20 | €55–155 | 24% |
| Il Miliardario | €30 | quello che accumuli (€8–110 a casella) | dipende da quando incassi |
| Tredici | €50 | €240–560 | 16% |
| Il Maledetto | €100 | €600–1500 | 13% |
| La Ruota | €15 | 3 uguali €45–75, 2 uguali €20 | 25%, più circa 22% la coppia |
| Il Labirinto | €15 | fino a €182 | ogni casella ha il 24% di 💀 |
| Gratta & Combina | €25 | €20, €40 o €180 | dipende da come giochi |
| Mappa del Tesoro | €35 | €40 o €185 | dipende da come giochi |
| Doppio o Nulla | €20 | fino a €34–58 | 52% |
| Il Mahjong | €25 | €65–135 | 30% |
| Jackpot Mix | €20 | €70–130 | 26% |
| Turista Per Sempre | €40 | €120–280 | 24% |

**Regole comuni**
- Vinto o perso si decide quando il biglietto viene creato, non mentre gratti.
- La Fortuna aggiunge il 6% per punto, fino a 5 punti, e conta **quando prendi il biglietto** (`utils/card.js:235`). Non serve a Miliardario, Labirinto, Combina e Mappa.
- Il Bullone evita la penalità della sconfitta 8 volte su 10. Non ferma fuochi, sballo e STOP.
- La penalità sull'unghia cresce lungo la mappa: al massimo 1 stato fino alla colonna 3, poi 2 (`hooks/useScratchHandlers.js:304-305`).
- Un biglietto su 4 nasconde un oggetto. Mai in Poveraccio, Sette e Mezzo, Miliardario, Tredici, Doppio o Nulla, Labirinto, Combina e Mappa.
- Dopo una vincita di almeno €2, il 30% delle volte puoi rischiarla: 50% raddoppi, 50% perdi tutto.
- Dopo 3 vincite di fila puoi accettare GrattaMania: premi doppi per 3 tappe, ma ogni casella consuma un'unghia a caso.

---

## 3 bis. Sette e Mezzo, passo passo

**Valore delle carte:** Asso = 1. Dal 2 al 7 = il loro numero. Fante, Donna e Re (J, Q, K) = mezzo punto.

1. **Paghi €1.** Nel primo quartiere costa il 10% in meno.
2. **Il Banco gioca per primo e ha già finito.** Ha 2 carte scoperte e un totale fisso, da 2 a 7½. Non pesca mai e non ha una soglia a cui fermarsi.
3. **Tu hai 4 carte coperte.** Grattane una alla volta, nell'ordine che vuoi. Il totale si somma da solo.
4. **Devi superare il Banco, senza passare 7½.** Se il Banco ha 5, ti serve almeno 5½.
5. **Pareggio: vince il Banco.** A pari punti non incassi. Se hai ancora carte puoi continuare; se le hai finite, perdi.
6. **Appena lo superi compare "INCASSA LA VINCITA".** Puoi fermarti subito. Se le scopri tutte e 4 e sei sopra, vinci da solo.
7. **Se passi 7½ hai sballato.** Perdi, e l'unghia in uso scende di 1 stato, anche se usi un grattatore.
8. **Se il Banco ha 7½ non puoi vincere.** Succede solo su biglietti già perdenti.
9. **Il premio va da €2 a €4.** È già deciso: non cambia se ti fermi prima. Poi contano unghia, grattatore e altri bonus.
10. **Se abbandoni** perdi solo il prezzo del biglietto.

Verificato in: `utils/card.js:77-128, 246-271`; `components/ScratchCardView.jsx:394-406, 475-482, 1404-1433`; `data/cards.js:17, 127`.

**Testo consigliato a schermo**
- Sopra le carte del Banco: `BANCO: 5. Ha già finito.`
- Sopra le tue: `TU: 3½. Ti serve più di 5, massimo 7½.`
- In pareggio: `PARI: vince il Banco. Gratta ancora.`
- Con il Banco a 7½: `IL BANCO HA 7½. Nessuno lo batte.`

**Due cose che il proprietario deve sapere**
- Nel commit il Banco è un riquadro laterale con carte da 48×68 px (`ScratchCardView.jsx:996-1022`). Il nuovo `components/scratch/BancoTable.jsx`, in lavorazione, lo mette di fronte alle tue carte. Però la frase "Un'altra carta può farti sballare" è falsa: se sei sopra il Banco non sballi più (vedi sotto).
- Il rischio è finto. Una mano vincente non sballa mai, quindi dopo aver superato il Banco continuare è sicuro. In più, J, Q e K compaiono **solo** nelle mani vincenti (`card.js:90` contro `card.js:116, 123`): chi ne scopre una sa già di aver vinto. È una scelta di gioco da rivedere, non un testo.

---

## 4. Combattimento

**Obiettivo:** porta a zero la vita del nemico prima di finire le unghie.

**Un turno** (`components/CombatView.jsx:562-702`)
1. Vedi in anticipo le 3 mosse del nemico.
2. Hai 9 carte. Vedi il tipo (Botta, Parata, Premio) ma non l'effetto. Ne gratti 3.
3. Per ogni carta c'è uno scambio: prima agisci tu, poi il nemico fa la mossa di quel posto.
4. Finite le 3 carte, ricomincia un turno con 9 carte nuove.

**Le carte**

| Tipo | Carta | Effetto vero |
|---|---|---|
| Botta | Schiaffo | 14 danni |
| Botta | Furto | 16 danni e €8 nel bottino |
| Botta | Strappa | 26 danni |
| Botta | Berserk | 30 danni, ma una tua unghia scende di 1 stato |
| Parata | Scudo, Schiva | identiche: pari la mossa di **questo** scambio |
| Parata | Fortezza | blocco sicuro senza tempismo, costa €15 di bottino |
| Parata | Adrenalina | **non para**: cura 1 unghia, o €12 se sono tutte sane |
| Premio | +8, +15, +22, +35 | soldi nel bottino |
| Premio | Grattino | €0, €8, €12 o €20 |
| Premio | Schedina | 50% +€45, 50% −€15 |
| Premio | All-in | +€30, ma il nemico prende 15 di scudo |

**Tempismo** (`CombatView.jsx:379-410, 621, 732-783`)

| Zona | Quanto è larga | Botta | Parata |
|---|---|---|---|
| Verde | 12% della barra | danno ×1,4 | nessun danno e 14 danni al nemico |
| Giallo | 36% | danno pieno | perdi 1 stato, o il furto si dimezza |
| Rosso | 52% | metà danno | prendi tutto il colpo |

- La parata vale solo se in quello scambio il nemico attacca. Non si conserva.
- **Attacco nemico:** toglie 1 stato, 2 se è pesante. Colpisce la **prima** unghia viva, non quella in uso.
- **Furto nemico:** prende soldi dal bottino, non dal tuo portafoglio.
- **Scudo nemico:** assorbe i colpi prima della vita. Sparisce a inizio turno.
- **Cura nemica:** recupera un po' di vita, solo nei primi 2 turni.
- **Furia:** dal turno 3 non si cura più. I colpi tolgono 1 stato in più, poi 2, poi 3.
- **Combo:** 3 botte nello stesso turno danno +25% del danno fatto nel turno.
- **Con un grattatore in mano** le carte non consumano l'unghia, ma ogni carta usa 1 uso. I colpi nemici fanno male lo stesso.

**Se vinci:** incassi il bottino (doppio contro un'élite) e la prima unghia Morta torna Sana. Un mini boss lascia una reliquia nel 25% dei casi, un boss sempre se te ne manca una.

**Se perdi:** perdi solo quando muoiono tutte le unghie, e finisce la partita. A combattimento iniziato non puoi scappare.

**Nemici** (`data/combat.js:213-224`)

| Nemico | Vita | Scudo a mossa |
|---|---|---|
| Sfidante | 42 | 10 |
| Ladro | 45 | 12 |
| Spacciatore | 48 | 11 |
| Ladro Nascosto | 52 | 14 |
| Poliziotto | 58 | 16 |
| Mini Boss | 70 | 16 |
| Il Broker | 95 | 20 |
| Il Romanaccio | 115 | 22 |
| Il Napoletano | 135 | 22 |
| Il Drago d'Oro | 170 | 26 |

- Le élite hanno +40% di vita, +30% di scudo e tolgono 1 stato in più.
- Il Napoletano fa 4 mosse a turno. La quarta non è annunciata e non si può parare.
- Contro i boss il cursore corre più veloce.

---

## 5. Mappa e tappe

- Vai da sinistra a destra. Scegli una tappa per colonna, fino al boss.
- Prima di entrare puoi grattare fino a 3 biglietti. Dal tabaccaio non c'è limite.
- Ogni tappa scelta consuma 1 tappa di Fortuna. Quando finisce, la Fortuna torna a 0.

**Quartieri e boss** (`data/biomes.js:5-69`)

| Quartiere | Effetto | Boss | Soldi minimi |
|---|---|---|---|
| Tabacchitalia Nord | tabaccai −10% | Il Broker | €200 |
| Centro Slot(Unico) | +1 Fortuna per 5 tappe | Il Romanaccio | €300 |
| Grattanapoli | vincite dei biglietti +10% | Il Napoletano | €500 |
| Quartiere Cinese | segreti con Fortuna 1 | Il Drago d'Oro | €700 |

**Segreti 🔒** (massimo 2 per mappa): serve Fortuna 2, o 1 nel Quartiere Cinese. In alternativa usi il Gettone del Telefono. Dentro scegli **una** cosa: reliquia, biglietto vincente sicuro o grattatore raro.

**Élite ★** (massimo 2 per mappa): bottino doppio, nemico più duro. Sul tabaccaio la stella non fa niente.

**Le tappe**
- **Tabaccaio:** compri biglietti, grattatori e oggetti. C'è anche la slot: €4 a giro.
- **Slot:** 2 uguali €5, 3 uguali €50, tre sette €100.
- **Prestito del Broker:** solo se hai meno di €30. Ti dà €50, al boss ne vuole 80. Se non li hai, perdi tutti i soldi e un'unghia.
- **Locanda:** curi le unghie. Vedi sezione 6.
- **Ladro:** combatti, cedi un oggetto o scappi. La fuga riesce al 50%; se fallisce perdi un oggetto.
- **Mini Boss:** combatti o vai via. Andare via non costa niente.
- **Spacciatore:** vende roba dubbia. Una volta su 4 è nervoso: paghi €15, combatti o scappi (60%).
- **Poliziotto:** multa di €20, o €40 se hai letto il Giornaletto. Se provi a scappare, 80% finisci in cella.
- **Cella:** servono 8 graffi e tutte le unghie vive almeno Sane. Ogni 3 graffi l'unghia in uso peggiora: cambiala spesso.
- **Zaino:** 15% è un ladro. Altrimenti trovi un oggetto, un grattatore o una pedina.
- **Evento:** effetto a caso, spesso buono. Con €10 hai +2 Fortuna per 4 tappe, sicuro.
- **Vecchio:** al massimo un incontro per mappa. Alla terza visita scegli tra Luce e Ombra.
- **Anziana:** 50% cura tutte le unghie di 1 stato, 50% quella in uso diventa Marcia. Se sono tutte sane, te ne strappa 2.
- **Sacerdote:** €5, €15 o €30 per Fortuna +1, +2 o +3. Protegge anche 1, 2 o tutte le unghie da 3 danni.
- **Mendicante:** vende grattatori a prezzo pieno. Con €5 ti dà la Tessera VIP.
- **Chirurgo:** mette un'unghia finta sulla tua unghia **peggiore**.
- **Macellaio:** opera l'unghia **in uso**. Una volta su 4 la uccide. Dal secondo quartiere.
- **Bambino:** compra i biglietti già grattati. Scambia o vende biglietti rari (€30).
- **Streamer:** gratti in diretta. Se vinci premio ×1,5 e una Clip Virale, se perdi −€10.
- **Stregone:** €200 per 5 dita in più, tutte Graffiate. Poi €100 per l'Unghia del Piede.
- **Guantaio:** Guanto da BOSS per €60, oppure €20 e un'unghia.
- **Pedinaro:** vende e scambia pedine. Uno per quartiere.
- **Maestro del Tè:** cura e Fortuna per €5, €15 o €40. Solo nel Quartiere Cinese.

---

## 6. Locanda, grattatori, oggetti, pedine

Massimo 90 caratteri per descrizione.

### Locanda
- **Per Terra (gratis)**: Ogni unghia rovinata sale di 1 stato. Il 50% delle volte arriva un ladro.
- **Bettola (€6)**: 1 unghia torna Sana. Il 25% delle volte ti rubano un oggetto.
- **Camera Media (€22)**: 2 unghie tornano Sane: prima le rovinate, poi le morte.
- **Suite (€110)**: 5 unghie tornano Sane, anche le morte.
- **Manicure Kawaii (€175)**: Tutte le unghie diventano Kawaii, anche le morte. Premi doppi.

Nelle stanze a pagamento, il 20% delle volte fai un sogno con un effetto buono o cattivo.

### Grattatori
Ogni uso vale un biglietto intero. In combattimento vale una carta.
- **Bottone**: Premio +20%. 1 uso.
- **Bullone**: Se perdi, 8 volte su 10 eviti la penalità del biglietto. 1 uso.
- **Unghia Finta**: Gratta al posto dell'unghia, senza consumarla. 3 usi.
- **Plettro**: Premio doppio. Se ce l'hai in mano, i ladri non ti vedono. 1 uso.
- **Moneta d'Argento**: Premio doppio. 2 usi.
- **Moneta d'Oro**: Premio ×4. 1 uso.
- **Disco Rotto**: Scopri 2 caselle alla volta. Non funziona su Tredici. 1 uso.
- **Chiave d'Ottone**: Parti con 2 caselle già scoperte sui biglietti a simboli più cari. 1 uso.
- **Porta-Chiavi**: Non finisce mai, ma si rompe dopo 3 sconfitte di fila.
- **Gettone Autolavaggio**: Dopo la grattata le unghie vive tornano Sane e GrattaMania finisce. 1 uso.
- **Moneta Cinese**: Se vinci, premio ×5 e vai nel Quartiere Cinese. Oggi non si trova nel gioco.
- **Guanto da BOSS**: Solo contro il boss: i suoi colpi non toccano le unghie. Poi si rompe.
- **Coltello Affilato**: Solo in combattimento: la prossima Botta fa +50% di danno. 1 uso.
- **Fascia da Polso**: Solo in combattimento: la zona verde è larga il doppio. Dura uno scontro.
- **Guanto di Ferro**: Solo in combattimento: la prima Parata è perfetta da sola. 1 uso.

### Oggetti
- **Cerotto**: Cura un'unghia di 1 stato, fino a Sana.
- **Disinfettante**: Cura un'unghia di 2 stati, fino a Sana.
- **Sigaretta**: +1 Fortuna per 4 tappe. Dopo 3 biglietti l'unghia in uso diventa Nera.
- **Sigaretta con Erba**: Cura l'unghia, +2 Fortuna per 4 tappe. Dopo 4 biglietti: Pollice Verde.
- **Quinta fumata**: Alla quinta sigaretta, di qualsiasi tipo, perdi 5 Fortuna per tutta la partita.
- **Crema Rinforzante**: L'unghia ignora i prossimi 3 danni.
- **Smalto**: L'unghia diventa Kawaii e ignora i prossimi 3 danni.
- **Cappello Sbirro**: Se lo indossi scaccia una volta poliziotto, ladro o spacciatore. Attira guai.
- **Siero Ricrescita**: Un'unghia Morta torna Sana.
- **Mano Protesica**: Tutte le unghie vive tornano Sane.
- **Clip Virale**: La prossima vincita vale il doppio.
- **Giornaletto**: +3 Fortuna per 6 tappe. Se incontri il poliziotto, la multa è €40.
- **Tessera VIP**: Dal tabaccaio compaiono nuovi biglietti e oggetti rari.
- **Timbro VINCENTE**: Tutti i biglietti in tasca diventano vincenti. Oggi non si trova nel gioco.

### Unghie speciali
- **Plastica (€6)**: 3 biglietti, premio dimezzato. Non si rovina, poi muore.
- **Ferro (€25)**: 4 biglietti, premio pieno. Non si rovina, poi muore.
- **Oro (€50)**: 5 biglietti, premio +50%. Non si rovina, poi muore.
- **Neonato (€20)**: 1 biglietto vincente sicuro, premio dimezzato. Poi muore.
- **Marcione (€15)**: 2 biglietti vincenti sicuri, premio dimezzato. Poi muore.
- **Baddie (€60)**: 9 biglietti vincenti sicuri, premio pieno. Poi muore.
- **Sacra (€40)**: 1 biglietto vincente sicuro, premio triplo. Poi torna Sana.

### Reliquie
Durano tutta la partita.
- **Malocchio**: I fuochi 🔥 diventano jolly ✨.
- **Cornetto Rosso**: La Fortuna non scende mai sotto 1.
- **Maneki Neko**: Vincite +10%. In combattimento la zona verde è più larga.
- **Occhio di Tigre**: Ignora il primo fuoco di ogni biglietto e il primo colpo di ogni scontro.
- **Dado Truccato**: Quando rischi una vincita raddoppi al 65%, non al 50%.

### Pedine
Ne usi una alla volta e ne porti 3. Si cambiano solo sulla mappa. Testi di partenza: `data/tokens.js:49-193`.
- **Gettone d'Ottone**: La pedina di partenza. Nessun effetto.
- **Fiche Blu**: Tabaccai −10%, ma bottini dei combattimenti −10%.
- **Moneta del Vicolo**: +€8 dopo uno scontro vinto. La locanda costa €5 in più.
- **Biglia del Bambino**: Un biglietto gratis al primo evento. Con 5 o più ne perdi uno a ogni quartiere.
- **Gettone del Telefono**: Una volta a quartiere, con €1 apri un segreto. 1 volta su 5 sbagli numero.
- **Pedina Magnetica**: +€1 a tappa, ma i poliziotti sono il doppio.
- **Sassolino**: I furti fanno metà danno. In locanda curi 1 unghia in meno, minimo 1.
- **Dado Scheggiato**: Una volta a quartiere apri una strada in più. Quella tappa diventa élite.
- **Santino Plastificato**: Annulla una multa, un furto o una maledizione. Poi −1 Fortuna per 3 tappe.
- **Fiche Truccata**: I segreti chiedono 1 Fortuna in meno, minimo 1. Tabaccai +15%.
- **Mezzo Corno**: +1 Fortuna nelle colonne pari, −1 in quelle dispari.
- **Dente d'Oro**: Chirurgo e Macellaio −20%. Il difetto oggi non scatta mai.
- **Gettone dell'Autoscontro**: Sulle tappe pericolose, 25% di finire in quella accanto.
- **Testa o Croce**: Dal tabaccaio, metà delle volte −20% e metà +20%.
- **Gettone Nero**: Bottini élite più ricchi, ma fino a 2 élite in più sulla mappa.
- **Gettone Contraffatto**: Vale il triplo negli scambi. Il poliziotto lo prende e paghi €20.
- **Moneta Incollata**: +1 Fortuna, ma non puoi toglierla per 3 tappe.
- **Pedina del Debito**: +€30 la prima volta che la usi. Finché ce l'hai, la locanda costa €10 in più.
- **Lira del '99**: Dal tabaccaio: 5% vale €20, altrimenti −1 Fortuna una volta a quartiere.
- **Pedina Invisibile**: 15% di non essere visto dai ladri. Dal tabaccaio niente sconti.
- **Sorpresina**: Al primo boss battuto diventa una pedina nuova. Prima non fa niente.
- **Ferro da Stiro**: +€20 ogni 5 tappe di fila senza ladri, mini boss o boss.
- **Tappo di Spumante**: +€10 alla prima tappa di ogni quartiere, ma un ladro in più sulla mappa.
- **Gettone del Flipper**: 3 tappe uguali di fila: +€15. Alla quarta si spegne per 1 tappa.
- **Gettone di Madreperla**: Vincite dei biglietti +15%, ma un ladro in più sulla mappa.
- **Prisma di Cristallo**: +1 Fortuna negli eventi. Il difetto oggi non scatta mai.
- **Pellicola 35mm**: Bottino +20% da ladri e spacciatori. Ogni scontro costa €3.
- **Gettone dell'Umore**: Unghie rovinate: locanda −20%. Più di €100: tabaccai +10%.
- **Gettone Aura**: Vincita da €20 in su: +1 Fortuna per 2 tappe. Il difetto oggi non scatta mai.
- **Retino Tipografico**: Biglietti −10%. Se fai il premio massimo, prendi il 10% in meno.
- **Goccia di Mercurio**: Ignori il primo colpo di ogni scontro. Ogni 5 tappe un'unghia peggiora.
- **Gettone VHS**: Dovrebbe far rigiocare uno scontro perso. Oggi non funziona.
- **Specchietto del Barbiere**: Tabaccai −15%, ma la mappa va da destra a sinistra.

---

## 7. Tutorial in 4 pagine

Massimo 4 regole per pagina, 80 caratteri l'una.

### LE DITA
1. Le unghie sono le tue vite: ne hai 5. Se muoiono tutte, hai perso.
2. Ogni 4 caselle l'unghia peggiora. Con i biglietti più cari, ogni 3 o 2.
3. Marcia paga solo il 25%. Morta non gratta: passi a un'altra unghia.
4. Un grattatore gratta al posto dell'unghia. Cerotti e locanda la curano.

### IL DUELLO
1. Porta a zero la vita del nemico prima di finire le unghie.
2. Gratta 3 carte su 9: Botta fa danno, Parata difende, Premio dà soldi.
3. Vedi prima le mosse del nemico. Quando attacca, gratta una Parata.
4. Ferma il cursore nel verde: colpisci più forte o pari senza danni.

### LA STRADA
1. Vai da sinistra a destra: scegli una tappa per colonna, fino al boss.
2. Il boss ti riceve solo se hai abbastanza soldi. Non te li prende.
3. Se ne hai meno, torni all'inizio della mappa con soldi e biglietti.
4. Prima di ogni tappa puoi grattare fino a 3 biglietti.

### LA PEDINA
1. È il gettone che ti muove sulla mappa.
2. Ogni pedina ha un vantaggio e quasi sempre un difetto. Cliccala per leggerli.
3. Ne porti al massimo 3 e ne usi una alla volta.
4. La cambi solo sulla mappa, prima di scegliere la tappa.

Furia, combo, élite e segreti sono fuori apposta: si spiegano quando compaiono. La furia è già spiegata all'inizio di ogni scontro (`CombatView.jsx:1099`).

---

## 8. Incongruenze trovate

Per ogni riga ho letto sia il testo sia il codice. "Testo" = correggi la scritta. "Codice" = la promessa è giusta ma il gioco non la mantiene. "Decidere" = scelta del proprietario.

### Gravi: il giocatore sbaglia per colpa del testo

| # | Testo mostrato | Cosa succede davvero | Correggere |
|---|---|---|---|
| 1 | Sette e Mezzo: nessun testo dice chi vince in pareggio (`data/cards.js:11, 187`) | Vince il Banco (`ScratchCardView.jsx:402, 1406`) | Testo |
| 2 | Sette e Mezzo: massimo €5 (`data/cards.js:49`) | Massimo €4 (`data/cards.js:127`) | Testo |
| 3 | Labirinto: €6 a passo, uscita €50 (`data/cards.js:223`) | €8 e €70 (`utils/map.js:333-334`) | Testo |
| 4 | Gratta & Combina: +€15 (`data/cards.js:227`) | +€20 (`utils/map.js:407`) | Testo |
| 5 | Labirinto e Mappa: "perdi… un'unghia" (`scratchlite.jsx:2618-2619, 2925-2926`) | L'unghia scende di 1 stato (`useNailHandlers.js:88-94`) | Testo |
| 6 | Maledetto: "apre la maledizione", senza dire cosa fa (`data/cards.js:76, 215`) | Tutte le unghie migliori diventano Sanguinanti, prima di grattare (`scratchlite.jsx:1139-1146`) | Testo, prima dell'acquisto |
| 7 | Tutorial: un'unghia peggiora ogni 3 caselle (`TutorialDesk.jsx:65, 213`) | Ogni 4, 3 o 2 secondo il biglietto (`useNailHandlers.js:52-55`) | Testo |
| 8 | Tutorial: Kawaii "non si consuma per usura" (`TutorialDesk.jsx:81`) | Torna Sana al primo calo (`utils/nail.js:190-194`) | Testo |
| 9 | Tutorial: se l'unghia muore "il biglietto si annulla" (`TutorialDesk.jsx:214`) | Passi a un'altra unghia e il biglietto continua (`useNailHandlers.js:73-76`) | Testo |
| 10 | "UNGHIA PROTETTA" (`ScratchCardView.jsx:1183`) e Unghia Finta "niente danni" (`data/items.js:80`) | Fuochi, sballo e penalità colpiscono lo stesso (`ScratchCardView.jsx:370, 379, 400`) | Decidere |
| 11 | Gettone VHS: rigiochi uno scontro perso (`data/tokens.js:186`) | Non succede mai: lo scontro finisce solo con `won: true` (`CombatView.jsx:917-918`) e la sconfitta porta al game over (`scratchlite.jsx:336-342`) | Codice |
| 12 | Dente d'Oro, Prisma, Aura: penalità quando perdi uno scontro (`data/tokens.js:101, 163, 175`) | Stesso motivo: non scattano mai (`useNodeHandlers.js:630-677` irraggiungibile) | Decidere |
| 13 | Tappa élite: "PREMI DOPPI" (`NodeThreshold.jsx:98`, `MapBoard.jsx:198`) | Sul tabaccaio non cambia niente: il doppio vale solo negli scontri (`utils/map.js:286`, `useNodeHandlers.js:499`) | Codice: togli il tabaccaio dalle élite |
| 14 | Follower: "ti invieranno donazioni in combat" (`useScratchHandlers.js:212`) | Il numero di follower viene salvato ma mai usato | Decidere |
| 15 | Impianto Ferro "attira ladri", Oro "ALTO PERICOLO LADRI" (`data/items.js:49-50`) | Nessun codice collega questi impianti ai ladri | Decidere |

### Biglietti

| # | Testo mostrato | Cosa succede davvero | Correggere |
|---|---|---|---|
| 16 | Miliardario: "se perdi, paghi altri €10" (`data/cards.js:70`) | Con lo STOP non paghi; paghi solo se abbandoni (`ScratchCardView.jsx:510`) | Testo |
| 17 | Miliardario: massimo €340 (`data/cards.js:69`) | 11 caselle da €8 a €110: puoi superarlo (`utils/card.js:288-294`) | Testo |
| 18 | Tredici: "costa cara la sfortuna" (`data/cards.js:73`) | Oltre 13: 1 stato. Se abbandoni: fino a 2 (`ScratchCardView.jsx:379, 510`) | Testo |
| 19 | Puzzle: "danneggia l'unghia di 2 stati" (`data/cards.js:64`) | Solo se perdi; fino alla colonna 3 è 1 stato (`useScratchHandlers.js:305`) | Testo |
| 20 | Jackpot Mix: "a unghia nuda si spezza" (`data/cards.js:97, 243`) | Senza grattatore non puoi proprio grattarlo (`useNodeHandlers.js:230-233`) | Testo |
| 21 | Ruota: "JACKPOT!" (`ScratchCardView.jsx:670`) | Compare anche con 2 uguali, che danno €20 (`ScratchCardView.jsx:300-304`) | Codice |
| 22 | Doppio o Nulla: "il doppio della tua ultima vincita" (`data/cards.js:235`) | Con un tetto di €34–58 (`ScratchCardView.jsx:115`) | Testo |
| 23 | GrattaMania: "ogni cella grattata danneggia 1 unghia" (`useScratchHandlers.js:232`) | Serve colpire 3 volte la stessa unghia (`useNailHandlers.js:38-42`) | Testo |

### Oggetti, reliquie, pedine

| # | Testo mostrato | Cosa succede davvero | Correggere |
|---|---|---|---|
| 24 | Giornaletto: "per 6 grattate" e "+€15 di multa" (`data/items.js:19`) | 6 tappe, multa +€20: da 20 a 40 (`useItemHandlers.js:244`, `useEventHandlers.js:519`) | Testo |
| 25 | Sigarette: nessun avviso (`data/items.js:7-8`) | La quinta toglie 5 Fortuna per sempre (`useItemHandlers.js:131-142`) | Testo |
| 26 | Maneki Neko: "+10% chance vincita" (`data/items.js:67`) | +10% sul premio, non sulla probabilità (`ScratchCardView.jsx:228`) | Testo |
| 27 | Occhio di Tigre: "per ogni nuovo nodo" (`data/items.js:68`) | Una volta per biglietto e per scontro (`ScratchCardView.jsx:309-314`, `CombatView.jsx:499`) | Testo |
| 28 | Moneta Cinese: "vincita ASSICURATA" (`data/items.js:96`) | Moltiplica ×5, ma solo se il biglietto vince (`useScratchHandlers.js:139`, `ScratchCardView.jsx:223`) | Testo |
| 29 | Baddie: non dice che vinci sempre (`data/items.js:33`) | Rende vincente ogni biglietto (`useNodeHandlers.js:272-274`) | Testo |
| 30 | Plastica, Ferro, Oro: non dicono che poi l'unghia muore (`data/items.js:48-50`) | Finiti gli usi, muore (`useScratchHandlers.js:20, 127`) | Testo |
| 31 | Pedina del Debito: "Locanda −€10" (`data/tokens.js:128`) | Costa €10 **in più** (`utils/tokens.js:225`) | Testo |
| 32 | Cappello Sbirro: "ignora poliziotto" (`data/items.js:10`) | Scaccia anche ladri e spacciatori, poi si consuma (`EventView.jsx:119, 161`) | Testo |
| 33 | Moneta Cinese e Timbro VINCENTE hanno una descrizione (`data/items.js:14, 96`) | Nessun punto del codice li assegna al giocatore | Decidere |

### Combattimento

| # | Testo mostrato | Cosa succede davvero | Correggere |
|---|---|---|---|
| 34 | Strappa "morta istantanea", Schiaffo "degrada 1 stato", Berserk "strappa unghia nemico" (`data/combat.js:9-13`) | Il nemico ha vita, non unghie: 26, 14 e 30 danni (`CombatView.jsx:331-336`) | Testo |
| 35 | Schiva "schiva tutto", Scudo "blocca il prossimo attacco" (`data/combat.js:16-17`), tutorial "pari il prossimo attacco" (`TutorialDesk.jsx:113`) | Identiche: serve il tempismo e valgono solo in quello scambio (`CombatView.jsx:591, 682-691`) | Testo |
| 36 | Grattino: "trovi un grattino in omaggio" (`data/combat.js:28`) | Dà €0–20 di bottino, nessun biglietto (`CombatView.jsx:350-354`) | Testo |
| 37 | Mossa nemica: "ti colpisce le unghie" (`CombatView.jsx:1060`) | Se è un furto prende soldi dal bottino (`CombatView.jsx:765-768`) | Testo |
| 38 | Maestro del Tè: il Drago attacca "ogni 2 round", "nei round pari" (`useEventHandlers.js:712-713`) | Le mosse sono casuali (`utils/combat.js:25-31`) | Testo |

### Tappe, locanda, vantaggi

| # | Testo mostrato | Cosa succede davvero | Correggere |
|---|---|---|---|
| 39 | Locanda: "costo €5-50" (`data/map.js:27`) | Da gratis a €175 (`LocandaView.jsx:134-138`) | Testo |
| 40 | Per Terra: "unghie a metà strada" (`LocandaDesk.jsx:23`) | Sempre +1 stato (`useNodeHandlers.js:297`) | Testo |
| 41 | Suite: "le unghie tornano Sane, anche le morte" (`LocandaDesk.jsx:26`) | Al massimo 5; con la Doppia Mano ne hai 10 (`LocandaView.jsx:137`) | Decidere |
| 42 | Mendicante: "prezzi scontati" (`data/map.js:31`) | Prezzo pieno (`useEventHandlers.js:265-267`) | Testo |
| 43 | Guantaio: "protegge dal prossimo combattimento" (`data/map.js:45`) | Solo contro il boss (`scratchlite.jsx:2363`) | Testo |
| 44 | Chirurgo: non dice quale unghia opera (`EventView.jsx:177-186`) | La peggiore, anche una Morta (`useEventHandlers.js:218-219`) | Testo |
| 45 | Mini Boss: "chi vince si prende un'unghia dell'altro" (`EventView.jsx:265`) | Se vinci ne rinasce una tua; se perdi finisce la partita. Rifiutare è gratis (`EventView.jsx:268`) | Testo |
| 46 | Poliziotto: spia lo spacciatore, "addio sconti" (`EventView.jsx:302`) | Nessuno sconto: da lì in poi ti attacca (`EventView.jsx:130-137`) | Testo |
| 47 | Sacerdote: i bottoni parlano solo di Fortuna (`EventView.jsx:356-360`) | Protegge anche 1, 2 o tutte le unghie (`useEventHandlers.js:644-672`) | Testo |
| 48 | Tutorial: pedine "negli zaini e dal boss" (`TutorialDesk.jsx:248`) | Anche dal Pedinaro e in regalo dai personaggi (`data/tokens.js:200-211`) | Testo |
| 49 | Fortuna in "turni" (`EventView.jsx:356`, `statusChips.js:24`) | Si consuma scegliendo una tappa (`useNodeHandlers.js:59-66`) | Testo |
| 50 | Sogno: "+2 Fortuna per la prossima carta" (`useNodeHandlers.js:456`) | Dura 1 tappa e vale solo sui biglietti nuovi (`utils/card.js:235`) | Testo |
| 51 | Unghia d'Acciaio: "nessun danno in combattimento" (`data/biomes.js:127`) | Toglie solo 1 danno a colpo (`scratchlite.jsx:2365-2368`) | Testo |
| 52 | Grattatore Rapido: "ogni 2 celle invece di 3" (`data/biomes.js:139`) | Una casella in meno: 3, 2 o 1 (`useNailHandlers.js:55-56`) | Testo |

### Da provare in gioco
- **Cella:** per uscire servono 8 graffi con tutte le unghie vive almeno Sane, ma ogni 3 graffi una Sana diventa Graffiata e ti blocca. Con la sola unghia in uso non basta: devi cambiarla o curarti. Lo schermo non lo dice (`scratchlite.jsx:2388-2468`).
