// La scritta sulla lamina è pubblica. Il valore della carta resta coperto.
// Anteprima e risoluzione usano la stessa funzione, prima di aprire la carta.
const techniques = {
  COMBATTIMENTO: ["affondo", "rilancio"],
  DIFESA: ["revoca", "carica"],
  DENARO: ["spina", "taglia"],
};

export function markedCards(){
  return Object.entries(techniques).flatMap(([category, marks]) =>
    marks.map(mark => ({category,mark})));
}

export const GLOVE_SHIELD = 8;

export function gloveShield({immune,firstShield}, risk, quality){
  return immune && !firstShield && !risk.theft && quality==="miss" ? GLOVE_SHIELD : 0;
}

export function previewTactic(card, {previous, move, loot=0, shield=0, last=false, fury=0}={}) {
  const charged = previous?.mark==="carica" && card.category==="COMBATTIMENTO";
  const bonus = charged ? 12 : 0;
  const charge = charged ? " · Carica +12" : "";
  switch(card.mark){
    case "affondo":
      return {name:"Affondo", active:shield>0 || charged, pierce:shield>0, bonus,
        text:(shield ? "Ignori "+shield+" di scudo" : "Ignora gli scudi già attivi")+charge};
    case "rilancio": {
      const ready=previous?.category==="DENARO" && loot>=10;
      return {name:"Rilancio", active:ready || charged, cost:ready ? 10 : 0, bonus:bonus+(ready?14:0),
        text:ready ? "−€10 dal bottino per +14 danni" :
          charged ? "Carica attiva · +12 danni" : "Dopo Premio, spendi €10 per +14 danni"};
    }
    case "revoca": {
      const cancel = move?.category==="DIFESA" || (move?.category==="DENARO" && !fury);
      const what = move?.category==="DIFESA" ? "lo scudo" : "la cura";
      return {name:"Revoca", active:cancel, cancel,
        text:cancel ? "Annulli "+what+" in arrivo" : "Può annullare una cura o uno scudo"};
    }
    case "carica":
      return {name:"Carica", active:false,
        text:last ? "Ultima carta · nessun bonus" : "Subito dopo, Attacco fa +12 danni"};
    case "spina": {
      const ready=previous?.category==="DIFESA";
      return {name:"Spina", active:ready, direct:ready ? 12 : 0,
        text:ready ? "12 danni oltre lo scudo" : "Dopo Parata, 12 danni oltre lo scudo"};
    }
    case "taglia": {
      const ready=previous?.category==="COMBATTIMENTO";
      return {name:"Taglia", active:ready, cash:ready ? 8 : 0,
        text:ready ? "+€8 al bottino" : "Dopo Attacco, +€8 al bottino"};
    }
    default:
      return {name:"",active:charged,bonus,text:charged ? "Carica attiva · +12 danni":""};
  }
}
