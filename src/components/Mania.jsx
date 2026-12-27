import {useLayoutEffect,useRef} from "react";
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

const lines=["«Hai vinto tu. Ora facciamo a modo mio.»","«Hai ancora tutte quelle dita. A che ti servono?»","«L’ultima firma la voglio in rosso.»"];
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

export function Mania({step,accept,decline}){
  const dialog=useRef(null),title=useRef(null),done=useRef(false);
  const hits=step+1;
  useLayoutEffect(()=>{
    const box=dialog.current;
    done.current=false;
    box.showModal();
    title.current.focus({preventScroll:true});
    return ()=>box.close();
  },[step]);
  const choose=fn=>{
    if(done.current)return;
    done.current=true;
    fn();
  };
  return <dialog ref={dialog} className="mania-contract" aria-modal="true" aria-labelledby="mania-title"
    aria-describedby="mania-offer mania-impact" onCancel={e=>{e.preventDefault();choose(decline)}}
    onKeyDown={e=>{e.stopPropagation();if(e.repeat)e.preventDefault()}}>
    <div className="mania-print" key={step}>
      <header ref={title} tabIndex={-1}>
        <Seal/>
        <div>
          <div className="mania-press">{step===0?"Febbre 6/6":"Febbre alta"}　·　Patto {hits} di 3</div>
          <Masthead/>
          <blockquote>{lines[step]}</blockquote>
        </div>
      </header>
      <ol aria-label="Le tre offerte">
        {[2,3,4].map((factor,i)=><li key={factor} aria-current={i===step?"step":undefined} data-past={i<step}>
          <b>×{factor}</b><span>{i<step?"Pagato":i===step?"Adesso":"Poi"}<strong>{i+1} {i?"danni":"danno"}</strong></span>
        </li>)}
      </ol>
      <p className="mania-offer" id="mania-offer">Prossimo biglietto <b>×{hits+1}</b></p>
      <p id="mania-impact">Alla fine, <b>{hits} {hits===1?"danno":"danni"} sul dito in uso</b>. Anche se perdi o usi un grattatore.</p>
      <p className="mania-detail">Crema e smalto assorbono i danni. Se il dito muore, gli altri sono salvi.</p>
      <footer>
        <button type="button" className="mania-sign" onClick={()=>choose(accept)}>Accetto ×{hits+1}</button>
        <button type="button" onClick={()=>choose(decline)}>{step?"Mi fermo":"Rifiuto"}</button>
      </footer>
      <p className="mania-exit">{step<2?"Puoi fermarti dopo il biglietto. ":""}Se rifiuti, azzeri serie e febbre. Tieni i soldi.</p>
    </div>
  </dialog>
}
