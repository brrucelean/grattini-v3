import {roundMoney} from "./money.js";
// ─── USO DEL GRATTATORE EQUIPAGGIATO ─────────────────────────
// Prima questa logica esisteva in tre copie (grattini, combattimento, effetti
// da combattimento), con il log "consumato!" lanciato dentro l'updater.

// Il posto distingue due copie dello stesso attrezzo. Dopo una ricarica
// anche la copia in mano deve leggere usi e serie dalla stessa scorta.
export function refreshTools(p,grattatori) {
  const held=p.equippedGrattatore;
  const item=held && grattatori[held.inventoryIdx];
  const equippedGrattatore=item && item.id===held.id ? {...item,inventoryIdx:held.inventoryIdx} : null;
  return {...p,grattatori,equippedGrattatore};
}

export const canRecharge=g=>g.effect!=="portaChiavi";
export function rechargeTools(p) {
  return refreshTools(p,p.grattatori.map(g=>canRecharge(g)?{...g,usesLeft:g.usesLeft+2}:g));
}

// Un uso in meno al grattatore equipaggiato: esaurito, esce dall'inventario e
// si sgancia. Funzione pura, da passare a updatePlayer.
export function spendGrattatoreUse(p) {
  const eq = p.equippedGrattatore;
  const g = eq && p.grattatori?.[eq.inventoryIdx];
  if (!g) return p;
  const grattatori = [...p.grattatori];
  const usesLeft = g.usesLeft - 1;
  if (usesLeft <= 0) {
    grattatori.splice(eq.inventoryIdx, 1);
    return {...p, grattatori, equippedGrattatore: null};
  }
  grattatori[eq.inventoryIdx] = {...g, usesLeft};
  return {...p, grattatori, equippedGrattatore: {...eq, usesLeft}};
}

// Il grattatore equipaggiato, se questo è il suo ultimo uso (per il log)
export function grattatoreAtLastUse(p) {
  const eq = p?.equippedGrattatore;
  const g = eq && p.grattatori?.[eq.inventoryIdx];
  return g && g.usesLeft <= 1 ? g : null;
}

// Grattatori con effetto solo in combattimento: non si consumano per carta
// grattata ma quando l'effetto scatta (o a fine fight: la Fascia da Polso sempre,
// il Guanto da BOSS solo dopo il boss). Sui grattini non grattano.
export const COMBAT_ONLY_EFFECTS = new Set(["atkBoost", "widePerfect", "guaranteedParry", "bossShield"]);

// Il fatto che un oggetto sia in mano sulla mappa non lo rende adatto al duello.
export function combatToolAllowed(tool, isBoss=false) {
  return !!tool && COMBAT_ONLY_EFFECTS.has(tool.effect) && tool.usesLeft!==0 &&
    (tool.effect!=="bossShield" || !!isBoss);
}

// Si protegge dal graffio soltanto quando interviene l'attrezzo. Il Coltello
// non dà usura gratuita scegliendo Premio, né il Guanto su una finta parata.
export function duelToolUse(tool,{isBoss=false,attack=false,perfectParry=false}={}) {
  if(!combatToolAllowed(tool,isBoss))return null;
  switch(tool.effect){
    case "widePerfect":
    case "bossShield": return "duel";
    case "atkBoost": return attack?"card":null;
    case "guaranteedParry": return perfectParry?"card":null;
    default: return null;
  }
}

// ─── SOLO COMBATTIMENTO: NIENTE GRATTINI ─────────────────────
// Prima un grattatore da combattimento in mano grattava i grattini come un
// Bullone qualsiasi: proteggeva l'unghia e si consumava a fine carta, prima
// ancora di arrivare alla fight. Ora sul grattino non parte la grattata.
// Ritorna il messaggio da mostrare, o null se si può grattare.
export function combatOnlyScratchBlock(g) {
  return g && COMBAT_ONLY_EFFECTS.has(g.effect) ? `Non puoi grattare con ${grattatoreConArticolo(g)}` : null;
}

// Grattatori che si spendono a fine fight: la Fascia da Polso vale per una
// fight intera (vinta o persa), il Guanto da BOSS solo per la boss-fight.
export function grattatoreSpentAtFightEnd(p, { isBoss = false } = {}) {
  return duelToolUse(p?.equippedGrattatore,{isBoss})==="duel";
}

// ─── AVVISO DI FINE GRATTATORE ───────────────────────────────
// Anche se un percorso esterno scambia la mano prima dell'incasso, paga
// la fascia/il guanto impegnato, mai l'oggetto selezionato al suo posto.
export function spendCommittedDuelGear(p,gear,isBoss){
  if(duelToolUse(gear,{isBoss})!=="duel")return p;
  const item=p.grattatori?.[gear.inventoryIdx];
  if(!item||item.id!==gear.id)return p;
  const next=spendGrattatoreUse({...p,equippedGrattatore:gear});
  const current=p.equippedGrattatore;
  if(current?.inventoryIdx===gear.inventoryIdx)return next;
  const shifted=item.usesLeft<=1&&current?.inventoryIdx>gear.inventoryIdx;
  return {...next,equippedGrattatore:shifted?{...current,inventoryIdx:current.inventoryIdx-1}:current};
}

// Nomi femminili, per l'articolo e il participio ("la Fascia ... consumata").
const FEMMINILI = new Set(["unghiaFinta", "moneta_argento", "moneta_oro", "chiaveOttone", "monetaCinese", "fasciaPolso"]);

export function grattatoreConArticolo(g) {
  if (!FEMMINILI.has(g.id)) return `il ${g.name}`;
  return /^[aeiouAEIOU]/.test(g.name) ? `l'${g.name}` : `la ${g.name}`;
}

// Testo dell'avviso quando un grattatore finisce. usesLeft = usi rimasti dopo
// la spesa: sopra zero l'effetto della fight è finito ma l'attrezzo resta.
export function grattatoreGoneText(g, usesLeft = 0) {
  if (g.effect === "bossShield" && usesLeft <= 0) return "Il Guanto da BOSS si sgretola in mille pezzi. Ha retto fino all'ultimo.";
  const nome = grattatoreConArticolo(g);
  const soggetto = nome[0].toUpperCase() + nome.slice(1);
  if (usesLeft > 0) return `${soggetto}: effetto finito, ${usesLeft === 1 ? "resta 1 uso" : `restano ${usesLeft} usi`}.`;
  return `${soggetto} si è consumat${FEMMINILI.has(g.id) ? "a" : "o"}.`;
}


// Il Bottone deve dare un vantaggio anche sul primo biglietto da €1.
// L'eventuale minimo è locale al biglietto e precede timbri e serie.
export function buttonPrize(amount,value=.2){
  if(!(amount>0))return 0;
  return roundMoney(Math.max(amount+1,amount*(1+value)));
}
