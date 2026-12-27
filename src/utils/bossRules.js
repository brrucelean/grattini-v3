import {BOSS_MIN_MONEY} from "../data/biomes.js";

export function brokerOffer(name,money){
  if(name!=="Il Broker" || !Number.isFinite(money))return 0;
  const cents=Math.round((BOSS_MIN_MONEY[name]-money)*100);
  return cents>0 && cents<=6000 ? Math.ceil(cents/100) : 0;
}

// La regola legge soltanto i tipi visibili. Non anticipa mai il valore sotto la lamina.
const weak = ["DIFESA","DENARO","COMBATTIMENTO"];
const words = {DIFESA:"Parata",DENARO:"Premio",COMBATTIMENTO:"Attacco"};
export const dragonSuit = turn => weak[(turn-1)%3];

export function bossEffect(name,played,turn,hp,maxHp){
  const types=played.map(c=>c.category);
  const last=types.at(-1), n=types.length;
  const result={cash:0,direct:0,shield:0,breakShield:false,cancelExtra:false};
  if(!n || n>3)return result;
  switch(name){
    case "Il Broker":
      if(last==="DENARO" && types.indexOf(last)===n-1)result.cash=12;
      break;
    case "Il Romanaccio":
      if(last===types.at(-2))result.shield=8;
      if(n===3 && last==="DENARO" && !result.shield && types[0]!==types[1])result.cash=18;
      break;
    case "Il Napoletano":
      result.cancelExtra=new Set(types).size===3;
      break;
    case "Il Drago d'Oro":
      if(n===2 && last===dragonSuit(turn)){
        result.breakShield=true;
        result.direct=hp*2<=maxHp?16:8;
      }
  }
  return result;
}

export function bossRule(name,played,turn,hp,maxHp){
  const types=played.map(c=>c.category);
  const count=types.length, last=types.at(-1);
  switch(name){
    case "Il Broker":
      return {title:"Dividendo",text:types.includes("DENARO")?"€12 nel bottino. Occhio ai furti.":"Il primo Premio del turno aggiunge €12 al bottino.",suit:"DENARO"};
    case "Il Romanaccio":{
      const repeat=types.some((v,i)=>i>0&&v===types[i-1]);
      return {title:"Tassametro",text:repeat?"Hai ripetuto un tipo. Ogni ripetizione gli dà 8 di scudo.":
        count===3?(last==="DENARO"?"Corsa pulita · +€18":"Corsa senza mancia"):
        "Due di fila uguali gli danno 8 di scudo. Alterna e chiudi con Premio per €18."};
    }
    case "Il Napoletano":
      return {title:"Mano morta",text:new Set(types).size<count?"Tipo ripetuto. La quarta mossa resta in gioco.":
        count===3?"Tre tipi diversi. Quarta mossa annullata.":"Usa Attacco, Parata e Premio in qualsiasi ordine per fermare la quarta mossa."};
    case "Il Drago d'Oro":{
      const target=dragonSuit(turn);
      return {title:hp*2<=maxHp?"Cuore esposto":"Scaglia",suit:target,
        text:count>=2?(types[1]===target?"Scaglia spezzata. Lo scudo è caduto.":"Scaglia intatta. Al prossimo turno cambia il punto debole."):
        "Gioca "+words[target]+" come seconda carta. Spezzi lo scudo e infliggi "+(hp*2<=maxHp?16:8)+" danni."};
    }
  }
  return null;
}
