import {favorOffer,favorNames} from "./npcFavors.js";

// Si percorrono solo archi esistenti, dall'insieme delle scelte correnti.
// Il primo cammino per ogni tipo di incontro è anche il più breve.
export function favorRoutes(player,map,starts,unavailable){
  if(!player?.npcFavors || !Object.values(player.npcFavors).some(Boolean))return [];
  const nodes=new Map(map.rows.flat().map(n=>[n.id,n]));
  const targets=new Set(),paths=new Map(),routes=[];
  const queue=[];
  function visit(id,prefix){
    const node=nodes.get(id);
    if(!node || paths.has(id) || unavailable(node))return;
    paths.set(id,[...prefix,id]);
    queue.push(node);
  }
  for(const id of starts)visit(id,[]);
  for(const n of queue){
    const path=paths.get(n.id);
    const offer=favorOffer(player,n);
    if(offer&&!targets.has(n.type)){
      routes.push({node:n,path,key:offer.key,name:favorNames[offer.key],hint:offer.choice.hint});
      targets.add(n.type);
    }
    for(const to of map.connections[n.id]||[])visit(to,path);
  }
  return routes;
}
