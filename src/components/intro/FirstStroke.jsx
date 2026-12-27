import {useId} from "react";
import {ScratchFinger} from "../shell/FingerCursor.jsx";
import {Asset} from "../Asset.jsx";
import "./firstStroke.css";

// La lamina si apre sullo stesso tracciato che percorre la punta.
// Questa è una dimostrazione, non tocca inventario, usura o premi.
const path="M17 25 L105 13 L14 45 L109 28 L21 60 L105 50";
export function FirstStroke({equipped,calm,onToggle}){
  const id=useId().replace(/:/g,"");
  return <div className="first-stroke" data-calm={calm} data-tool={equipped}>
    <div className="sample-slot" aria-hidden="true" key={String(equipped)}>
      <svg width="124" height="74" viewBox="0 0 124 74">
        <defs>
          <mask id={id+"cut"}>
            <rect width="124" height="74" fill="white"/>
            <path className="sample-cut" d={path} fill="none" stroke="black" strokeWidth="26" strokeLinecap="round" strokeLinejoin="round" pathLength="100"/>
          </mask>
          <linearGradient id={id+"foil"} x2="1" y2=".42">
            <stop stopColor="#7e7abc"/><stop offset=".37" stopColor="#cec6ff"/><stop offset=".38" stopColor="#f4f4f8"/>
            <stop offset=".48" stopColor="#eeedf2"/><stop offset=".49" stopColor="#ffc7ea"/><stop offset="1" stopColor="#6581c5"/>
          </linearGradient>
        </defs>
        <rect width="124" height="74" fill="#191840"/>
        <path fill="#ecacff" stroke="#878afa" strokeWidth="4" d="M62 9L70 26 89 29 75 43 79 62 62 53 45 62 49 43 35 29 54 26Z"/>
        <path fill="#fff7ff" d="M62 16L66 33H48L57 31Z"/>
        <g mask={"url(#"+id+"cut)"}>
          <rect width="124" height="74" fill={"url(#"+id+"foil)"}/>
          <path fill="#4a5470" d="M62 17L68 31 80 37 68 42 62 56 56 42 44 37 56 31Z"/>
        </g>
      </svg>
      <span className="sample-tip" style={{offsetPath:'path("'+path+'")'}}>
        {equipped?<Asset id="item-bottone" size={40}/>:<ScratchFinger nail={{state:"sana"}}/>}
      </span>
    </div>
    <div className="stroke-copy">
      <strong>Trascina per grattare</strong>
      <span>{equipped?"Attivo · 1 uso, anche se perdi":"Il Bottone evita l’usura per 1 biglietto."}</span>
      <button type="button" className="stroke-grip" aria-pressed={equipped} onClick={onToggle}>
        <Asset id="item-bottone" size={25}/>{equipped?"Posa il Bottone":"Usa il Bottone"}
      </button>
    </div>
  </div>
}
