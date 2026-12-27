// Coordinate normalizzate. La lamina e il controllo del contatto condividono
// esattamente lo stesso profilo, anche in una finestra ridimensionata.
export const START=.07, FINISH=.93;
export const beginLane=()=>({x:START,px:START,py:.5,contact:0,hits:0,done:false,needsReturn:false});
const profiles=[
  [.5,.31,.67,.34,.62,.5],
  [.5,.66,.29,.62,.35,.5],
  [.5,.34,.59,.69,.32,.5],
];
export function canGrabLane(s,x,y,route){
  const left=s.x===START ? 0 : s.x-.046;
  return x>=left && x<=s.x+.046 && Math.abs(y-pathAt(s.x,route).center)<=.112;
}
export function pathAt(x,route=0){
  const t=Math.max(0,Math.min(1,(x-START)/(FINISH-START)));
  const stops=profiles[route];
  const k=Math.min(4,Math.floor(t*5)),f=(1-Math.cos(Math.PI*(t*5-k)))*.5;
  const center=stops[k]+(stops[k+1]-stops[k])*f;
  const edge=.118-.032*Math.sin(2*Math.PI*t)**6;
  return {center,edge};
}
export function traceLane(state,x,y,route=0){
  if(state.done)return state;
  // Campionamento lungo il gesto: una passata rapida non salta le curve.
  const steps=Math.max(1,Math.ceil(Math.hypot(x-state.px,y-state.py)*260));
  let {contact,hits,needsReturn}=state,front=state.x,px=state.px,py=state.py;
  for(let i=1;i<=steps;i++){
    px=state.px+(x-state.px)*i/steps;py=state.py+(y-state.py)*i/steps;
    const {center,edge}=pathAt(px,route),d=py-center;
    const wall=d<=-edge?-1:d>=edge?1:0;
    if(wall){
      if(wall!==contact){hits++;contact=wall}
      needsReturn=true;
      // Una collisione per evento. Se il puntatore attraversa tutta la
      // pista il giocatore deve comunque tornare al tratto scoperto.
      if(hits>state.hits)break;
    }else{
      if(needsReturn && px>front+.018)continue;
      contact=0;needsReturn=false;
      front=Math.max(front,Math.min(FINISH,px));
      if(front>=FINISH)break;
    }
  }
  return {x:front,px:x,py:y,contact,hits,needsReturn,done:front>=FINISH};
}
export const restartLane=(s,route)=>({...s,contact:0,needsReturn:false,px:s.x,py:pathAt(s.x,route).center});
