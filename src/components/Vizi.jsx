import {useLayoutEffect,useRef} from "react";
import {Asset} from "./Asset.jsx";
import {viceHint} from "../utils/viceHints.js";
import "./Vizi.css";

// Due matrici speculari, come sul retro di un mazzo di carte da bar.
function Frontispiece({art,moon}){
  return <span className="viz-incisione" aria-hidden="true">
    <svg viewBox="0 0 300 160" fill="none" stroke="currentColor">
      {[1,-1].map(side=><g key={side} transform={side<0?"translate(300 0) scale(-1 1)":undefined}>
        <path d="M5 10H67L84 27H98M5 15H65L80 30H90M5 150H67L84 133H98M5 145H65L80 130H90"/>
        <path d="M14 30V56L38 80L14 104V130M20 30V53L47 80L20 107V130M41 37Q65 39 75 55Q48 58 41 37ZM41 123Q65 121 75 105Q48 102 41 123Z"/>
        <path fill="currentColor" stroke="none" d="M12 80L19 77L23 67L27 77L34 80L27 83L23 93L19 83ZM59 80L65 74L71 80L65 86Z"/>
        <circle cx="31" cy="27" r="3"/><circle cx="31" cy="133" r="3"/>
      </g>)}
      <g transform="translate(150 80)">
        {Array.from({length:48},(_,i)=><path key={i} d={i%2?"M0 -59V-70":"M-2 -60L0 -79L2 -60Z"} transform={"rotate("+i*7.5+")"} fill="currentColor"/>)}
        <circle r="57" strokeWidth="2"/><circle r="52" strokeDasharray="1 3" strokeWidth="3"/>
      </g>
      {moon?<path fill="currentColor" d="M118 36A52 52 0 0 0 174 128A57 57 0 0 1 118 36Z"/>:
        <circle cx="150" cy="80" r="45" opacity=".65"/>}
    </svg>
    <Asset id={art} emoji="♦" size="1em"/>
  </span>;
}

export function Vizi({offers,onPick,player,second=false,legacy=false}){
  const dialog=useRef(null),title=useRef(null),resolved=useRef(false);
  useLayoutEffect(()=>{
    const box=dialog.current;
    resolved.current=false;
    box.showModal();
    title.current.focus({preventScroll:true});
    return ()=>box.close();
  },[second]);
  const choose=id=>{
    if(resolved.current)return;
    resolved.current=true;
    onPick(id);
  };
  return <dialog className="viz-negozio" ref={dialog} aria-labelledby="viz-title" aria-describedby="viz-rule"
    onCancel={e=>{e.preventDefault();choose(null)}}
    onKeyDown={e=>{e.stopPropagation();if(e.repeat)e.preventDefault()}}>
    <header>
      <span>{legacy?"Ultimo boss":"Dopo il boss"}</span>
      <h2 tabIndex={-1} ref={title} id="viz-title">{legacy?"Un vizio in eredità":second?"Un altro vizio":"Scegli il tuo vizio"}</h2>
      <p id="viz-rule">{legacy?"Lo ritrovi dopo Carmelo nella prossima partita.":second?"Si somma ai tuoi vizi fino a fine partita.":"Scegline uno. Dura fino a fine partita."}</p>
    </header>
    <div className="viz-stesa">
      {offers.map((offer,i)=><button type="button" className="viz-carta" key={offer.id} onClick={()=>choose(offer.id)}
        aria-labelledby={"viz-label-"+i} aria-describedby={"viz-desc-"+i+" viz-hint-"+i}>
        <Frontispiece art={offer.art} moon={!!i}/>
        <strong id={"viz-label-"+i}>{offer.name}</strong>
        <span className="viz-voce" id={"viz-desc-"+i}>{offer.desc}</span>
        <span className="viz-hint" id={"viz-hint-"+i}>{viceHint(offer,legacy?null:player)}</span>
        <span className="viz-firma" aria-hidden="true">Lo prendo</span>
      </button>)}
    </div>
    <button className="viz-passo" type="button" onClick={()=>choose(null)}>{offers.length===2?"Rifiuto entrambi":"Passo"}</button>
  </dialog>;
}
