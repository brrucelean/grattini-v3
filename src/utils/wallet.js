import {coinPile} from "./loose.js";
// Solo visualizzazione. La partita mantiene il saldo esatto.
export function wallet(money){
  const cents=Math.max(0,Math.round(money*100));
  return {hundreds:Math.floor(cents/10000),coins:coinPile((cents%10000)/100)};
}
export function bundles(hundreds){
  // Fino a sei pezzi di carta indipendenti. Ciascuna mazzetta conserva il suo valore.
  const pieces=Math.min(hundreds,6);
  return Array.from({length:pieces},(_,i)=>Math.floor(hundreds/pieces)+(i<hundreds%pieces?1:0));
}
