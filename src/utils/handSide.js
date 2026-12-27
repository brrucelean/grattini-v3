const order=["sx","piede","dx"];
export function handSide(n,i){
  return n?.hand || (n?.state==="piede"||i>=10?"piede":i>=5?"sx":"dx");
}
export function sideGroups(nails){
  return order.map(key=>({key,items:nails.flatMap((n,i)=>handSide(n,i)===key?[i]:[])}))
    .filter(g=>g.items.length);
}
export function digitLabel(nails,index){
  const g=sideGroups(nails).find(group=>group.items.includes(index));
  if(!g)return "Dito "+(index+1);
  if(g.key==="piede")return "Alluce";
  return (g.key==="sx"?"SX ":"DX ")+(g.items.indexOf(index)+1);
}
export function usableDigit(group,nails,preferred){
  const live=i=>nails[i].state!=="morta";
  if(group.items.includes(preferred)&&live(preferred))return preferred;
  return group.items.find(live);
}
