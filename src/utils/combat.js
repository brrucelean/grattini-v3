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

// Sei mosse diverse in ogni mano, più tre pescate. La lamina è indipendente
// dal valore nascosto e dalla probabilità di carte a doppio taglio.
export function generateCombatHand(count = 5, played = []) {
  if(count!==9)return Array.from({ length: count }, generateCombatCell);
  const marks=nextMarks(played,pick);
  return shuffle([...marks, ...shuffle(marks).slice(0,3)])
    .map(({category,mark})=>({...playerCard(category),mark}));
}

// Il tavolo del boss conserva posizioni ed effetti nascosti. I vuoti sono
// scarti di turni precedenti, separati dalle tre azioni del turno corrente.
export function dealDuelHand(hand,played,boss){
  if(!boss)return generateCombatHand(9,played.map(i=>hand[i]).filter(Boolean));
  const kept=hand.map((cell,i)=>played.includes(i)?null:cell);
  if(kept.some(Boolean))return kept;
  return shuffle(bossMarks()).map(({category,mark})=>({...playerCard(category),mark}));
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
