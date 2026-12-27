import {CARD_TYPES} from "../data/cards.js";
import {getStored, isPractice, setStored, STORAGE_KEYS} from "./storage.js";

const ids = new Set(CARD_TYPES.map(card=>card.id));

export function readTicketCollection(){
  const raw=getStored(STORAGE_KEYS.tickets,[]);
  return [...new Set(Array.isArray(raw)?raw.filter(id=>ids.has(id)):[])];
}

// Gli omaggi sul banco di Carmelo sono ancora offerte. Conta solo quello
// aperto, oltre ai biglietti effettivamente ottenuti durante la partita.
export function recordTickets(pocket=[],opened=null){
  if(isPractice())return;
  const seen=readTicketCollection();
  const next=new Set(seen);
  for(const card of [...pocket.filter(c=>c?.owned),opened]){
    if(card && ids.has(card.id) && !card.isContrabbando && !card.bluffCard)next.add(card.id);
  }
  if(next.size!==seen.length)setStored(STORAGE_KEYS.tickets,[...next]);
}
