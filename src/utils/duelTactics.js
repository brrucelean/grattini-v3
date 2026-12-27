// La scritta sulla lamina è pubblica. Il valore della carta resta coperto.
// Anteprima e risoluzione usano la stessa funzione, prima di aprire la carta.
const techniques = {
  COMBATTIMENTO: ["affondo", "rilancio"],
  DIFESA: ["revoca", "carica"],
  DENARO: ["spina", "taglia"],
};

// Il primo giro insegna le sei tecniche di base. In seguito si scarta
// l'ultima tecnica usata in ciascun seme, mai un'intera famiglia.
const replies={COMBATTIMENTO:"agguato", DIFESA:"specchio", DENARO:"scippo"};
// Una copia di ogni tecnica per i tre turni del boss.
export function bossMarks(){
  return [...markedCards(),...Object.entries(replies).map(([category,mark])=>({category,mark}))];
}
export function nextMarks(played, pick){
  if(!played.length)return markedCards();
  return Object.entries(techniques).flatMap(([category,base])=>{
    const pool=[...base,replies[category]];
    const last=played.filter(c=>c.category===category).at(-1)?.mark;
    const rest=pool.includes(last) ? last : pick(pool);
    return pool.filter(mark=>mark!==rest).map(mark=>({category,mark}));
  });
}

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
    case "agguato": {
      const ready=move?.category==="COMBATTIMENTO";
      return {name:"Agguato",active:ready||charged,bonus:bonus+(ready?10:0),
        source:ready ? (charged?"Carica + Agguato":"Agguato") : "Carica",
        text:(ready?"+10 danni, il colpo arriva":"Contro Attacco fai +10 danni")+charge};
    }
    case "specchio": {
      const ready=move?.category==="DIFESA";
      return {name:"Specchio",active:ready,direct:ready?12:0,
        text:ready?"12 danni diretti, poi alza lo scudo":"Contro scudo fai 12 danni diretti"};
    }
    case "scippo": {
      const ready=move?.category==="DENARO";
      return {name:"Scippo",active:ready,cancel:ready,direct:ready?10:0,
        text:ready?(fury?"10 danni sulla cura sospesa":"Blocchi la cura e fai 10 danni"):"Contro Cura fai 10 danni e la blocchi"};
    }
    case "affondo":
      return {name:"Affondo", active:shield>0 || charged, pierce:shield>0, bonus,
        text:(shield ? "Ignori "+shield+" di scudo" : "Ignora gli scudi già attivi")+charge};
    case "rilancio": {
      const ready=previous?.category==="DENARO" && loot>=10;
      return {name:"Rilancio", source:ready?"Rilancio":"Carica", active:ready || charged, cost:ready ? 10 : 0, bonus:bonus+(ready?14:0),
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
