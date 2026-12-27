import {activeToken} from "./tokens.js";
// Dopo una parata del Bullone contano solo gli STOP ancora coperti.
export const STOP_COUNT = 5;

export function collectRisk(remaining, doubleCell = false, stops=STOP_COUNT) {
  if(stops<=0)return 0;
  if (remaining <= stops) return 1;
  const safe = remaining - stops;
  const avoid = safe / remaining * (doubleCell ? (safe - 1) / (remaining - 1) : 1);
  return 1 - avoid;
}

export function boltGuard(cells,tool,tokens){
  const limit=tool?.effect==="ignoreMalus" ? (tokens && activeToken(tokens)==="magnetica"?2:1) : 0;
  const spent=cells.filter(c=>c.scratched&&c.isStop).length;
  return {limit,left:Math.max(0,limit-spent),stops:Math.max(0,STOP_COUNT-spent)};
}
