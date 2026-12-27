import {matchWinPrize} from "./card.js";

// The preview must not reveal a ticket's hidden result. Only the five
// symbol-matching games settle a prize by revealing a group of equal symbols.
const symbolTickets=new Set(["fortunaFlash","portaFortuna","puzzle","maledetto","turistaPerSempre"]);
const symbol=c=>c.symbol&&!c.isItem&&!c.isTrap&&!c.isStop&&!c.isJolly;
export function canStamp(c) {
  return !!(c.owned && !c.stamped && !c.isContrabbando && !c.bluffCard && symbolTickets.has(c.id)
    && !c.scratchCount && !c.cells.some(x=>x.scratched) && c.cells.filter(symbol).length>=c.matchNeeded);
}

export function stampTicket(c){
  if(!canStamp(c))return c;
  const counts=new Map();
  for(const x of c.cells)if(symbol(x))counts.set(x.symbol,(counts.get(x.symbol)||0)+1);
  const [target,count]=[...counts].sort((a,b)=>b[1]-a[1])[0];
  let missing=c.matchNeeded-count-c.cells.filter(x=>x.isJolly).length;
  // Keep the prize, hidden objects, jokers and price paid. Change only
  // enough plain symbols to complete the closest group.
  const cells=c.cells.map(x=>{
    if(missing<=0||!symbol(x)||x.symbol===target)return x;
    missing--;
    return {...x,symbol:target};
  });
  return {...c,cells,symbols:cells.map(x=>x.symbol),stamped:true,isWinner:true,prize:matchWinPrize(c)};
}
