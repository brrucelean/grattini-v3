import { pick, shuffle } from "./random.js";

const plain = cells => cells.flatMap((c,i) =>
  c.scratched || c.isItem || c.isJolly || c.isTrap ? [] : [i]);

// Il gatto si muove fra i simboli comuni, senza spostare l'inchiostro.
// Il jolly e gli oggetti rimangono esattamente dove sono stati stampati.
function hide(cells, hits, turns, previous = -1, caught = null) {
  const available = plain(cells);
  const target = pick(available.filter(i=>i!==previous)) ?? available[0];
  const decoy = turns ? pick(available.filter(i=>i!==target)) : -1;
  return {phase:target==null ? "gone" : "hunt", target, decoy, hits, turns, previous, caught};
}

export const CAT_CHANCE = .4;
export function catVisit(cells,draw=Math.random()) {
  return draw<CAT_CHANCE ? startCat(cells) : {phase:"absent",turns:0,hits:0};
}

export function startCat(cells) {
  return hide(cells,0,0);
}

export function chaseCat(cat, cells, index) {
  if (cat.phase !== "hunt") return cat;
  const caught = index === cat.target;
  const hits = cat.hits + Number(caught);
  const turns = cat.turns + 1;
  const phase = hits === 2 ? "choose" : turns-hits === 2 ? "gone" : "hunt";
  return phase === "hunt" ? hide(cells,hits,turns,cat.target,caught)
    : {phase,hits,turns,caught,previous:cat.target};
}

export function catGifts(cells) {
  const joker = cells.findIndex(c=>c.isJolly && !c.scratched);
  return {joker, pair:plain(cells)};
}

export function openGift(cells, cat, choice) {
  if (cat.phase !== "choose") return null;
  const {joker,pair} = catGifts(cells);
  const opened = choice==="joker" && joker>=0 ? [joker]
    : choice==="pair" && pair.length ? shuffle(pair).slice(0,2) : [];
  if (!opened.length) return null;
  return {
    cat:{...cat,phase:"helped",choice,opened},
    cells:cells.map((c,i)=>opened.includes(i) ? {...c,scratched:true} : c)
  };
}
