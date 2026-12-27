import {useRef,useState} from "react";
import {getStored,setStored,STORAGE_KEYS} from "../../utils/storage.js";
import {Asset} from "../Asset.jsx";
import "./pins.css";

import {pinLayout,onCanvas} from "../../utils/trophyPins.js";

export function PinBackpack({earned,unlocked,goals}){
  const [positions,setPositions]=useState(()=>pinLayout(earned,getStored(STORAGE_KEYS.trophyPins,{})));
  const [entry,inspect]=useState(earned[0]);
  const [drag,move]=useState(null);
  const bag=useRef(null);
  const grab=useRef(null);
  function pin(id,xy){
    const next={...positions,[id]:xy};
    setPositions(next); setStored(STORAGE_KEYS.trophyPins,next);
  }
  function position(e){
    const {x,y,startX,startY}=grab.current;
    const r=bag.current.getBoundingClientRect();
    return onCanvas(x+100*(e.clientX-startX)/r.width,y+100*(e.clientY-startY)/r.height);
  }
  return <section className="pin-show" aria-label="Spille sullo zaino">
    <div className="pin-bag" ref={bag}>
      {earned.map((a,i)=>{
        const held=drag?.id===a.id;
        const [x,y]=positions[a.id];
        return <button key={a.id} aria-label={a.name} aria-pressed={a.id===entry?.id}
          style={{left:(held?drag.x:x)+"%",top:(held?drag.y:y)+"%","--angle":((i*5)%13-6)+"deg"}}
          data-held={held} onFocus={()=>inspect(a)} onPointerEnter={()=>{if(!drag)inspect(a)}}
          onPointerDown={e=>{
            if(!e.isPrimary||e.button!==0)return;
            grab.current={id:a.id,x,y,startX:e.clientX,startY:e.clientY};
            inspect(a);e.currentTarget.setPointerCapture(e.pointerId);
            move({id:a.id,x,y});
          }}
          onPointerMove={e=>{if(grab.current?.id===a.id&&e.isPrimary){const [x,y]=position(e);move({id:a.id,x,y})}}}
          onPointerUp={e=>{if(grab.current?.id===a.id&&e.isPrimary){pin(a.id,position(e));grab.current=null;move(null)}}}
          onLostPointerCapture={()=>{grab.current=null;move(null)}}
          onKeyDown={e=>{
            if(!["ArrowUp","ArrowLeft","ArrowRight","ArrowDown"].includes(e.key))return;
            e.preventDefault();
            const vertical=e.key==="ArrowUp"||e.key==="ArrowDown";
            const dir=e.key==="ArrowUp"||e.key==="ArrowLeft"?-1:1;
            const delta=dir*(e.shiftKey?4:1);
            pin(a.id,onCanvas(x+(vertical?0:delta),y+(vertical?delta:0)));
          }}>
          <Asset id={"trophy-"+a.id} size="100%"/>
        </button>
      })}
    </div>
    <div className="pin-note" data-tilt="">
      {entry?<><small>{entry.secret?"SPILLA SEGRETA":"SPILLA"} · {new Date(unlocked[entry.id].unlockedAt).toLocaleDateString("it-IT")}</small>
        <Asset key={entry.id} id={"trophy-"+entry.id} size="min(17vh,155px)"/>
        <h3>{entry.name}</h3><p>{entry.desc}</p>
        <small>Trascina le spille. Usa le frecce per i ritocchi.</small>
      </>:<><h3>La prima spilla</h3><p>Completa una sfida per appuntare il tuo primo trofeo sullo zaino.</p><button onClick={goals}>Vedi le sfide</button></>}
    </div>
  </section>;
}
