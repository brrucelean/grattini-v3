import {ScratchCell} from "./ScratchCell.jsx";
import {NailIcon,nailLabel} from "./shell/NailArt.jsx";
import {resolveSeal} from "../utils/mania.js";
import {sideGroups} from "../utils/handSide.js";
import {roll} from "../utils/random.js";
import {AudioEngine} from "../audio.js";
import {useLayoutEffect,useRef,useState} from "react";
import "./Mania.css";

// Lettere incise come su una matrice da stampa. Il titolo accessibile
// resta testo italiano anche in assenza del carattere di gioco.
const type={
  G:[42,"M40 3L35 17 20 10 13 16V46L20 52 26 49V35L19 32 28 24 41 28 37 34V51L19 62 2 52V17L22 1 32 6Z M20 13L23 14 19 44 17 45Z"],
  r:[29,"M0 25L9 16 15 22 22 15 29 21 22 30 16 26 14 29V51L20 55 11 62 2 55 4 51V28Z"],
  a:[32,"M3 22L14 15 30 21 27 26V50L32 54 24 62 18 57 9 62 1 55V34L15 27 17 28V25L9 22 5 26Z M11 34V51L15 54 17 52V32L15 31Z"],
  t:[22,"M2 14L14 4V19H22L18 26H14V49L20 54 11 62 2 55 4 51V26H0L2 19H4V16Z"],
  M:[53,"M1 9L11 1 19 8 28 1 36 8 45 1 53 8 50 13V50L53 54 45 62 35 55 39 51V15L35 11 32 14V47L26 54 20 48 22 43V15L18 11 15 14V50L18 55 10 62 1 56 5 50V14Z"],
  n:[33,"M0 24L9 16 14 21 23 15 32 22 29 27V50L33 55 25 62 17 56 19 51V29L15 25 13 27V50L16 55 9 62 1 56 3 51V28Z"],
  i:[19,"M2 8L10 1 17 8 10 15Z M0 24L9 17 17 23 14 28V50L19 55 11 62 2 56 4 51V28Z"],
};
function Masthead(){
  let x=0;
  return <h1 id="mania-title" aria-label="GrattaMania">
    <svg viewBox="0 0 371 67" aria-hidden="true">
      {Array.from("GrattaMania",(letter,i)=>{
        const [width,d]=type[letter],left=x;
        x+=width+2;
        return <path key={i} d={d} transform={"translate("+left+" 0)"} fillRule="evenodd" fill={i<6?"#fff1c8":"#ff4451"}/>;
      })}
    </svg>
  </h1>;
}

function Seal(){
  return <svg className="mania-seal" viewBox="0 0 132 144" aria-hidden="true">
    <g transform="translate(66 68)" fill="#f3b859">
      {Array.from({length:24},(_,i)=><path key={i} transform={"rotate("+15*i+")"} d={i%2?"M-2 -43L0 -56 2 -43Z":"M-3 -42L0 -65 3 -42Z"}/>)}
      <circle r="42" stroke="#f4cb80" strokeWidth="2" fill="#260715"/>
      <circle r="38" stroke="#fb4659" strokeWidth="6" strokeDasharray="5 4" fill="none"/>
      <path d="M0 -47C-7 -26 -35 -21 -34 4S-9 29 -3 13L-7 29 -17 34H17L7 29 3 13C10 29 34 27 34 4S7 -26 0 -47Z" fill="#d41d39" stroke="#3d0618" strokeWidth="3"/>
      <path d="M-30 1Q0 -30 30 1Q0 33 -30 1Z" stroke="#24091a" strokeWidth="4" fill="#fff3be"/>
      <g className="mania-iris">
        <circle cy="1" r="13" fill="#270b20"/><circle cy="1" r="10" fill="#ea2e37"/>
        <path d="M0 -10L5 1 0 12 -5 1Z" fill="#0c0814"/><circle cx="-5" cy="-4" r="3" fill="#fffde3"/>
      </g>
      <path d="M-22 -8L-11 -24 -8 -20Z" fill="#ffb38b"/>
      <path d="M0 44C-2 53 -8 57 -8 62A8 8 0 0 0 8 62C8 57 2 53 0 44Z" fill="#ff3249"/>
      <path d="M-4 60L-3 65" stroke="#ffd0ae" strokeWidth="2"/>
    </g>
  </svg>;
}

export function Mania({player,onResolve}){
  const dialog=useRef(null),done=useRef(false),locked=useRef(false);
  const [winner]=useState(()=>roll(.5)?0:1);
  const [picked,pick]=useState(null);
  const index=player.activeNail, nail=player.nails[index];
  const group=sideGroups(player.nails).find(g=>g.items.includes(index));
  const digit=group.key==="piede"?"Alluce":(["Pollice","Indice","Medio","Anulare","Mignolo"][group.items.indexOf(index)]+" "+(group.key==="sx"?"sinistro":"destro"));
  const risk=resolveSeal(player,"hit"),after=risk.nails[index];
  const cost=risk.sealFatal?"Perdi l’ultima unghia e la partita":
    nail.cremaHP>after.cremaHP?"Crema −1":nail.smalto>after.smalto?"Smalto −1":
    nail.state===after.state?"L’impianto assorbe il colpo":nailLabel(nail)+" → "+nailLabel(after);
  const [ink,stamp]=useState(false);
  const review=!ink && (!player.sealRead || risk.sealFatal);
  const result=picked===null?"pass":picked===winner?"win":"hit";
  const message=result==="pass"?"Passi. Febbre azzerata.":result==="win"?"Prossimo premio ×3.":digit+" · "+cost;
  useLayoutEffect(()=>{
    const box=dialog.current;
    box.showModal();
    box.focus({preventScroll:true});
    return ()=>box.close();
  },[]);
  const scratch=i=>{
    if(locked.current || done.current)return;
    locked.current=true;
    pick(i);
    if(i===winner)AudioEngine.cash();else AudioEngine.lose();
  };
  const close=()=>{
    if(done.current || (locked.current&&picked===null))return;
    done.current=true;
    onResolve(result,message);
  };
  return <dialog ref={dialog} className="mania-contract" aria-labelledby="mania-title" aria-describedby="seal-rule"
      onCancel={e=>{e.preventDefault();close()}} onKeyDown={e=>{e.stopPropagation();if(e.repeat)e.preventDefault()}}>
    <div className="mania-print">
      <header><Seal/><Masthead/><span className="mania-press">Febbre 6/6</span></header>
      <h2 id="seal-rule" aria-live="polite">{review?"Metti in gioco il dito?":picked===null?"Gratta un solo sigillo":result==="win"?"Il prossimo premio vale il triplo":"Hai preso il colpo"}</h2>
      <p>{picked===null?"Uno triplica il prossimo premio. L’altro colpisce il dito.":result==="win"?"Se il biglietto perde, il ×3 resta.":"La febbre si azzera. Tieni i tuoi soldi."}</p>
      <div className="seal-pair">
        {[0,1].map(i=><div key={i} className="seal-ring" data-kind={picked===null?"hidden":i===winner?"win":"hit"} data-muted={picked!==null&&picked!==i}>
          <div className="seal-field">
            {review?<span className="seal-question">?</span>:picked===null?<ScratchCell printSkin fill idx={0} cell={{scratched:false}} scratchLabel={"Gratta il sigillo "+(i===0?"sinistro":"destro")} onScratch={()=>scratch(i)}/>
              :<strong className="k-pop">{i===winner?"×3":"−1"}</strong>}
          </div>
        </div>)}
      </div>
      <div className="seal-risk" data-danger={risk.sealFatal}>
        {result==="win"?<span>Sigillo attivo · una vincita</span>:<>
          <NailIcon nail={nail} size={39}/><span>{result==="pass"?"Rischi":"Colpo"} · {digit}</span><b>{cost}</b>
        </>}
      </div>
      {review&&<button type="button" className="seal-exit seal-ink" onClick={()=>{stamp(true);AudioEngine.cardTap()}}>Lascio l’impronta</button>}
      {ink&&<svg className="seal-print" aria-label="Impronta" viewBox="0 0 42 54" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">
        {[0,1,2,3,4,5].map(j=><path key={j} d={`M${3+j*3} ${36+j*2} q-2 -8 0 -18 a${18-j*3} ${16-j*2.6} 0 0 1 ${36-j*6} 0 q2 15 -7 ${24+Math.min(j*2,8)}`}/>)}
      </svg>}
      <button type="button" className="seal-exit" onClick={close}>{picked===null?"Passo · azzera la febbre":"Continua"}</button>
    </div>
  </dialog>;
}
