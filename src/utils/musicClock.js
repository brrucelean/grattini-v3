// I callback JS possono ritardare durante una transizione o una grattata.
// Le voci partono sull'orologio Web Audio. Dopo una pausa lunga riparti
// dal passo successivo, senza riprodurre in raffica gli arretrati.
export function musicClock(period, play) {
  let next=null;
  return (now)=>{
    if(now==null){next=null;return}
    if(next===null || next<now)next=now+.018;
    if(next-now>.15)return;
    play(next);
    next+=period;
  };
}
