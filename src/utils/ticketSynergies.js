import {activeToken} from "./tokens.js";
import {hasRelic} from "./hasRelic.js";
import {discOffer} from "./ticketBeats.js";
import {GRATTATORE_DEFS} from "../data/items.js";

// La pedina conta solo se è attiva nella tappa. Il ritorno all'Ottone
// durante un tilt o una crepa del Prisma non equipaggia il gettone base.
function stampedToken(p) {
  const ts=p?.tokens;
  if(!ts?.counters || ts.counters.tilt>0)return null;
  const id=activeToken(ts);
  return id===(ts.snapshot?.tokenId??ts.equipped)?id:null;
}

export const ticketPairs=[
  {
    id:"tempra",name:"Tempra",tools:["bullone"],token:"ottone",partner:"Gettone d’Ottone",
    on:c=>c.id==="boccaDrago",
    tip:"Drago · a 1 fuoco il dente caldo diventa azzurro al tocco. Grattalo per spegnere il fuoco.",
  },
  {
    id:"carbone",name:"Carta carbone",tools:["chiaveOttone"],token:"ottone",partner:"Gettone d’Ottone",
    on:c=>c.id==="fintoMilionario",
    tip:"Finto Milionario · alla prima verifica UV controlli gratis anche la cifra opposta, se scoperta.",
  },
  {
    id:"lira",name:"Mezza lira",tools:["moneta_argento"],token:"ficheBlu",partner:"Fiche Blu",
    on:(c,p)=>c.paid>=5&&p.npcFavors?.lira===undefined,
    tip:"Se perdi un biglietto da almeno €5, porta la Mezza lira al Bambino o al Mendicante. Una per partita.",
  },
  {
    id:"rammendo",name:"Rammendo",tools:["bottone"],token:"ottone",partner:"Gettone d’Ottone",
    on:c=>c.paid>=5,
    tip:"Se perdi un biglietto da almeno €5, trovi un Cerotto. Serve un posto nello zaino.",
  },
  {
    id:"serra",name:"Serra tascabile",tools:["unghiaFinta"],relic:"minFortune1",partner:"Cornetto Rosso",
    on:()=>true,
    tip:"Se perdi, raccogli un petalo extra. Massimo 4 petali a biglietto.",
  },
  {
    id:"latoB",name:"Lato B",tools:["discoRotto"],token:"retino",partner:"Retino Tipografico",
    on:c=>["jolly","match"].includes(c.mechanic)&&!["fintoMilionario","jackpotMix","mahjong"].includes(c.id)&&c.matchNeeded>=3,
    tip:"Su tris e poker il Bis si apre già a 5 caselle dalla fine, se manca un simbolo.",
  },
  {
    id:"bruciata",name:"Carta bruciata",tools:["bottone","ditale"],relic:"riggedDice",partner:"Dado Truccato",
    on:c=>c.mechanic==="setteemezzo"&&!c.sureWin,
    tip:"A Sette e Mezzo scarti la prima carta che ti fa sballare. Poi rischi di nuovo.",
  },
];

const linked=(p,pair)=>pair.token?stampedToken(p)===pair.token:hasRelic(p,pair.relic);
const usable=g=>!!g&&g.usesLeft!==0;
export function isLinked(p,id){
  const g=p?.equippedGrattatore;
  return usable(g)&&ticketPairs.some(pair=>pair.id===id&&pair.tools.includes(g.id)&&linked(p,pair));
}

// Una sola proposta affianca il biglietto. Prima della prima grattata
// si può ancora decidere di cambiare attrezzo.
export function ticketPair(p,card,{intro=false,abandoned=false,hint=false}={}){
  if(!p||intro||abandoned||card?.bluffCard||card?.isContrabbando||!(card?.paid>0))return null;
  let suggestion=null;
  for(const pair of ticketPairs){
    if(!pair.on(card,p)||!linked(p,pair))continue;
    if(usable(p.equippedGrattatore)&&pair.tools.includes(p.equippedGrattatore.id))
      return {...pair,active:true,tool:p.equippedGrattatore.id};
    if(hint&&!suggestion){
      const g=p.grattatori?.find(tool=>usable(tool)&&pair.tools.includes(tool.id));
      if(g)suggestion={...pair,active:false,tool:g.id};
    }
  }
  return suggestion;
}

export function synergyChips(p){
  const rows=[];
  for(const pair of ticketPairs){
    if(!linked(p,pair)||(pair.id==="lira"&&p.npcFavors?.lira!==undefined))continue;
    const active=isLinked(p,pair.id);
    const tool=active?p.equippedGrattatore:p.grattatori?.find(g=>usable(g)&&pair.tools.includes(g.id));
    if(!tool)continue;
    rows.push({key:"pair-"+pair.id,name:pair.name,label:active?"In mano":"Nello zaino",active,
      iconId:"item-"+tool.id,tip:GRATTATORE_DEFS[tool.id].name+" + "+pair.partner+". "+pair.tip,
      openInventory:!active});
  }
  return rows;
}

// Cambia il momento dell'offerta, mai il valore del premio né i simboli.
export function bisWithPair(card,tool,remaining,targets,pair){
  const early=pair?.active&&pair.id==="latoB"&&remaining>=4&&remaining<=5;
  return discOffer(card,tool,early?3:remaining,targets);
}

export function settleDraw(sum,gained,pair,used){
  const next=Math.round((sum+gained)*10)/10;
  const burn=next>7.5 && !used && pair?.id==="bruciata" && pair.active;
  return {sum:burn?sum:next,burn:!!burn};
}

// Si annotano le combinazioni che la barra Effetti ha già mostrato.
export function notePairs(p){
  if(!p?.grattatori || p.godMode)return p;
  const known=p.knownPairs||[];
  const added=synergyChips(p).map(c=>c.key.slice(5)).filter(id=>!known.includes(id));
  return added.length?{...p,knownPairs:[...known,...added]}:p;
}
