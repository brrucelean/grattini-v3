// Tre timbri di duello pagano un solo biglietto vincente. La matrice
// avanza a incasso, mai per un'anteprima o una visita al tabaccaio.
export const GOLD_FACTORS=[2,4,8];
export const nextGold=player=>GOLD_FACTORS[Math.min(player.goldRedeemed||0,GOLD_FACTORS.length-1)];
export const goldFactor=player=>(player.goldStamps||0)>=3?nextGold(player):1;
export function goldReadout(player){
  const count=player.goldStamps||0;
  const factor=nextGold(player), ready=goldFactor(player)>1;
  const reserve=Math.max(0,count-3);
  const title=ready
    ? "Oro pronto · prossimo biglietto vincente ×"+factor+(reserve?" · +"+reserve+" in riserva":"")
    : "Timbri d’oro · "+count+" su 3. A tre si attiva ×"+factor;
  return {ready,factor,reserve,title,count:Math.min(count,3)};
}
export const combatFloor=(type,biome=0)=>type==="boss"?40:(type==="miniboss"?24:12)+4*biome;
export function gainStamps(player,node) {
  const count=player.goldStamps||0;
  if(count>=3)return count;
  return count+(node?.type==="boss"||node?.elite?2:1);
}
export function redeemGold(player,paid) {
  if(!(paid>0)||goldFactor(player)===1)return player;
  return {...player,goldStamps:player.goldStamps-3,goldRedeemed:(player.goldRedeemed||0)+1};
}
export function stampLine(player,node) {
  const before=player.goldStamps||0, after=gainStamps(player,node);
  if(before>=3)return "Oro ×"+nextGold(player)+" pronto per il prossimo premio";
  if(after>=3)return "Tre timbri! Prossimo premio ×"+nextGold(player)+(after===4?" · 1 timbro in più":"");
  return "Timbri d’oro "+after+"/3 · A tre, premio ×"+nextGold(player);
}

export const goldTier=factor=>factor===2?"Prima tessera":factor===4?"Seconda tessera":"Dalla terza tessera";
export function goldHelp({factor,ready,count,reserve}){
  const source="Un duello vinto dà 1 timbro, un’élite o un boss ne dà 2.";
  const use=ready
    ? "Il prossimo premio viene moltiplicato per "+factor+". Se perdi, tieni il bonus."+(reserve?" Ti resta un timbro dopo l’incasso.":"")
    : "Hai "+count+" timbri su 3. Completa la tessera per moltiplicare il prossimo premio per "+factor+".";
  return use+"\n"+source+"\nPrima tessera ×2, seconda ×4, poi sempre ×8.";
}
