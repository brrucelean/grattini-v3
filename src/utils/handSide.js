const order=["sx","piede","dx"];
export function handSide(n,i){
  return n?.hand || (n?.state==="piede"||i>=10?"piede":i>=5?"sx":"dx");
}
export function sideGroups(nails){
  return order.map(key=>({key,items:nails.flatMap((n,i)=>handSide(n,i)===key?[i]:[])}))
    .filter(g=>g.items.length);
}
export function usableDigit(group,nails,preferred){
  const live=i=>nails[i].state!=="morta";
  if(group.items.includes(preferred)&&live(preferred))return preferred;
  return group.items.find(live);
}
