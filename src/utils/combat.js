import { BOSS_MIN_MONEY } from "../data/biomes.js";
import { availableCash } from "./counter.js";
import { PLAYER_COMBAT_CELLS, ENEMY_COMBAT_POOLS } from "../data/combat.js";
import { nextMarks, bossMarks } from "./duelTactics.js";
import { pick, rng, shuffle } from "./random.js";

export function generateCombatCell() {
  return playerCard(pick(Object.keys(PLAYER_COMBAT_CELLS)));
}

function playerCard(cat) {
  // Carte a doppio taglio: ognuna ha la SUA probabilità (tradeoffChance), non
  // una quota fissa divisa per categoria. Così spostare All-in tra i premi non
  // ha raddoppiato Berserk né dimezzato la Schedina (proprietario, 2026-09-19).
  const pool = PLAYER_COMBAT_CELLS[cat];
  const base = pool.filter(c => !c.tradeoff);
  const r = rng();
  let acc = 0;
  const tradeoff = pool.filter(c => c.tradeoff).find(c => (acc += c.tradeoffChance ?? 0.14) > r);
  const effect = tradeoff || pick(base);
  return { ...effect, category: cat, scratched: false };
}

// Sei mosse diverse in ogni mano, più tre pescate. La stampa modifica la forza,
// senza cambiare la probabilità di una carta a doppio taglio.
export function generateCombatHand(count = 5, played = []) {
  if(count!==9)return Array.from({ length: count }, generateCombatCell);
  const marks=nextMarks(played,pick);
  const extras=[...new Set(marks.map(m=>m.category))].map(s=>pick(marks.filter(m=>m.category===s)));
  return shuffle([...marks, ...extras])
    .map(({category,mark})=>({...playerCard(category),mark}));
}

// Si imbusta solo alla distribuzione. La rarità di stampa non dipende
// dal comando né dal risultato ancora nascosto sotto la lamina.
function sleeve(hand){
  const editions=shuffle(["carta","carta","carta","carta","consunta","consunta","lamina","lamina","holo"]);
  let worn=0;
  return hand.map((card,i)=>({...card,edition:editions[i],wear:editions[i]==="consunta"?++worn:undefined}));
}

// Ogni tavolo conserva posizioni ed effetti nascosti. I vuoti sono
// scarti di turni precedenti, separati dalle tre azioni del turno corrente.
export function swapDuelCards(hand,played,from,to){
  if(from===to || !Number.isInteger(from) || !Number.isInteger(to) ||
    !hand[from] || !hand[to] || played.includes(from) || played.includes(to))return hand;
  const next=hand.slice();
  [next[from],next[to]]=[hand[to],hand[from]];
  return next;
}

export function dealDuelHand(hand,played,boss){
  const kept=hand.map((cell,i)=>played.includes(i)?null:cell);
  if(kept.some(Boolean))return kept;
  if(!boss)return sleeve(generateCombatHand(9,played.map(i=>hand[i]).filter(Boolean)));
  return sleeve(shuffle(bossMarks()).map(({category,mark})=>({...playerCard(category),mark})));
}

// Il cambio non rivela il valore coperto né fa avanzare lo scambio.
export const CHANGE_COST=120;
export const CHANGE_TO={COMBATTIMENTO:"DIFESA",DIFESA:"DENARO",DENARO:"COMBATTIMENTO"};
export function canChangeCard(enemy,player){
  return enemy.isBoss && enemy.name==="Il Napoletano" && !player.changedInNaples &&
    availableCash(player)>=BOSS_MIN_MONEY[enemy.name]+CHANGE_COST;
}
export function changeCard(hand,played,index){
  const card=hand[index];
  if(!card || played.includes(index) || card.scratched || !CHANGE_TO[card.category])return hand;
  const {category,mark}=pick(bossMarks().filter(m=>m.category===CHANGE_TO[card.category]));
  const next=hand.slice();
  next[index]={...playerCard(category),mark,edition:card.edition,wear:card.wear};
  return next;
}

// Carte nemico — variano per tipo
export function generateEnemyCombatCell(enemyName) {
  const pool = ENEMY_COMBAT_POOLS[enemyName] || ENEMY_COMBAT_POOLS["Sfidante"];
  const categories = Object.keys(pool);
  const cat = pick(categories);
  const effect = pick(pool[cat]);
  return { ...effect, category: cat, scratched: false };
}

export function generateCombatCard(isSpecial = false, enemyName = null) {
  if (enemyName) {
    // Il Napoletano ha 4 carte invece di 3 — "'na mano napoletana"
    const isNapoletano = enemyName === "Il Napoletano";
    const cells = Array.from({length:isNapoletano?4:3},()=>generateEnemyCombatCell(enemyName));
    // Almeno due tipi di mosse nei primi tre scambi. Nessun ciclo di ripescaggio.
    if(cells[0].category===cells[1].category && cells[1].category===cells[2].category){
      const pool=ENEMY_COMBAT_POOLS[enemyName] || ENEMY_COMBAT_POOLS.Sfidante;
      const category=pick(Object.keys(pool).filter(key=>key!==cells[0].category));
      cells[1]={...pick(pool[category]),category,scratched:false};
    }
    return {category:cells[0].category,cells,isSpecial:isNapoletano || isSpecial};
  }
  const cells = [generateCombatCell(), generateCombatCell(), generateCombatCell()];
  return { category: cells[0].category, cells, isSpecial };
}
