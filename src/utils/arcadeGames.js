import {pick,shuffle} from "./random.js";

export const arcadeTicket=c=>["jackpotMix","mahjong","ruota"].includes(c.id)&&!c.isContrabbando&&!c.bluffCard;
export const amps=[1,3,5];
export function printArcade(c){
  const floor=c.sureWin?c.cost:0;
  if(c.id==="jackpotMix")return {target:pick([10,11,12,13,14]),pay:Math.max(42,c.prize),floor,
    fuses:Array.from({length:9},(_,i)=>amps[i%3]+pick([0,1,2])),picks:[],total:0};
  if(c.id==="mahjong")return {faces:shuffle([0,1,2,3,4,5,0,1,2,3,4,5]),seen:[],pairs:[],up:[],errors:0,pay:Math.max(32,c.prize),floor};
  const reels=c.cells.map(x=>x.symbol),pair=reels.find(x=>reels.filter(y=>x===y).length>1);
  return {reels,pair,stopped:[],spare:pick([0,1,2]),pay:pair?60:12,triple:Math.max(45,c.prize)};
}

// Un risultato è definitivo anche prima dell'animazione dello scontrino.
function finish(s,amount,why){
  return {...s,amount:Math.max(s.floor||0,amount),why:s.floor>amount?"Vincita garantita":why};
}
export function cashValue(s){
  if(s.fuses)return s.picks.length===2 && s.target-s.total<=4 ? 18:0;
  if(s.faces)return [0,0,0,16,24,30][s.pairs.length/2]||0;
  return s.stopped.length===3&&s.pair?20:0;
}
export function playArcade(s,i){
  if(s.amount!=null)return s;
  if(i==="take"){
    const value=cashValue(s);
    return value?finish(s,value,s.faces?"Coppie incassate":s.fuses?"Turno breve":"Coppia incassata"):s;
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
  if(s.faces){
    if(i>=12||s.pairs.includes(i)||s.up.includes(i)||s.up.length===2)return s;
    const t={...s,up:[...s.up,i],seen:s.seen.includes(i)?s.seen:[...s.seen,i]};
    if(!s.up.length)return t;
    if(s.faces[s.up[0]]!==s.faces[i]){
      t.errors++;
      return t.errors===4?finish(t,0,"Quarto errore. Tavolo chiuso."):t;
    }
    t.pairs=s.pairs.concat(t.up);t.up=[];
    return t.pairs.length===12?finish(t,s.pay,"Sei coppie"):t;
  }
  if(i>2)return s;
  if(s.stopped.length===3)return i===s.spare?finish({...s,choice:i},s.pay,s.pair?"Tris di riserva":"Recupero"):finish({...s,choice:i},0,"Riserva vuota.");
  if(s.stopped.includes(i))return s;
  const t={...s,stopped:[...s.stopped,i]};
  return t.stopped.length===3&&new Set(t.reels).size===1?finish(t,s.triple,"Tris al primo giro"):t;
}
export function coverMismatch(s){return s.amount==null&&s.up?.length===2?{...s,up:[]}:s}
