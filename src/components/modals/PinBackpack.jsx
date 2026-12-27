import {useRef,useState} from "react";
import {getStored,setStored,STORAGE_KEYS} from "../../utils/storage.js";
import {Asset} from "../Asset.jsx";
import "./pins.css";

const slots=[5,4,5,4].flatMap((n,row)=>Array.from({length:n},(_,i)=>[50+(i-(n-1)/2)*16,39+row*15]));
function layout(earned){
  const saved=getStored(STORAGE_KEYS.trophyPins,{});
  const free=new Set(slots.map((_,i)=>i));
  const order={};
  for(const {id} of earned)if(free.delete(saved?.[id]))order[id]=saved[id];
  for(const {id} of earned)if(order[id]==null){
    const i=free.has(7)?7:free.values().next().value;
    order[id]=i; free.delete(i);
  }
  return order;
}

export function PinBackpack({earned,unlocked,goals}){
  const [positions,setPositions]=useState(()=>layout(earned));
  const [entry,inspect]=useState(earned[0]);
  const [drag,move]=useState(null);
  const bag=useRef(null);
  function pin(id,to){
    if(!slots[to]||positions[id]===to)return;
    const displaced=earned.find(a=>positions[a.id]===to);
    const next={...positions,[id]:to};
    if(displaced)next[displaced.id]=positions[id];
    setPositions(next); setStored(STORAGE_KEYS.trophyPins,next);
  }
  function position(e){
    const r=bag.current.getBoundingClientRect();
    const x=Math.min(82,Math.max(18,100*(e.clientX-r.left)/r.width));
    const y=Math.min(84,Math.max(39,100*(e.clientY-r.top)/r.height));
    const distances=slots.map(([a,b])=>(a-x)**2+(b-y)**2);
    return {x,y,to:distances.indexOf(Math.min(...distances))};
  }
  return <section className="pin-show" aria-label="Spille sullo zaino">
    <div className="pin-bag" ref={bag}>
      {earned.map(a=>{
        const i=positions[a.id], held=drag?.id===a.id;
        const [x,y]=slots[i];
        return <button key={a.id} aria-label={a.name} aria-pressed={a.id===entry?.id}
          style={{left:(held?drag.x:x)+"%",top:(held?drag.y:y)+"%","--angle":((i*5)%13-6)+"deg"}}
          data-held={held} onFocus={()=>inspect(a)} onPointerEnter={()=>{if(!drag)inspect(a)}}
          onPointerDown={e=>{
            if(!e.isPrimary||e.button!==0)return;
            inspect(a);e.currentTarget.setPointerCapture(e.pointerId);
            move({id:a.id,x,y});
          }}
          onPointerMove={e=>{if(held&&e.currentTarget.hasPointerCapture(e.pointerId))move({id:a.id,...position(e)})}}
          onPointerUp={e=>{if(held&&e.isPrimary){pin(a.id,position(e).to);move(null)}}}
          onLostPointerCapture={()=>move(null)}
          onKeyDown={e=>{
            if(!["ArrowUp","ArrowLeft","ArrowRight","ArrowDown"].includes(e.key))return;
            e.preventDefault();
            const vertical=e.key==="ArrowUp"||e.key==="ArrowDown";
            const dir=e.key==="ArrowUp"||e.key==="ArrowLeft"?-1:1;
            const to=slots.findIndex(([a,b])=>vertical?b===y+dir*15 && Math.abs(a-x)===8:a===x+dir*16 && b===y);
            pin(a.id,to);
          }}>
          <Asset id={"trophy-"+a.id} size="100%"/>
        </button>
      })}
    </div>
    <div className="pin-note" data-tilt="">
      {entry?<><small>{entry.secret?"SPILLA SEGRETA":"SPILLA"} · {new Date(unlocked[entry.id].unlockedAt).toLocaleDateString("it-IT")}</small>
        <Asset key={entry.id} id={"trophy-"+entry.id} size="min(17vh,155px)"/>
        <h3>{entry.name}</h3><p>{entry.desc}</p>
        <small>Trascina le spille sulla tela per spostarle.</small>
      </>:<><h3>La prima spilla</h3><p>Completa una sfida per appuntare il tuo primo trofeo sullo zaino.</p><button onClick={goals}>Vedi le sfide</button></>}
    </div>
  </section>;
}
