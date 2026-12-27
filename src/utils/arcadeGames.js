import {pick} from "./random.js";

export const arcadeTicket=c=>["jackpotMix","mahjong","ruota"].includes(c.id)&&!c.isContrabbando&&!c.bluffCard;
export const amps=[1,3,5];
export function printArcade(c){
  const floor=c.sureWin?c.cost:0;
  if(c.id==="jackpotMix")return {target:pick([10,11,12,13,14]),pay:Math.max(42,c.prize),floor,
    fuses:Array.from({length:9},(_,i)=>amps[i%3]+pick([0,1,2])),picks:[],total:0};
  // L’id storico conserva la posizione nel catalogo e le scoperte già salvate.
  if(c.id==="mahjong"){
    const digits=[pick([1,2,3,4,5,6,7,8])];
    for(let i=1;i<3;i++)digits.push(pick([0,1,2,3,4,5,6,7,8,9].filter(n=>n!==digits[i-1])));
    const pay=c.prize>=132?135:c.prize>=114?90:c.prize>=65?60:45;
    return {digits,open:0,guess:null,pay,floor};
  }
  const reels=c.cells.map(x=>x.symbol),pair=reels.find(x=>reels.filter(y=>x===y).length===2);
  return {reels,pair,stopped:[],spare:pair?pick([0,1,2]):null,pay:pair?60:0,triple:Math.max(45,c.prize)};
}

// Un risultato è definitivo anche prima dell'animazione dello scontrino.
function finish(s,amount,why){
  return {...s,amount:Math.max(s.floor||0,amount),why:s.floor>amount?"Vincita garantita":why};
}
export function cashValue(s){
  if(s.amount!=null)return 0;
  if(s.fuses)return s.picks.length===2 && s.target-s.total<=4 ? 18:0;
  if(s.digits)return s.open===2 ? 30:0;
  return s.stopped.length===3&&s.pair?20:0;
}
export function playArcade(s,i){
  if(s.amount!=null)return s;
  if(i==="take"){
    const value=cashValue(s);
    return value?finish(s,value,s.digits?"Primo scatto":s.fuses?"Turno breve":"Coppia incassata"):s;
  }
  if(s.digits){
    const n=s.open;
    if(i==="up"||i==="down"){
      if(!n||n>2||s.guess===i)return s;
      return {...s,guess:i};
    }
    if(i!==n||n>2||(n>0&&!s.guess))return s;
    const t={...s,open:n+1,guess:null};
    if(!n)return t;
    const higher=s.digits[n]>s.digits[n-1];
    if(higher!==(s.guess==="up"))return finish(t,0,higher?"Era più alta":"Era più bassa");
    return n===2?finish(t,s.pay,"Cassaforte aperta"):t;
  }
  if(!Number.isInteger(i)||i<0)return s;
  if(s.fuses){
    if(Math.floor(i/3)!==s.picks.length || i>=9)return s;
    const t={...s,picks:[...s.picks,i],total:s.total+s.fuses[i]};
    const gap=t.target-t.total;
    if(gap<0)return finish(t,0,"Sovraccarico di "+(-gap)+" A.");
    if(gap===0)return finish(t,s.pay,"Corrente esatta");
    if(t.picks.length<3)return t;
    return gap<=2?finish(t,gap===1?25:14,"Turno concluso"):finish(t,0,"Mancavano "+gap+" A.");
  }
  if(i>2)return s;
  if(s.stopped.length===3){
    if(!s.pair)return finish(s,0,"Tre simboli diversi");
    const hit=i===s.spare;
    return finish({...s,choice:i},hit?60:0,hit?"Tris di riserva":"Coppia persa");
  }
  if(s.stopped.includes(i))return s;
  const t={...s,stopped:[...s.stopped,i]};
  if(t.stopped.length<3)return t;
  if(new Set(t.reels).size===1)return finish(t,s.triple,"Tris al primo giro");
  return t.pair?t:finish(t,0,"Tre simboli diversi");
}
