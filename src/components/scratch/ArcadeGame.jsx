import {useEffect,useRef,useState} from "react";
import {ScratchCell} from "../ScratchCell.jsx";
import {PrintMark} from "../PrintMark.jsx";
import {KBtn} from "../kit/Kit.jsx";
import {AudioEngine} from "../../audio.js";
import {CARD_SYMBOLS} from "../../data/cards.js";
import {amps,printArcade,playArcade,coverMismatch,cashValue} from "../../utils/arcadeGames.js";
import "./arcade.css";

function Power({s,foil,tool}){
  const gap=s.target-s.total;
  return <>
    <header><span className="arc-icon">ϟ</span><div><small>OFFICINA · TURNO DI NOTTE</small><strong>LAVORO</strong></div><b>{s.total} / {s.target} A</b></header>
    <div className="amp-strip">{Array.from({length:s.target},(_,i)=><i key={i} data-lit={i<s.total}/>)}</div>
    <div className="fuse-box">{[0,1,2].map(col=>{
      const active=col===s.picks.length&&s.amount==null;
      return <div key={col} data-active={active}>
        <b>{["01 · AVVIO","02 · CARICO","03 · SPUNTO"][col]}</b>
        {amps.map((v,row)=>{
          const i=col*3+row,hit=s.picks.includes(i);
          const range=tool?.effect==="revealPath"&&row===1?s.fuses[i]:v+"–"+(v+2);
          return <div className="fuse" key={i} data-hit={hit}>
            <span>{range} A</span>
            <div className="arc-silver">{hit?<b className="k-pop">+{s.fuses[i]}</b>:active?foil(i,"Fusibile "+range+" ampere"): <i/>}</div>
          </div>
        })}
      </div>
    })}</div>
    <footer><span>{s.why||"Mancano "+gap+" A"}</span><b>−2 A €14　−1 A €25　ESATTO €{s.pay}</b></footer>
  </>;
}

const tileNames=["Sole","Bambù","Luna","Fiori","Monete","Porta"];
function Face({id}){
  const mark=[
    <><circle r="13" fill="#db423f"/><circle r="18" strokeDasharray="3 4"/></>,
    [-10,0,10].map(x=><path key={x} d="M0 -16V16M-3 -8H3M-3 6H3" transform={'translate('+x+' 0) rotate(12)'} strokeWidth="4"/>),
    <path d="M6 -16A17 17 0 1 0 16 7Q-5 8 6 -16Z" fill="#3972aa"/>,
    [0,60,120].map(a=><ellipse key={a} rx="6" ry="17" transform={'rotate('+a+')'} stroke="#ce3953"/>),
    [[0,-10],[-10,9],[10,9]].map(([x,y])=><circle key={x} cx={x} cy={y} r="7" strokeWidth="4"/>),
    <path stroke="#b62931" strokeWidth="4" d="M-19 -14Q0 -10 19 -14 M-16 -5H16M-10 -12L-11 17M10 -12L11 17M0 -12V-5"/>
  ][id];
  return <svg role="img" aria-label={tileNames[id]} viewBox="-23 -23 46 46" fill="none" stroke="#14685f" strokeWidth="2.6">{mark}</svg>;
}
function Pairs({s,foil,act,closed}){
  const hold=s.up.length===2;
  return <>
    <header><span className="arc-icon"><Face id={5}/></span><div><small>QUARTIERE CINESE</small><strong>IL MAHJONG</strong></div>
      <b>{s.pairs.length/2} / 6</b></header>
    <div className="arc-tiles">{s.faces.map((v,i)=>{
      const up=s.up.includes(i),matched=s.pairs.includes(i);
      return <div className="arc-tile" key={i} data-pair={matched} data-wrong={up&&hold}>
        {matched||up?<Face id={v}/>:s.seen.includes(i)?
           <button aria-label={"Rigira tessera "+(i+1)} disabled={hold||closed} onClick={()=>act(i)}>✦</button>:
           foil(i,"Tessera "+(i+1),hold)}
      </div>
    })}</div>
    <footer><span>Errori {s.errors}/4</span><b>{s.why||(hold?"Ricorda la posizione":s.up.length?"Trova la gemella":"Sei coppie · €"+s.pay)}</b></footer>
  </>;
}

function Wheels({s,foil,act,closed}){
  const ready=s.stopped.length===3;
  return <>
    <header><span className="arc-icon">7</span><div><small>SALA GIOCHI · TRE RULLI</small><strong>LA RUOTA</strong></div><b>{s.stopped.length} / 3</b></header>
    <div className="arc-reels">{s.reels.map((symbol,i)=>{
      const stop=s.stopped.includes(i);
      return <button key={i} disabled={stop||closed} onClick={()=>act(i)} aria-label={(stop?"Fermo ":"Ferma rullo ")+(i+1)}
        data-linked={stop&&ready&&symbol===s.pair}>
        <div>{stop?<PrintMark symbol={symbol} size="69%"/>:<span style={{animationDelay:-i*.135+"s"}}>
          {CARD_SYMBOLS.ruota.map(x=><i key={x}><PrintMark symbol={x} size="63%"/></i>)}</span>}</div>
        <b>{stop?"FERMO":"FERMA"}</b>
      </button>
    })}</div>
    <div className="arc-reserves">{[0,1,2].map(i=><div key={i} className="arc-silver">
      {s.choice===i?<b>{s.amount?"€"+s.amount:"×"}</b>:ready&&!closed?foil(i,"Riserva "+(i+1)):"RISERVA "+(i+1)}
    </div>)}</div>
    <footer><span>{s.why||(ready?"Gratta una riserva":"Ferma i tre rulli")}</span><b>{ready&&!closed?"1 su 3 · €"+s.pay:"Coppia €20 · Tris fino a €75"}</b></footer>
  </>;
}

export function ArcadeGame({card,closed,tool,block,blocked,ambidestri,wear,win,lose,leave,onItem}){
  const [s,set]=useState(()=>card.arcade||printArcade(card));
  const live=useRef(s);
  useEffect(()=>{
    if(s.up?.length!==2||closed)return;
    const id=setTimeout(()=>{live.current=coverMismatch(s);set(live.current)},1250);
    return ()=>clearTimeout(id);
  },[s,closed]);
  const act=i=>{
    if(closed||live.current!==s)return;
    if(blocked && i!=="take")return block();
    const t=playArcade(s,i);
    if(t===s)return;
    set(t);live.current=t;
    if(i!=="take"){
      if(!s.seen?.includes(i))wear(false);
      if(card.find?.i===i && !s.seen?.includes(i) && s.stopped?.length!==3)onItem?.(card.find.itemId);
      if(s.pairs&&t.pairs.length>s.pairs.length)AudioEngine.clink(.75);
      else AudioEngine.itemTap();
    }
    if(t.amount>0)win(t.amount,t.why);
    else if(t.amount===0)lose(t.why);
  };
  const foil=(i,label,hold=false)=><ScratchCell printSkin fill idx={i} cell={{scratched:false}} onScratch={act}
    scratchLabel={"Gratta · "+label} toolId={tool?.id} blocked={blocked||hold} onBlockedAttempt={hold?undefined:block} finished={hold||closed} ambidestri={ambidestri}/>;
  const grab=cashValue(s);
  return <>
    <div className="st-stage"><div className={"arc-board arc-"+card.id}>
      {s.fuses?<Power {...{s,foil,tool}}/>:s.faces?<Pairs {...{s,foil,act,closed}}/>:<Wheels {...{s,foil,act,closed}}/>}
    </div></div>
    {!closed&&<div className="st-dock">
      <div className="st-progress" role="status">{blocked?"Scegli un grattatore":s.fuses?"Gratta nella colonna 0"+(s.picks.length+1):s.faces?"3 coppie €16 · 4 €24 · 5 €30":grab?"Incassa o rischia la coppia":s.stopped.length===3?"Un tentativo":"Scegli l’ordine"}</div>
      <KBtn size="small" kind="dark" onClick={leave}>Lascia</KBtn>
      {grab>0&&<KBtn onClick={()=>act("take")}>Incassa €{grab}</KBtn>}
    </div>}
  </>;
}
