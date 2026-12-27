// ─── SCRATCH CARD DEFINITIONS ────────────────────────────────
export const SYMBOLS = ["7","$","★","♦","♣","♠","#","!"];

// Valori carte per Sette e Mezzo
export const CARD_VAL_MAP = {A:1,"2":2,"3":3,"4":4,"5":5,"6":6,"7":7,J:0.5,Q:0.5,K:0.5};
export const CARD_SUITS   = ["♠","♥","♦","♣"];
export const CARD_RANKS   = ["A","2","3","4","5","6","7","J","Q","K"];

export const CARD_SYMBOLS = {
  fortunaFlash:    ["★","☆","✦","✧","◎","⭑"],
  setteEMezzo:     ["A","2","3","4","5","6","7","J","Q","K"],
  portaFortuna:    ["🍀","🌙","⭐","🌈","🐞","💫"],
  fintoMilionario: ["$","€","£","¥","₿","¢"],
  puzzle:          ["▲","▼","◆","○","■","◇"],
  boccaDrago:      ["🐉","🔥","☄","⚡","💥","🌋"],
  miliardario:     ["🥂","🚢","✈","🏆","💎","🎩"],
  tredici:         ["1","2","3","4","5","6","7","8","9"],
  // 16 celle e tris vincente: servono almeno 8 simboli validi (🔥 è riservato
  // alle trappole) perché una carta perdente possa stare senza tris.
  maledetto:       ["💀","☠","🔥","👁","🩸","⛧","🦇","🐍","🌑","🥀"],
  ruota:           ["🍒","🍋","🔔","💎","7️⃣","🍀"],
  doppioOnulla:    ["✅","❌"],
  mahjong:         ["🀄","🎴","🏮","🧧","🐲","🐉"],
  // Set a tema per i biglietti che usavano quello generico (SYMBOLS).
  // Sempre 8 simboli come SYMBOLS: stessa distribuzione, cambia solo il disegno.
  jackpotMix:       ["⚙️","🗜️","🪙","🔧","💰","🧲","🪛","🔨"],
  turistaPerSempre: ["✈️","🌴","🍹","🧳","🌺","🏖️","📸","🗺️"],
  labirinto:        ["🗝️","🧭","🐍","🕯️","🗿","💎","🏺","🦂"],
  grattaCombina:    ["🍒","🍋","🍇","🍉","🍊","💎","🔔","⭐"],
  mappaTesor0:      ["💰","🧭","🗝️","⚓","🦜","💎","🏴‍☠️","🗺️"],
};

// Il premio di misura vale contro un Banco alto. Il 7½ ha sempre precedenza.
export const SETTE_PRIZES = { beat: 1, close: 2, exact: 6 };
export const SETTE_AMOUNTS=[{type:1,w:45},{type:2,w:40},{type:3,w:12},{type:5,w:3}];
export const setteEMezzoPrize=(total,banco,base=SETTE_PRIZES.beat)=>{
  if(total>7.5 || total<=banco)return 0;
  if(total===7.5)return SETTE_PRIZES.exact;
  return banco>=6 && total===banco+.5 ? Math.max(base,SETTE_PRIZES.close) : base;
};
export const SETTE_BANCO = { min: 4, max: 7 };

// Il Miliardario estrae con reinserimento. Listino e stampa usano lo
// stesso massimo teorico, senza anticipare il totale della singola matrice.
export const COLLECT_VALUES = [8, 15, 20, 35, 55, 110];
export const STOP_COUNT = 5;
const collectGrid = {rows:4, cols:4};
const collectMax = (collectGrid.rows * collectGrid.cols - STOP_COUNT) * Math.max(...COLLECT_VALUES);

export const CARD_TYPES = [
  { id:"fortunaFlash",    name:"Il Poveraccio",       emoji:"🪙", cost:0.5, rows:2, cols:3, matchNeeded:2, maxPrize:2,
    malus:null, desc:"Con 2 simboli uguali vinci.", tier:1, mechanic:"match",
    theme:{ border:"#44bb44", bg:"#0a130a" } },
  { id:"setteEMezzo",     name:"Sette e Mezzo",        emoji:"🃏", cost:1,   rows:2, cols:4, matchNeeded:3, maxPrize:6,
    malus:null, desc:"Supera il Banco senza passare 7½. Il 7½ esatto paga di più.", tier:1, mechanic:"setteemezzo",
    theme:{ border:"#ccaa00", bg:"#131000" } },
  // Quattro simboli, contando il jolly al massimo una volta.
  { id:"portaFortuna",    name:"Porta Sfortuna",       emoji:"🐈‍⬛", cost:2,   rows:3, cols:3, matchNeeded:4, maxPrize:10,
    malus:null, desc:"Trova 4 simboli uguali. C'è un jolly.", tier:2, mechanic:"jolly",
    theme:{ border:"#00bb55", bg:"#0a1510" } },
  { id:"fintoMilionario", name:"Il Finto Milionario",  emoji:"💵", cost:5,   rows:3, cols:3, matchNeeded:3, maxPrize:46,
    malus:{ type:"payExtra", amount:5, desc:"Se perdi o abbandoni, paghi altri €5." }, desc:"Verifica le cifre con la lampada UV. Incassa un titolo autentico.", tier:2, mechanic:"match",
    theme:{ border:"#00cccc", bg:"#001515" } },
  { id:"puzzle",          name:"Puzzle",               emoji:"🧩", cost:10,  rows:4, cols:3, matchNeeded:3, maxPrize:60,
    malus:{ type:"nailDamage", amount:2, desc:"Se perdi o abbandoni, l'unghia scende di 1 o 2 stati." }, desc:"La prima grattata scopre anche un pezzo gemello, se c’è. Trova 3 forme uguali.", tier:3, mechanic:"match",
    theme:{ border:"#3d8bff", bg:"#08101f" } },
  { id:"boccaDrago",      name:"Bocca del Drago",      emoji:"🐲", cost:20,  rows:4, cols:3, matchNeeded:4, maxPrize:155,
    malus:null, desc:"Raccogli oro e incassa prima di svegliare il drago.", tier:3, mechanic:"trap",
    theme:{ border:"#ff8800", bg:"#1a0800" } },
  { id:"miliardario",     name:"Il Miliardario",       emoji:"💰", cost:30,  ...collectGrid, matchNeeded:4, maxPrize:collectMax,
    malus:{ type:"payExtra", amount:10, desc:"STOP: perdi tutto. Se abbandoni, paghi altri €10." }, desc:"Accumula soldi e incassa prima dello STOP.", tier:3, mechanic:"collect",
    theme:{ border:"#ffdd00", bg:"#141100" } },
  { id:"tredici", name:"Banco 13", emoji:"🎯", cost:50, rows:1, cols:3, matchNeeded:0, maxPrize:560,
    malus:null, desc:"Incassa o punta sul colore ×2 o sul numero ×4.", tier:4, mechanic:"banco13",
    theme:{ border:"#e1bc5c", bg:"#114538" } },
  { id:"maledetto",       name:"Il Maledetto",         emoji:"😈", cost:100, rows:4, cols:4, matchNeeded:3, maxPrize:1500,
    malus:null, desc:"Trova un tris. Puoi sacrificare fino a due unghie per moltiplicare il premio.", tier:4, mechanic:"match",
    theme:{ border:"#990000", bg:"#0a0000" } },
  { id:"ruota",           name:"La Ruota",             emoji:"🎡", cost:15,  rows:1, cols:3, matchNeeded:3, maxPrize:75,
    malus:null, desc:"Ferma i rulli e decidi se rischiare la coppia.", tier:2, mechanic:"ruota",
    theme:{ border:"#ff2e88", bg:"#1a0012" } },
  { id:"labirinto", name:"Il Labirinto", emoji:"🌀", cost:15, rows:4, cols:4, matchNeeded:0, maxPrize:182,
    desc:"Segui le frecce e incassa quando vuoi.", mechanic:"labirinto",
    malus:null, tier:2, theme:{ border:"#00aa55", bg:"#001a0a" } },
  { id:"grattaCombina", name:"Gratta & Combina", emoji:"🔀", cost:25, rows:2, cols:3, matchNeeded:3, maxPrize:180,
    desc:"Trova la stessa figura nelle due griglie.", mechanic:"combina",
    malus:null, tier:3, theme:{ border:"#ff2e93", bg:"#1a0014" } },
  { id:"mappaTesor0", name:"La Mappa del Tesoro", emoji:"🗺️", cost:35, rows:4, cols:4, matchNeeded:0, maxPrize:185,
    desc:"Trova i 2 diamanti senza toccare le bombe.", mechanic:"tesoro",
    malus:null, tier:3, theme:{ border:"#cc8800", bg:"#1a0e00" } },
  { id:"doppioOnulla", name:"Doppio o Nulla", emoji:"🎲", cost:20, rows:1, cols:1, matchNeeded:1, maxPrize:58,
    malus:null, desc:"Gratta la pista senza toccare il rosso. Doppio o niente.", tier:2, mechanic:"doppioOnulla",
    theme:{ border:"#ff4433", bg:"#1a0705" } },
  { id:"mahjong", name:"Colpo in Banca", emoji:"🔐", cost:25, rows:3, cols:3, matchNeeded:3, maxPrize:135,
    malus:null, desc:"Gratta la prima cifra e prevedi la prossima. Più alta o più bassa?", tier:3, mechanic:"match",
    theme:{ border:"#ff3333", bg:"#1a0000" }, biome:3 },
  { id:"jackpotMix", name:"Lavoro", emoji:"🔧", cost:20, rows:3, cols:3, matchNeeded:3, maxPrize:130,
    malus:{ type:"nailDamage", amount:2, desc:"Se perdi o abbandoni, l'unghia scende di 1 o 2 stati." },
    desc:"Scegli i fusibili e centra la corrente richiesta. Serve un grattatore.",
    tier:3, mechanic:"match", requiresGrattatore:true,
    theme:{ border:"#ffaa00", bg:"#1a1100" } },
  { id:"turistaPerSempre", name:"Turista Per Sempre", emoji:"✈️", cost:40, rows:4, cols:4, matchNeeded:4, maxPrize:280,
    malus:null,
    desc:"Trova 4 simboli uguali oppure 3 uguali e il jolly.",
    tier:3, mechanic:"jolly", biome:3,
    theme:{ border:"#ff66cc", bg:"#1a0015" } },
];

// ─── CARD BALANCE — unica fonte di verità per winChance e EV ─
// REBALANCE P-12 — il grattino e' il motore economico della run:
//   • tier 1 vicino al pareggio: niente farming sicuro con i biglietti da spiccioli;
//   • tier 2 sopra il 110%: il giocatore comincia a far girare denaro;
//   • tier 3/4 tra 120% e 140%: rischio, costo delle unghie e jackpot sono ripagati;
//   • i malus in denaro sono inclusi nella calibrazione (Finto Milionario).
// I minigiochi usano gli stessi target ma hanno i premi reali in utils/map.js.
// Verifica con `node scripts/check-economy.mjs` e tests/economy.test.js.
//
// FORTUNA Beta 5 — il bonus chance è stato alzato a +6%/punto, cap +5 (era +5%/punto cap +3).
// Verifica con `node scripts/check-balance.mjs`: tutte le carte diventano EV+ con Fortuna 5,
// ma raggiungere/mantenere F5 richiede eventi rari + reliquie + cedola — è una "lucky window"
// temporanea, non lo stato normale.
export const CARD_BALANCE = {
  // Le vincite piccole si aggiungono alla fascia classica. Il Poveraccio
  // distribuisce un premio da €2 ogni cinque vincite in media.
  fortunaFlash:    { winChance: 0.42, evTarget: 0.008, prizeMin: 1, prizeMax: 2, maxChance:0.2, tier: 1 },
  setteEMezzo:     { winChance: 0.37, evTarget: 0.231, prizeMin: 1, prizeMax: 6, tier: 1 },
  portaFortuna:    { winChance: 0.42, evTarget: 0.305, prizeMin: 5, prizeMax: 10, extraBand:{chance:.12,prize:3}, tier: 2 },
  fintoMilionario: { winChance: 0.36, evTarget: 0.664, prizeMin: 18, prizeMax: 46, tier: 2 },
  puzzle:          { winChance: 0.40, evTarget: 0.41, prizeMin: 24, prizeMax: 60, extraBand:{chance:.10,prize:15}, tier: 3 },
  boccaDrago:      { winChance: 0.24, evTarget:  0.26, prizeMin: 55,  prizeMax: 155,  tier: 3 },
  // Budget della simulazione economica e soglia del Retino. La vincita
  // effettiva del Miliardario è la somma delle caselle incassate.
  miliardario:     { winChance: 0.20, evTarget:  0.24, prizeMin: 80,  prizeMax: 340,  tier: 3 },
  tredici:         { winChance: 0.16, evTarget: 0.256, prizeMin: 15,  prizeMax: 560,  tier: 4 },
  maledetto:       { winChance: 0.13, evTarget:  0.36, prizeMin: 600, prizeMax: 1500, tier: 4 },
  ruota:           { winChance: 0.25, evTarget:  0.26, prizeMin: 40,  prizeMax: 75,   tier: 2 },
  labirinto:       { winChance: 0.26, evTarget:  0.20, prizeMin: 40,  prizeMax: 100,  tier: 2 },
  grattaCombina:   { winChance: 0.28, evTarget:  0.20, prizeMin: 60,  prizeMax: 150,  tier: 3 },
  mappaTesor0:     { winChance: 0.22, evTarget:  0.20, prizeMin: 95,  prizeMax: 260,  tier: 3 },
  doppioOnulla:    { winChance: 0.52, evTarget:  0.20, prizeMin: 34,  prizeMax: 58,   tier: 2 },
  mahjong:         { winChance: 0.39, evTarget: 0.326, prizeMin: 65,  prizeMax: 135,  extraBand:{chance:0.09,prize:35}, tier: 3 },
  jackpotMix:      { winChance: 0.36, evTarget: 0.45, prizeMin: 70,  prizeMax: 130,  extraBand:{chance:0.10,prize:30}, tier: 3 },
  turistaPerSempre:{ winChance: 0.34, evTarget: 0.3375, prizeMin: 120, prizeMax: 280,  extraBand:{chance:0.10,prize:55}, tier: 3 },
};

// ─── BATTUTE DI SCONFITTA PER BIGLIETTO ──────────────────────
// Solo testo: quando un biglietto finisce senza vincita. Una per carta,
// scelta in modo stabile (non cambia mentre il giocatore la legge).
export const LOSS_LINES = {
  fortunaFlash:     ["Cinquanta centesimi ben spesi. Nel cestino.", "Il borsellino piange. Tu pure.", "Poveraccio eri, poveraccio resti."],
  setteEMezzo:      ["Il banco ride. Il banco ride sempre.", "Carte sbagliate, mano sbagliata, serata sbagliata."],
  portaFortuna:     ["Il gatto nero è passato. Due volte.", "Quadrifoglio a tre foglie.", "La fortuna aveva la porta chiusa."],
  fintoMilionario:  ["Milionario per finta, povero per davvero.", "I soldi erano stampati sul biglietto. Solo lì."],
  puzzle:           ["Manca sempre un pezzo.", "Incastro sbagliato. Riprova, geometra."],
  boccaDrago:       ["Il drago ha sbadigliato. Tutto qui.", "Solo cenere, niente oro."],
  miliardario:      ["Lo yacht salpa. Senza di te.", "Il caveau resta chiuso. A doppia mandata."],
  tredici:          ["Il banco ha chiuso.", "La ruota si è fermata altrove."],
  maledetto:        ["Te l'avevano detto.", "La maledizione ringrazia per l'offerta.", "Il diavolo incassa. Tu no."],
  ruota:            ["La ruota gira. Tu no.", "Tre rulli, zero idee."],
  mahjong:          ["È scattato il blocco.", "Combinazione sbagliata."],
  jackpotMix:       ["Solo bulloni e rimpianti.", "Turno finito. Paga zero."],
  turistaPerSempre: ["Vacanza annullata. Si torna al tabacchi.", "Il volo è in ritardo. Per sempre."],
  labirinto:        ["Strada chiusa. Anche quella dopo.", "Il minotauro ringrazia."],
  grattaCombina:    ["Combinazione sbagliata.", "Frutta sì, premio no."],
  mappaTesor0:      ["Il diamante era da un'altra parte.", "Il pappagallo sapeva. Non ha parlato."],
};
export function lossLine(card) {
  const lines = LOSS_LINES[card?.id];
  if (!lines) return "Niente… prossima volta!";
  // scelta stabile: hash dei simboli della carta → stessa carta, stessa battuta
  let h = 0;
  for (const ch of (card.cells || []).map(c => c.symbol).join("|")) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return lines[h % lines.length];
}

// ─── COME SI GIOCA — descrizione per ogni biglietto ──────────
// Mostrata sotto il biglietto mentre lo gratti e nel tooltip del negozio.
// `tagline` = una riga d'atmosfera; `how` = come si vince, in parole semplici.
// Tenere allineato alle regole reali (card.js, ScratchCardView, minigiochi).
export const TICKET_GUIDE = {
  fortunaFlash: {
    tagline: "Il grattino degli spiccioli: costa poco, sogna poco.",
    how: "Trova 2 simboli uguali. Segui la striscia da bordo a bordo. Ogni tratto preciso evita 1 punto di usura.",
  },
  setteEMezzo: {
    tagline: "Tu contro il Banco, con le carte in mano.",
    how: "Appena superi il Banco puoi fermarti. A pari punti vince lui. Gratta il premio prima o dopo le carte.",
    risk: "Oltre 7½ perdi e l'unghia scende di 1 stato.",
  },
  portaFortuna: {
    tagline: "Gatti neri, quadrifogli e un pizzico di magia.",
    how: "Trova 4 simboli uguali. Il jolly vale per tutti. Mentre gratti può spuntare il gatto. Segui gli occhi verdi.",
  },
  fintoMilionario: {
    tagline: "Banconote finte, sogni veri.",
    how: "Gratta e tieni premuta una cifra. Hai 3 verifiche UV per trovare l’unico AB vero tra 5 titoli. I BA sono falsi. Senza bonus, è più facile trovare un AB da €2 a €7.",
    risk: "Se perdi o abbandoni, paghi altri €5.",
  },
  puzzle: {
    tagline: "Forme che cercano il loro posto.",
    how: "La prima grattata scopre anche un pezzo gemello, se c’è. Trova 3 forme uguali.",
    risk: "Se perdi o abbandoni, l'unghia scende di 1 o 2 stati.",
  },
  boccaDrago: {
    tagline: "Il drago dorme sul tesoro. Non svegliarlo.",
    how: "Oro per il bottino, rubino per raddoppiarlo. Incenso −1, fuoco +1. Incassa quando vuoi.",
    risk: "A 2 fuochi perdi il bottino e l’unghia scende di uno stato. Sfiora i denti. Quello che si scalda nasconde un fuoco.",
  },
  miliardario: {
    tagline: "Il caveau è aperto. Per ora.",
    how: `Somma gli importi e incassa prima di uno dei ${STOP_COUNT} STOP. Ogni casella vale fino a €${Math.max(...COLLECT_VALUES)}.`,
    risk: "STOP: perdi tutto. Se abbandoni, paghi altri €10.",
  },
  tredici: {
    tagline: "Un numero, quattro volte la posta.",
    how: "Gratta il credito. Incassa o punta metà o tutto. Rosso o nero paga ×2, il numero esatto ×4. Poi gratta la ruota.",
    risk: "Rischi solo la puntata. Il resto del credito è salvo. Premi base prima dei bonus.",
  },
  maledetto: {
    tagline: "La cedola del diavolo: tanto rischio, premi da brivido.",
    how: "Trova 3 simboli uguali tra 16 caselle.",
    risk: "Il sacrificio è facoltativo. Ogni unghia offerta va persa, anche se non vinci.",
  },
  ruota: {
    tagline: "Una slot machine da tasca.",
    how: "Ferma i tre rulli. Tris da €45 a €75. Con una coppia incassa €20 o gratta una riserva. Solo una su tre completa il tris da €60.",
    risk: "Se sbagli perdi i €20. Tre simboli diversi non pagano.",
  },
  labirinto: {
    tagline: "Una giungla di frecce e trappole.",
    how: "Passo €8, uscita +€70. SALTA evita una casella una sola volta. Dopo un passo puoi sbirciare con un uso del grattatore.",
    risk: "Con il teschio perdi tutto e l'unghia scende di 1 stato.",
  },
  grattaCombina: {
    tagline: "Due griglie, un colpo di fortuna.",
    how: "Gratta una casella in A e una in B. Se sono uguali vinci €20. Con 3 coppie prendi €180.",
  },
  mappaTesor0: {
    tagline: "Due diamanti sepolti. E qualche bomba.",
    how: "Trova i 2 diamanti. €40 l'uno, €185 se li trovi entrambi. Il numero dice quanti passi mancano al più vicino.",
    risk: "Con una bomba perdi tutto e l'unghia scende di 1 stato.",
  },
  doppioOnulla: {
    tagline: "Tutto o niente, in una sola grattata.",
    how: "Gratta la pista argentata da VIA alla bandiera. Segui le curve per salvare l’unghia.",
    risk: "Ogni nuovo contatto col rosso danneggia l’unghia.",
  },
  mahjong: {
    tagline: "Due scatti per aprirla.",
    risk:"Se sbagli perdi il premio.",
    how: "Gratta una cifra. La prossima sarà più alta o più bassa? Scegli e gratta. Se indovini, incassa €30 o prova ad aprire la cassaforte.",
  },
  jackpotMix: {
    tagline: "Officina · Turno di notte",
    how: "Usa un grattatore. Scegli un fusibile per colonna. Somma gli ampere per centrare il bersaglio. Dopo due puoi prendere €18 se mancano da 1 a 4 A. Se superi il limite perdi.",
    risk: "Se perdi o abbandoni, l'unghia scende di 1 o 2 stati.",
  },
  turistaPerSempre: {
    tagline: "Un biglietto di sola andata per il paradiso.",
    how: "Trova 4 simboli uguali oppure 3 uguali e il jolly. Il jolly scopre anche una casella gratis, se ne resta una.",
  },
};
// Carmelo copre gli addebiti, non i danni alle unghie.
export const waivedFee = (card,intro) => !!intro && card?.malus?.type==="payExtra";
export function ticketGuide(card, {intro=false}={}) {
  if(waivedFee(card,intro))return {...TICKET_GUIDE[card.id],risk:card.mechanic==="collect"
    ?"STOP azzera il bottino. Lasciare è gratis."
    :"Offre Carmelo. Se perdi o lasci, non paghi."};
  if(intro && card?.id==="puzzle")return {...TICKET_GUIDE.puzzle,risk:"Se perdi o lasci, l’unghia subisce 1 danno."};
  if(card?.id==="fintoMilionario" && (card.bluffCard || card.isContrabbando)) return {how:"Contrabbando. Trova 3 simboli uguali. Anche una vincita può essere falsa.",risk:"Se perdi o abbandoni, paghi altri €5."};
  return TICKET_GUIDE[card?.id] || { tagline: "", how: card?.desc || "" };
}
