import {useEffect,useRef} from "react";
import {AudioEngine} from "../../audio.js";
import "./dividedCase.css";

import {Asset} from "../Asset.jsx";

// Sagome incassate. Nessun prezzo, nome o bersaglio interattivo per i pezzi assenti.
const silhouettes={
  mint:["bottone","bullone","unghiaFinta","fasciaPolso","chiaveOttone","plettro","discoRotto","guantoFerro","coltelloAffilato","portaChiavi"],
  blue:["cerotto","sigaretta","disinfettante","cremaRinforzante","smalto","cappelloSbirro","giornalettoPorno","manoProtesica","sieroRicrescita"]
};
function Compartment({entries,name,market,mode,render}) {
  const count=entries.length;
  const cols=5,rows=Math.max(market?2:3, Math.ceil(count/cols));
  const shadows=market?silhouettes[mode].filter(id=>!entries.some(e=>e.id===id)):[];
  return <section className="storage-bay" data-mode={mode} aria-label={name}>
    {market&&<h4><span>{name} · {count}</span></h4>}
    <div className="storage-grid" style={{"--cols":cols,"--rows":rows}}>
      {Array.from({length:cols*rows},(_,i)=>
        <div className="storage-socket" key={entries[i]?.key||"gap"+i}>
          {entries[i]?render(entries[i]):<span aria-hidden="true" className="storage-spare">
            {shadows[i-count]&&<Asset id={"item-"+shadows[i-count]} size="100%" pixel={false}/>}
          </span>}
        </div>)}
    </div>
  </section>;
}

// La presa è elastica. L'oggetto può sollevarsi sopra la sua sede ma non può
// sconfinare nell'altra metà della cassetta o cambiare il prezzo di un vicino.
function Seat({entry,button,calm}) {
  const drag=useRef(null);
  const end=e=>{
    const d=drag.current;
    if(!d||e.pointerId!==d.pointer)return;
    d.parent.removeAttribute("data-lift");
    d.parent.style.removeProperty("--dx");
    d.parent.style.removeProperty("--dy");
    drag.current=null;
    if(!calm&&d.moved)AudioEngine.clink(.25);
  };
  return <div className="storage-lift"
    onPointerDown={e=>{
      if(!e.isPrimary||e.button!==0||drag.current)return;
      const btn=e.target.closest("button");
      if(!btn)return;
      const parent=e.currentTarget, rect=parent.getBoundingClientRect();
      btn.setPointerCapture(e.pointerId);
      drag.current={parent,pointer:e.pointerId,x:e.clientX,y:e.clientY,w:rect.width,h:rect.height};
      parent.dataset.lift="";
      AudioEngine.clink(.36);
    }}
    onPointerMove={e=>{
      const d=drag.current;
      if(calm||!d||d.pointer!==e.pointerId)return;
      const x=(e.clientX-d.x)/d.w,y=(e.clientY-d.y)/d.h;
      d.parent.style.setProperty("--dx",Math.tanh(x*2)*23+"%");
      d.parent.style.setProperty("--dy",Math.tanh(y*2)*18+"%");
      if(Math.abs(x)+Math.abs(y)>.05)d.moved=true;
    }}
    onPointerCancel={end} onPointerUp={end} onLostPointerCapture={end}>
    {button(entry)}
  </div>
}

export function DividedCase({entries,kind,base,engine,button,calm}) {
  const market=kind==="market";
  const tools=kind==="tin";
  useEffect(()=>{
    const floor=base.current;
    engine.current={
      mix(){
        if(calm)return;
        AudioEngine.clink(.5);
        floor.querySelectorAll(".storage-lift:not([data-lift])").forEach((el,i)=>{
          const dx=Math.cos(i*1.6)*11;
          el.getAnimations().filter(a=>a.id==="jostle").forEach(a=>a.cancel());
          el.animate([{transform:"none"},{transform:`translate(${dx}%, -17%) rotate(${dx}deg)`},
            {transform:"translateY(4%)"},{transform:"translateY(-5%)"},{transform:"none"}],
            {id:"jostle",duration:390,delay:(i%5)*27,easing:"ease-out"});
        });
      }
    };
    return ()=>{engine.current=null};
  },[calm,base,engine]);
  const render=a=><Seat entry={a} calm={calm} button={button}/>;
  return <div ref={base} className="loose-floor storage-base" onPointerMove={e=>{
    if(calm)return;
    const rect=e.currentTarget.getBoundingClientRect();
    e.currentTarget.closest(".loose-case")?.style.setProperty("--chrome-spot",100*(e.clientX-rect.left)/rect.width+"%");
    e.currentTarget.style.setProperty("--shine",100*(e.clientX-rect.left)/rect.width+"%");
  }}>
    {market?<>{[true,false].map(t=>
      <Compartment key={String(t)} market mode={t?"mint":"blue"} name={t?"Grattatori":"Oggetti"}
        entries={entries.filter(a=>a.tool===t)} render={render}/>)}</>:
      <Compartment mode={tools?"mint":"blue"} name={tools?"Grattatori":"Oggetti"} entries={entries} render={render}/>}
  </div>
}
