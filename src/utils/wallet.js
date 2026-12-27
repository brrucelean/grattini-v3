import {coinPile} from "./loose.js";

// Il valore di ogni pezzo è reale. Per saldi alti si cambia un centone
// in pile di spicci, così anche una cifra tonda riempie il portamonete.
export function wallet(money){
  const cents = Math.max(0, Math.round(money * 100));
  const hundreds = Math.floor(cents / 10000) - (cents >= 100000 ? 1 : 0);
  return {hundreds, coins:coinPile((cents - hundreds * 10000) / 100)};
}

export function bundles(hundreds){
  // La simulazione non cresce col capitale oltre 28 mazzette e 25 pile.
  const pieces = Math.min(hundreds, 28, 10 + Math.floor(5 * Math.log10(1 + hundreds)));
  return Array.from({length:pieces}, (_,i) =>
    Math.floor(hundreds / pieces) + (i < hundreds % pieces ? 1 : 0));
}
