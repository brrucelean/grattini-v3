import { useRef, useState } from "react";
import { assetUrl } from "../../assets/registry.js";
import { AudioEngine } from "../../audio.js";
import { fmtMoney } from "../../utils/money.js";
import { restSummary, dreamTurns } from "../../utils/inn.js";
import { CastPortrait } from "../cast/CastPortrait.jsx";
import { RadioSogno } from "./RadioSogno.jsx";
import "./inn.css";

const price = room => room.cost ? "€" + fmtMoney(room.cost) : "Gratis";

function HotelKey({ index }) {
  const foil = "inn-metal-" + index;
  return <svg className="inn-key" viewBox="0 0 114 114" aria-hidden="true">
    <defs>
      <linearGradient id={foil} x1="0" x2="1" y1="0" y2=".6">
        {["#71504d","#ffdda1","#fff3d4","#a16442","#ffd396","#684030"].map((c,i)=>
          <stop key={c} offset={i*.2} stopColor={c}/>)}
      </linearGradient>
    </defs>
    <g fill={'url(#'+foil+')'} stroke="#231825" strokeWidth="1.5">
      <path d="M56 19 92 70 88 74 92 79 105 70 101 65 96 67 95 64 101 60 97 55 92 58 65 15Z"/>
      <path d="M63 22 93 66" stroke="#ffe2b1" strokeWidth="2"/>
      <circle cx="55" cy="21" r="13"/><circle cx="55" cy="21" r="7" fill="#14152a"/>
      <path d="M48 22 76 57 77 68 48 109 40 109 11 68 12 57 40 22Z"/>
    </g>
    <path d="M44 26 74 62 44 106 14 62Z" fill="#10152d" stroke="var(--ink)" strokeWidth="2"/>
    <path d="M44 32 69 62 44 100 19 62Z" stroke="var(--ink)" fill="var(--ink)" fillOpacity=".24"/>
    <path d="M44 30 66 55 26 74 17 62Z" fill="white" opacity=".12"/>
    <text x="44" y="71" textAnchor="middle" fill="#fff5df" fontSize="27">0{index}</text>
    <path d="M44 40 C18 10 54 -4 57 19" fill="none" stroke="#ffd19e" strokeWidth="4"/>
    <circle cx="42" cy="12" r="6" fill={'url(#'+foil+')'}/>
  </svg>;
}

function rules(room) {
  if (room.isFloor) return "Recuperi 1 stato sulle unghie ferite. Escluse nere e morte.";
  if (room.kawaii) return "Manicure Kawaii ×2 anche sulle morte. Conservi i bonus più alti.";
  return "Cura fino a " + room.heals + (room.heals===1 ? " unghia" : " unghie") + ". Prima le ferite, poi le morte.";
}

export function LocandaDesk({ rooms, player, onRest, onLeave }) {
  const [index, select] = useState(() => rooms[2].cost<=player.money ? 2 : rooms[1].cost<=player.money ? 1 : 0);
  const [inside, enter] = useState(false);
  const paid = useRef(false);
  const room = rooms[index];
  const gap = room.cost - player.money;
  const risk = room.isFloor ? "50% di scontro col Ladro" : room.risk ? "25% di visita del Ladro" : null;
  const choose = i => {
    if (i !== index) AudioEngine.nailTap(i);
    select(i);
  };
  const rest = tuned => {
    if (paid.current || gap>0) return;
    paid.current = true;
    onRest(room,tuned);
  };
  const scene = assetUrl("inn-"+(index+1));
  return <section className="inn" style={{"--ink":room.color}} aria-label="Locanda">
    {inside ? <RadioSogno turns={dreamTurns(player)} scene={scene} room={room} price={price(room)} risk={risk} gap={gap}
      onBack={()=>enter(false)} onRest={rest}/> : <>
      <div className="inn-reception">
        <img className="inn-lobby" src={assetUrl("inn-0")} alt=""/>
        <div className="inn-sign">LOCANDA</div>
        <CastPortrait id="locanda" size="100%" className="inn-host"/>
        <div className="inn-quote" key={index}>«{room.quote}»</div>
      </div>
      <div className="inn-preview" aria-live="polite">
        <div className="inn-photo">
          <img key={scene} alt="" src={scene}/>
          <button className="inn-exit" onClick={onLeave}>Esci ✕</button>
          <div className="inn-title"><small>CAMERA 0{index}</small>{room.name}</div>
        </div>
        <div className="inn-info">
          <div>{rules(room)}</div>
          <b>{restSummary(player.nails,room)}{player.fever>0?" · Febbre a zero":""}</b>
          <div className="inn-line"><span className={risk?"inn-risk":""}>{risk || "Nessun furto"}<br/>
            {room.isFloor ? "Nessun sogno" : "20% di sognare"}</span>
            <button className="inn-go" disabled={gap>0} onClick={()=>enter(true)}>
              {gap>0 ? "Mancano €"+fmtMoney(gap) : "Entra · "+price(room)+" ›"}
            </button>
          </div>
        </div>
      </div>
      <div className="inn-rail">
        <div className="inn-invite">SCEGLI UNA CHIAVE</div>
        <div className="inn-keys" onKeyDown={e=>{
          if (!["ArrowLeft","ArrowRight"].includes(e.key)) return;
          e.preventDefault();
          const i = (index+(e.key==="ArrowLeft"?-1:1)+rooms.length)%rooms.length;
          choose(i);
          e.currentTarget.children[i].focus();
        }}>
          {rooms.map((r,i)=><button key={r.name} aria-pressed={i===index} style={{"--ink":r.color}}
            onClick={()=>choose(i)} data-expensive={r.cost>player.money}>
            <HotelKey index={i}/><span>{r.name}<b>{price(r)}</b></span>
          </button>)}
        </div>
      </div>
    </>}
  </section>;
}
