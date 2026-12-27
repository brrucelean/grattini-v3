// Posizioni normalizzate sulla tela. I vecchi salvataggi contengono indici.
const oldSlots=[5,4,5,4].flatMap((n,row)=>Array.from({length:n},(_,i)=>[50+(i-(n-1)/2)*16,39+row*15]));
export function onCanvas(x,y){
  y=Math.min(88,Math.max(28,y));
  const edge=13+Math.max(0,39-y)*1.25+Math.max(0,y-81)*.9;
  return [Math.min(100-edge,Math.max(edge,x)),y];
}

function vacant(used){
  if(!used.length)return [49,54];
  let best, space=-1;
  for(let i=1;i<=240;i++){
    const [x,y]=onCanvas(15+70*((i*.75487766)%1),30+56*((i*.56984029)%1));
    const dist=Math.min(...used.map(([a,b])=>(a-x)**2+(b-y)**2));
    if(dist>space){space=dist;best=[x,y]}
  }
  return best;
}
export function pinLayout(earned,saved){
  const next={};
  for(const {id} of earned){
    const value=saved?.[id];
    const xy=Number.isInteger(value)?oldSlots[value]:value;
    if(Array.isArray(xy)&&xy.length===2&&xy.every(Number.isFinite))next[id]=onCanvas(...xy);
  }
  for(const {id} of earned)if(!next[id])next[id]=vacant(Object.values(next));
  return next;
}
