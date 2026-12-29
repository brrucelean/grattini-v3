import {arcadeTicket,printArcade} from "./arcadeGames.js";
import {printBanco13} from "./banco13.js";
import { COLLECT_VALUES, STOP_COUNT, CARD_TYPES, CARD_BALANCE, CARD_SYMBOLS, CARD_SUITS, CARD_RANKS, CARD_VAL_MAP, SETTE_BANCO, SETTE_AMOUNTS, SETTE_PRIZES, SYMBOLS } from "../data/cards.js";
import { rng, roll, pick, shuffle, weightedPick } from "./random.js";

export function _makePlayingCard(rank) {
  const suit = pick(CARD_SUITS);
  return { rank, suit, symbol: rank+suit, value: CARD_VAL_MAP[rank]||0.5,
           isRed: suit==="♥"||suit==="♦", scratched:false };
}

// Simulazione EV — usabile in console dev: window.simEV("maledetto", 10000)
// Esposto solo in dev mode (Vite tree-shakes questo blocco in build production)
if (import.meta.env?.DEV && typeof window !== "undefined") {
  window.simEV = (cardTypeId, runs = 10000) => {
    let total = 0;
    const ct = CARD_TYPES.find(t => t.id === cardTypeId);
    if (!ct) return "card not found";
    if (ct.mechanic === "setteemezzo") return "Dipende da chi gratta: vedi setteEMezzoOdds() in economy.js";
    for (let i = 0; i < runs; i++) {
      const c = generateCard(cardTypeId, 0);
      total += (c.isWinner ? c.prize : 0) - ct.cost;
    }
    const ev = total / runs;
    // eslint-disable-next-line no-console
    console.log(`simEV(${cardTypeId}, ${runs}): EV = ${ev.toFixed(2)} | EV% = ${((ev/ct.cost)*100).toFixed(1)}%`);
    return ev;
  };
}

// ─── SETTE E MEZZO ───────────────────────────────────────────
// Le quattro carte sono pescate a caso, come da un mazzo: superato il Banco,
// un'altra carta può davvero far sballare. In cambio il 7½ esatto paga di più
// (SETTE_PRIZES), così fermarsi o rischiare è una scelta. Prima l'esito era
// deciso alla stampa e continuare da avanti era sempre sicuro (MECH-002).

export {setteEMezzoPrize} from "../data/cards.js";

// Banco: 2 carte già scoperte, totale da 4 a 7. Mai 7½: nessuno lo batterebbe.
function _makeBanco(hard = false) {
  for (let att = 0; att < 60; att++) {
    const cards = [pick(CARD_RANKS), pick(CARD_RANKS)].map(_makePlayingCard);
    const total = cards[0].value + cards[1].value;
    if (total >= (hard ? SETTE_BANCO.max : SETTE_BANCO.min) && total <= SETTE_BANCO.max) return { cards, total };
  }
  return hard ? { cards: ["3", "4"].map(_makePlayingCard), total: 7 }
    : { cards: ["2", "3"].map(_makePlayingCard), total: 5 };
}

const _drawHand = () => Array.from({ length: 4 }, () => _makePlayingCard(pick(CARD_RANKS)));

// Mano che non sballa in nessun ordine e, grattata tutta, supera `over`.
// Serve alla Fortuna e alle vincite garantite (over 7 = 7½ esatto).
function _makeSafeHand(over) {
  for (let att = 0; att < 400; att++) {
    const cells = _drawHand();
    const total = cells.reduce((s, c) => s + c.value, 0);
    if (total > over && total <= 7.5) return cells;
  }
  return shuffle(["J", "A", "2", "4"]).map(_makePlayingCard); // 7½ esatto
}

// ─── BIGLIETTI INIZIALI (Nonno Carmelo) ──────────────────────
// I 3 grattini d'apertura sono pescati a caso tra tutti quelli giocabili
// nell'overlay di grattata, non più fissi (fortunaFlash/setteEMezzo/portaFortuna).
//
// Due esclusioni, entrambe perché l'intro imposta `scratchingCard` direttamente
// senza passare da handleSelectCard:
//  • labirinto/combina/tesoro hanno schermate dedicate e ScratchCardView non le
//    implementa: finirebbero nel ramo "match" generico con matchNeeded 0,
//    cioè vincita immediata alla prima cella scoperta;
//  • requiresGrattatore (jackpotMix) va grattata solo con un attrezzo, e a inizio
//    partita non ne hai: il controllo che lo impone vive in handleSelectCard.
const INTRO_EXCLUDED_MECHANICS = new Set(["labirinto", "combina", "tesoro"]);

export function introCardPool() {
  return CARD_TYPES.filter(t =>
    !INTRO_EXCLUDED_MECHANICS.has(t.mechanic) && !t.requiresGrattatore
  );
}

// Pesi per tier del pescaggio iniziale.
// A pool uniforme il premio intascabile medio era €70, e con €70 il primo
// tabaccaio ti apre già 16 carte su 17 e tutti i grattatori: non resta niente
// da desiderare. A questi pesi la media scende a €29 (12 carte su 17: devi
// scegliere) e le partenze sopra €200 passano dal 10,6% al 2,9%.
//   • tier 4 escluso — Banco 13 e Maledetto sono le carte-obiettivo, e sono loro
//     a produrre la coda da €1400: regalarne una al minuto zero brucia sia la
//     scoperta sia l'economia;
//   • tier 3 raro — è il "oh, è uscita la Bocca del Drago" che rende
//     interessante il pescaggio casuale, ma come eccezione, non come normalità.
export const INTRO_TIER_WEIGHTS = { 1: 4, 2: 3, 3: 1, 4: 0 };

const introTierWeight = (t) =>
  INTRO_TIER_WEIGHTS[CARD_BALANCE[t.id]?.tier ?? t.tier] ?? 0;

// N biglietti distinti, pescati dal pool con i pesi per tier.
export function generateIntroCards(count = 3, fortune = 0, balance = CARD_BALANCE) {
  const remaining = introCardPool().filter(t => introTierWeight(t) > 0);
  const picked = [];
  while (picked.length < count && remaining.length > 0) {
    const total = remaining.reduce((s, t) => s + introTierWeight(t), 0);
    let r = rng() * total;
    let idx = remaining.length - 1;
    for (let i = 0; i < remaining.length; i++) {
      r -= introTierWeight(remaining[i]);
      if (r <= 0) { idx = i; break; }
    }
    picked.push(remaining.splice(idx, 1)[0]); // estratto: niente doppioni
  }
  return picked.map(t => ({ ...generateCard(t.id, fortune,0,false,balance), owned: false }));
}

// ─── VINCITE DA JOLLY (match / jolly / trap) ─────────────────
// Consolazione del jolly: 45% del premio massimo calibrato (CARD_BALANCE),
// mai sotto il costo del biglietto. È il premio di una carta perdente su cui
// un jolly completa comunque la combinazione.
export function jollyConsolationPrize(type) {
  const cb = CARD_BALANCE[type.id];
  const pMin = cb?.prizeMin ?? type.cost;
  const pMax = cb?.prizeMax ?? type.maxPrize;
  return Math.max(type.cost, Math.round(pMin + rng() * (pMax * 0.45 - pMin)));
}

// Reliquia Malocchio: le trappole 🔥 diventano jolly ✨ (alla creazione della schedina)
export function applyTrapToJolly(cells) {
  return cells.map(c => c.isTrap ? {...c, isTrap: false, isJolly: true, symbol: "✨"} : {...c});
}

// Simbolo che fa vincere tra le celle grattate (i jolly contano per tutti), o null
export function matchWinSymbol(cells, matchNeeded) {
  const counts = {};
  cells.filter(c => c.scratched && !c.isTrap && !c.isItem && !c.isJolly && !c.isStop).forEach(c => {
    counts[c.symbol] = (counts[c.symbol] || 0) + 1;
  });
  const jollyCount = cells.filter(c => c.scratched && c.isJolly).length;
  for (const [sym, count] of Object.entries(counts)) {
    if (count + jollyCount >= matchNeeded) return sym;
  }
  return null;
}

// Premio normale di un biglietto vincente: tra prizeMin e prizeMax di
// CARD_BALANCE, mai sotto il costo. Stesso tiro di generateCard.
export function normalWinPrize(type,cb=CARD_BALANCE[type.id]) {
  const pMin = cb?.prizeMin ?? type.cost;
  const pMax = cb?.prizeMax ?? type.maxPrize;
  if(cb?.maxChance!=null)return roll(cb.maxChance)?pMax:pMin;
  return Math.max(type.cost, Math.round(pMin + rng() * (pMax - pMin)));
}

// Premio nominale di una combinazione trovata sulla schedina. Con il Malocchio
// le trappole della Bocca del Drago diventano jolly DOPO la generazione: su un
// biglietto nato perdente (prize 0) il poker col jolly pagava €0. Ogni vincita
// riconosciuta paga il premio NORMALE del biglietto, senza riduzioni
// (proprietario, 2026-09-19): la reliquia deve valere davvero.
export function matchWinPrize(card) {
  if (card.prize > 0) return card.prize;
  const prize = normalWinPrize(card);
  return card.limitedEdition ? Math.round(prize * 1.5) : prize;
}

// Anche un tris ottenuto col Timbro o con la Sacra conserva il sovrapprezzo.
export function limitedMaledetto(card) {
  if (card.limitedEdition || card.id !== "maledetto") return card;
  return {...card, name:"Il Maledetto · Edizione limitata", limitedEdition:true,
    maxPrize:Math.round(card.maxPrize * 1.5), prize:Math.round(card.prize * 1.5)};
}

export function generateCard(typeId, fortune=0, relicBonus=0, forceWin=false,balance=CARD_BALANCE) {
  const type = CARD_TYPES.find(t => t.id === typeId) || CARD_TYPES[0];
  const totalCells = type.rows * type.cols;
  const cardSymbols = CARD_SYMBOLS[type.id] || SYMBOLS;
  const cb = balance[type.id];
  const baseWinChance = cb?.winChance ?? 0.18;
  // forceWin = vincita garantita (usata da impianti come Unghia Sacra/Neonato/Marcia/Baddie)
  // Una penalità relativa lascia una possibilità anche ai biglietti rari.
  const penalty = Math.min(Math.max(-fortune, 0), 5) * 0.12;
  const luck = Math.min(Math.max(fortune, 0), 5) * 0.06 + relicBonus;
  const draw = forceWin ? null : rng();
  const isWinner = forceWin || draw < baseWinChance * (1 - penalty) + luck;
  // Stesso tiro, stesse reliquie. Escludi i giochi dove una stampa
  // "perdente" può comunque pagare (es. la coppia della Ruota).
  const directWin = (type.mechanic === "match" && type.id !== "fintoMilionario")
    || type.mechanic === "jolly" || type.mechanic === "doppioOnulla";
  const fortuneHelped = directWin && !forceWin && fortune > 0 && isWinner
    && draw >= baseWinChance + relicBonus;
  // Una sola estrazione. Bonus e vincite garantite usano la fascia ordinaria.
  const band=cb?.extraBand;
  const small=band&&!forceWin&&draw>=(baseWinChance-band.chance)*(1-penalty)&&draw<baseWinChance*(1-penalty);
  const rollPrize=()=>small?band.prize:normalWinPrize(type,cb);
  let cells = [];
  let prize = 0;
  let extra = {};

  // ── setteemezzo mechanic ─────────────────────────────────────
  if (type.mechanic === "setteemezzo") {
    const banco = _makeBanco(!forceWin && penalty > 0 && roll(penalty));
    // Fortuna e reliquie: +6 punti di vincita per livello, come sugli altri
    // biglietti. Una mano fortunata non sballa, ma il giocatore non lo sa.
    const hand = forceWin ? _makeSafeHand(7)
      : luck > 0 && roll(luck / (1 - baseWinChance)) ? _makeSafeHand(banco.total)
      : _drawHand();
    // isWinner = vincita garantita e annunciata; altrimenti decide chi gratta.
    return { ...type, isWinner: forceWin, sureWin: forceWin, prize: forceWin ? SETTE_PRIZES.exact : 0,
      baseAward: balance.setteEMezzo.legacy ? 1 : weightedPick(SETTE_AMOUNTS),
      cells: hand, symbols: hand.map(c => c.symbol), scratchCount: 0, bancoCards: banco.cards, bancoTotal: banco.total };
  }

  if (type.mechanic==="banco13") {
    const table13=printBanco13(isWinner);
    const cells=[{scratched:false},{scratched:false}];
    return {...type,table13,cells,symbols:[table13.credit,...table13.numbers,table13.draw],isWinner,prize:table13.credit,scratchCount:0};
  }

  // ── collect mechanic (Miliardario) ──────────────────────────
  if (type.mechanic === "collect") {
    // P-12: il rischio resta identico, ma i valori salgono. Il grattino deve
    // produrre denaro piu' in fretta del combattimento quando si osa incassare.
    const stopCount = STOP_COUNT;
    const values = Array.from({length: totalCells - stopCount}, () => pick(COLLECT_VALUES));
    const valueCells = values.map(v => ({ symbol: `€${v}`, scratched: false, value: v, isStop: false }));
    const stopCells = Array.from({length: stopCount}, () => ({ symbol: "🛑", scratched: false, value: 0, isStop: true }));
    cells = shuffle([...valueCells, ...stopCells]);
    prize = values.reduce((a,b) => a+b, 0); // theoretical max (all non-stop)

  // ── ruota mechanic (La Ruota — slot machine) ───────────────
  } else if (type.mechanic === "ruota") {
    const ruotaSyms = CARD_SYMBOLS.ruota;
    if (isWinner) {
      // Jackpot: 3 same symbols
      const winSym = pick(ruotaSyms);
      cells = [
        { symbol: winSym, scratched: false, reelIdx: 0 },
        { symbol: winSym, scratched: false, reelIdx: 1 },
        { symbol: winSym, scratched: false, reelIdx: 2 },
      ];
      prize = Math.max(type.cost * 3, rollPrize());
    } else if (roll(0.30)) {
      // Near-win: 2 matching, small prize (rebalance Beta 4.1: 0.35→0.30, mult 1.5x→1.3x)
      const winSym = pick(ruotaSyms);
      let loseSym; do { loseSym = pick(ruotaSyms); } while (loseSym === winSym);
      const reels = shuffle([winSym, winSym, loseSym]);
      cells = reels.map((s, i) => ({ symbol: s, scratched: false, reelIdx: i }));
      prize = Math.round(type.cost * 1.3);
    } else {
      // Full loss: all different
      const syms = shuffle([...ruotaSyms]).slice(0, 3);
      cells = syms.map((s, i) => ({ symbol: s, scratched: false, reelIdx: i }));
      prize = 0;
    }

  // ── doppioOnulla mechanic ─────────────────────────────────
  } else if (type.mechanic === "doppioOnulla") {
    cells = [{ symbol: isWinner ? "✅" : "❌", scratched: false, isDoppioWin: isWinner }];
    // Payout calibrato via CARD_BALANCE — niente maxPrize hard-coded a €200.
    // Il premio in palio (tetto del raddoppio) esiste anche sulle perdenti:
    // mostrarlo prima di grattare non deve tradire l'esito.
    const doppioStake = rollPrize();
    prize = isWinner ? doppioStake : 0;
    extra = { doppioStake };

  // ── match / jolly / trap mechanics ──────────────────────────
  } else {
    const safeSymbols = cardSymbols.filter(s => s !== "🔥");
    const symbols = [];
    if (isWinner) {
      const winSymbol = pick(safeSymbols);
      const winPositions = shuffle([...Array(totalCells).keys()]).slice(0, type.matchNeeded);
      for (let i = 0; i < totalCells; i++) {
        if (winPositions.includes(i)) { symbols.push(winSymbol); }
        else { let s; do { s = pick(safeSymbols); } while (s === winSymbol); symbols.push(s); }
      }
    } else {
      // Perdente: nessun simbolo deve arrivare a matchNeeded. Distribuendo a
      // rotazione k simboli, ognuno compare al massimo ⌈celle/k⌉ volte, quindi
      // basta che k·(matchNeeded−1) copra tutte le celle. Il Maledetto (16 celle,
      // tris) aveva solo 5 simboli validi: ogni carta perdente mostrava comunque
      // un tris e ScratchCardView la pagava col premio di ripiego (€100-400 su
      // una carta da €100). Se i simboli a tema non bastano si aggiungono quelli
      // generici. Il mescolamento finale nasconde la rotazione, che altrimenti
      // tradirebbe la carta perdente dalla disposizione.
      const perSymbol = Math.max(1, type.matchNeeded - 1);
      const pool = safeSymbols.length * perSymbol >= totalCells
        ? safeSymbols
        : [...safeSymbols, ...SYMBOLS.filter(s => !safeSymbols.includes(s))];
      const available = shuffle(pool).slice(0, Math.min(totalCells, pool.length));
      for (let i = 0; i < totalCells; i++) symbols.push(available[i % available.length]);
    }
    cells = shuffle(symbols).map(s => ({ symbol: s, scratched: false }));

    // Trappole fuoco (boccaDrago)
    if (type.mechanic === "trap") {
      const counts = {};
      cells.forEach(c => { counts[c.symbol] = (counts[c.symbol]||0)+1; });
      const winSym = Object.entries(counts).find(([,c]) => c >= type.matchNeeded)?.[0];
      const protected_ = winSym ? cells.map((c,i) => c.symbol === winSym ? i : -1).filter(i => i>=0) : [];
      const available = cells.map((_,i) => i).filter(i => !protected_.includes(i));
      shuffle(available).slice(0, 2).forEach(i => {
        cells[i] = { symbol: "🔥", scratched: false, isTrap: true };
      });
    }

    // Jolly cell (portaFortuna)
    if (type.mechanic === "jolly") {
      const counts = {};
      cells.forEach(c => { counts[c.symbol] = (counts[c.symbol]||0)+1; });
      const winSym = isWinner ? Object.entries(counts).find(([,c]) => c >= type.matchNeeded)?.[0] : null;
      const protected_ = winSym ? cells.map((c,i) => c.symbol === winSym ? i : -1).filter(i => i>=0) : [];
      const available = cells.map((_,i) => i).filter(i => !protected_.includes(i));
      if (available.length > 0) cells[pick(available)] = { symbol: "✨", scratched: false, isJolly: true };
      // Carta perdente: se il JOLLY completa un tris, assegna un premio ridotto
      if (!isWinner) {
        const afterCounts = {};
        cells.forEach(c => { if (!c.isJolly) afterCounts[c.symbol] = (afterCounts[c.symbol]||0)+1; });
        if (Object.values(afterCounts).some(c => c >= type.matchNeeded - 1)) {
          prize = jollyConsolationPrize(type);
        }
      }
    }

    if (isWinner) {
      prize = rollPrize();
    }
  }

  // ── Item cells nascosti (tier 2+, non su collect) ──────
  if (type.tier >= 2 && roll(0.25) && type.mechanic !== "collect") {
    const itemsByTier = {
      2: [["bottone","🔘"],["bullone","🔩"],["cerotto","🩹"]],
      3: [["cremaRinforzante","🧴"],["unghiaFinta","💅"]],
      4: [["plettro","🎸"],["moneta_argento","🥈"],["sieroRicrescita","💉"]],
    };
    const pool = itemsByTier[Math.min(type.tier, 4)] || itemsByTier[2];
    const [itemId, itemEmoji] = pick(pool);
    const counts = {};
    cells.forEach(c => { if (c.symbol && !c.isTrap && !c.isJolly) counts[c.symbol] = (counts[c.symbol]||0)+1; });
    const winSym = Object.entries(counts).find(([,c]) => c >= (type.matchNeeded||2))?.[0];
    const available = cells.map((c,i) => i).filter(i =>
      !cells[i].isTrap && !cells[i].isJolly && !cells[i].isStop && cells[i].symbol !== winSym
    );
    if (available.length > 1) {
      const i=pick(available);
      if(arcadeTicket(type) && !balance.setteEMezzo?.legacy)extra.find={i:type.id==="mahjong"?pick([0,1,2]):i,itemId};
      else cells[i] = { symbol: itemEmoji, scratched: false, isItem: true, itemId };
    }
  }

  const card={ ...type, ...extra, isWinner, fortuneHelped, prize, cells, symbols: cells.map(c => c.symbol), scratchCount: 0 };
  if(arcadeTicket(card) && !balance.setteEMezzo?.legacy){
    card.sureWin=forceWin;
    card.arcade=printArcade(card);
  }
  return card;
}
