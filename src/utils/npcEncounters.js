import { makeGrattatore } from "../data/items.js";
import { addFortune } from "./fortune.js";

// Ogni tappa presenta un banco diverso, senza ritirare la merce ai render.
// Il cassetto dei ritrovamenti ha prezzi propri. I pezzi da ricetta
// non hanno un prezzo di listino e il tabaccaio non li tratta.
const goods={
  ditale:{price:9,hint:"Protegge 2 biglietti. Se vinci, +20% (minimo €1)."},
  guantoBoss:{price:55,hint:"Pari i danni di un boss. Se manchi la parata, lui guadagna 8 scudo."},
  timbroVincente:{price:45,hint:"Garantisce una combinazione sui biglietti a simboli in tasca."},
  clipVirale:{price:24,hint:"Attivala dallo zaino per raddoppiare la prossima vincita."},
  benda:{price:12,hint:"Cura un dito di uno stato e assorbe 4 danni."},
};
const stalls = [
  ["Il timbro è del direttore. L’ha perso il giorno che mi ha licenziato.", "ditale", "timbroVincente", "benda"],
  ["Ho trovato un guanto nel taxi. L’altro lo porta ancora il proprietario.", "guantoBoss", "clipVirale", "benda"],
  ["Mi pagavano per strappare i biglietti. Qualcuno me lo sono tenuto.", "ditale", "clipVirale", "timbroVincente"],
  ["Il banco dei pegni ha chiuso. Io apro adesso.", "guantoBoss", "timbroVincente", "benda"],
];
export function stallFor(player) {
  const [line,...ids]=stalls[Math.max(0,(player.npcVisits?.mendicante||1)-1)%stalls.length];
  return {line,offers:ids.map(id=>({id,...goods[id]}))};
}

export const priestOffers = {
  dona5:  {cost:5, fortune:1, turns:3, name:"Una piccola grazia"},
  dona15: {cost:15, fortune:2, turns:5, name:"Una bella grazia"},
  dona30: {cost:30, fortune:3, turns:8, name:"Grazia divina"},
};
export function blessingTargets(player, action) {
  const living = player.nails.map((_, i) => i).filter(i => player.nails[i].state !== "morta" && !player.nails[i].implant);
  if (action === "dona5") return living.includes(player.activeNail) ? [player.activeNail] : living.slice(0,1);
  if (action === "dona15") return living.sort((a,b) => (player.nails[a].smalto || 0) - (player.nails[b].smalto || 0)).slice(0,2);
  return living;
}
export function bless(player, action) {
  const offer = priestOffers[action];
  if (!offer || player.money < offer.cost) return player;
  const targets = blessingTargets(player,action);
  if (!targets.length) return player;
  return {
    ...addFortune(player, offer.fortune, offer.turns, "Sacerdote"), money:player.money - offer.cost,
    nails:player.nails.map((n,i) => targets.includes(i) ? {...n, smalto:(n.smalto || 0)+3} : n),
  };
}

// Lo strappo distrugge anche quanto era applicato all'unghia. La ricrescita
// non deve riattivare smalto, crema o impianti pagati prima dello strappo.
export function stripNails(player, count) {
  const nails = player.nails.map(n => {
    if (count < 1 || n.state === "morta") return n;
    count--;
    return {...n, state:"morta", scratchCount:0, implant:null, implantUses:0, duelArmor:undefined, kawaiiToe:false, smalto:0, cremaHP:0};
  });
  const first = nails.findIndex(n => n.state !== "morta");
  const change = nails[player.activeNail]?.state === "morta" && first >= 0;
  return {...player, nails, activeNail:change ? first : player.activeNail};
}

const prices = {1:3,2:10,3:25,4:65};
const albumId = c => c.typeId || c.name;
export function collectorQuote(player, cards = player.grattedCards || []) {
  const album = new Set(player.collectorAlbum || []);
  // Per ogni serie ancora mancante il bambino sceglie la copia migliore.
  const sorted = cards.map((card,index)=>({card,index})).sort((a,b) => Number(!!b.card.isWinner) - Number(!!a.card.isWinner));
  const rows = sorted.map(({card,index}) => {
    const id = albumId(card);
    const duplicate = album.has(id);
    album.add(id);
    const base = (prices[card.tier] || 3) * (card.isWinner ? 2 : 1);
    return {card, index, duplicate, price:duplicate ? Math.max(1, Math.floor(base/5)) : base};
  });
  return {rows, album:[...album], total:rows.reduce((sum,row) => sum + row.price,0)};
}
export function collectorOffer(player, indices) {
  const used = player.grattedCards || [];
  const selected = new Set(indices.filter(i=>Number.isInteger(i) && i>=0 && i<used.length));
  const keys = [...selected];
  const quote = collectorQuote(player, keys.map(i=>used[i]));
  return {...quote, rows:quote.rows.map(row=>({...row, index:keys[row.index]}))};
}
export function sellToCollector(player, selection, triple) {
  const used = player.grattedCards || [];
  const quote = collectorOffer(player, Array.isArray(selection) ? selection : selection ? [0] : used.map((_,i)=>i));
  if (!quote.rows.length) return null;
  const sold = new Set(quote.rows.map(row=>row.index));
  let rare = 0;
  const paid = quote.rows.reduce((sum,row) => {
    if (!row.duplicate && triple()) { rare++; return sum + 3*row.price; }
    return sum + row.price;
  },0);
  return {paid, rare, collectorAlbum:quote.album, grattedCards:used.filter((_,i)=>!sold.has(i))};
}

export function winLiveBand(p) {
  if (p.liveBandWon) return p;
  return {...p, liveBandWon:true, grattatori:[...p.grattatori, makeGrattatore("fasciaPolso")]};
}
