// Una sola serie per quartiere, nessun progresso da acquisti o rinunce.
export const CUT_MIN = 5;
export const TEAR_DAMAGE = 15;
const prize = [
  {name:"Taglio",tip:"Sposta in fondo la prima mossa del boss."},
  {name:"Strappo",tip:"Annulla una mossa del boss quando vuoi giocare una carta."},
  {name:"Strappo +15",tip:"Lo Strappo annulla la mossa e fa 15 danni oltre lo scudo."}
];
export function seriesOffer(player,card,{intro,abandoned}={}){
  if(!player || intro || abandoned || card?.isContrabbando || card?.bluffCard || !(card?.paid>=CUT_MIN))return null;
  const ids = player.cutSeries || (player.bossCut ? ["legacy"] : []);
  if(ids.length>=3 || ids.includes(card.id) || (ids.length && !card.id))return null;
  const next=prize[ids.length];
  return {...next,ids:[...ids,card.id],hint:"Finisci "+(ids.length?"una serie diversa":"il biglietto")+" da almeno €5, anche perdente. "+next.tip};
}
export function earnSeries(ids){
  const n=ids.length;
  return {cutSeries:ids,...(n===1?{bossCut:true}:{bossTear:n-1})};
}
export function resetSeries(player){
  return {...player,cutSeries:[],bossCut:false,bossTear:0};
}
export function cutPlan(plan){
  return plan.length>1 ? [...plan.slice(1),plan[0]] : plan;
}
