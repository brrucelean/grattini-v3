// Coordinate rispetto alla stampa, indipendenti dallo zoom del tavolo.
export const START=.085, FINISH=.915, EDGE=.125;
export const beginLane=()=>({x:START,contact:0,hits:0,done:false});
export function traceLane(state,x,y){
  if(state.done) return state;
  const contact=y<=.5-EDGE ? -1 : y>=.5+EDGE ? 1 : 0;
  // Tenere premuto sulla stessa riga è un unico contatto. L'uscita
  // interrompe l'avanzamento e impedisce di aggirare la corsia da fuori.
  const hits=state.hits+Number(contact!==0 && state.contact!==contact);
  const resumed=(!state.needsReturn && !state.contact) || x<=state.x+.04;
  const end=contact || !resumed ? state.x : Math.min(FINISH,Math.max(x,state.x));
  return {x:end,contact,needsReturn:!!contact||!resumed,hits,done:end>=FINISH};
}
