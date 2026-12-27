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

// Il primo incontro è garantito. Poi una moneta, con recupero dopo un'assenza.
// Conta solo i biglietti giocati in questa scheda, anche nel banco di prova.
export const CAT_CHANCE = .5;
export function createCatVisits() {
  let guaranteed = true;
  return {
    plan(draw=Math.random(), timing=Math.random()) {
      const visits = guaranteed || draw < CAT_CHANCE;
      return {phase:visits ? "waiting" : "absent", after:visits ? 1+Math.floor(timing*3) : null, turns:0, hits:0};
    },
    advance(cat, cells, index) {
      if (cat.phase==="absent") { guaranteed=true; return cat; }
      if (cat.phase!=="waiting") return chaseCat(cat,cells,index);
      // Non consumare il recupero se il giocatore lascia il biglietto prima del salto.
      guaranteed=true;
      if (cells.filter(c=>c.scratched).length < cat.after) return cat;
      const arrival = startCat(cells);
      if (arrival.phase==="hunt") guaranteed=false;
      return {...arrival, previous:index};
    },
  };
}

export const catVisits = createCatVisits();

// Anche la scopertura rapida si ferma al primo incontro. Un secondo clic
// conclude il biglietto. L'ordine della griglia non dipende dai simboli.
export function quickScratchIndices(cells,cat) {
  const hidden=cells.flatMap((c,i)=>c.scratched ? [] : [i]);
  if (cat?.phase!=="waiting") return hidden;
  return hidden.slice(0, Math.max(1,cat.after-(cells.length-hidden.length)));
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
