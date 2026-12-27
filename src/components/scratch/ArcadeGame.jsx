import {TicketFinish} from "../TicketFinish.jsx";
import {stock} from "../stock.js";
import {useRef,useState} from "react";
import {ScratchCell} from "../ScratchCell.jsx";
import {PrintMark} from "../PrintMark.jsx";
import {KBtn} from "../kit/Kit.jsx";
import {AudioEngine} from "../../audio.js";
import {CARD_SYMBOLS} from "../../data/cards.js";
import {amps,printArcade,playArcade,cashValue} from "../../utils/arcadeGames.js";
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

function Vault({s,foil,act,closed}){
  const n=s.open;
  const last=s.digits[n-1];
  const done=closed||s.amount!=null;
  const message=s.why || (!n?"Gratta la prima cifra":s.guess?"Gratta la cifra illuminata":n===2?"Incassa o rischia gli €30":"La prossima cifra sarà…");
  return <>
    <header>
      <span className="vault-dial" data-clicks={n} aria-hidden="true"/>
      <div><small>DEPOSITO NOTTURNO</small><strong>COLPO IN BANCA</strong></div>
      <b>€{s.pay}</b>
    </header>
    <div className="vault-locks">
      {[0,1,2].map(i=>{
        const active=!done && i===n && (!n||s.guess!=null);
        const shown=i<n;
        return <div key={i} data-active={active} data-open={shown} data-miss={shown&&i===n-1&&s.amount===0}>
          <div className="vault-slot">
            {shown?<b>{s.digits[i]}</b>:active?foil(i,"Cifra "+(i+1)):<i aria-label="Bloccata"/>}
          </div>
          <span>{["PARTENZA","€30","€"+s.pay][i]}</span>
        </div>
      })}
    </div>
    <div className="vault-options">
      {["up","down"].map((direction,i)=>{
        const count=i?last:9-last;
        return <button type="button" key={direction} disabled={!n||done||!count} aria-pressed={s.guess===direction}
          onClick={()=>act(direction)}>
          <span>{i?"▼ PIÙ BASSA":"▲ PIÙ ALTA"}</span>
          {n>0&&!done&&<small>{count} su 9</small>}
        </button>
      })}
    </div>
    <footer><span>{message}</span><b>0–9 · Mai due uguali di fila</b></footer>
  </>;
}

function Wheels({s,foil,act,closed}){
  const ready=s.stopped.length===3;
  const revealed=s.choice!=null, offer=ready&&s.amount==null&&!!s.pair;
  const wonReserve=revealed&&s.choice===s.spare;
  const base=s.amount!=null?"Premio base €"+s.amount:null;
  return <>
    <header><span className="arc-icon">7</span><div><small>SALA GIOCHI · TRE RULLI</small><strong>LA RUOTA</strong></div><b>{s.stopped.length} / 3</b></header>
    <div className="arc-reels">{s.reels.map((symbol,i)=>{
      const stop=s.stopped.includes(i);
      const replace=wonReserve&&symbol!==s.pair;
      return <button key={i} disabled={stop||closed} onClick={()=>act(i)} aria-label={(stop?"Fermo ":"Ferma rullo ")+(i+1)}
        data-linked={stop&&ready&&(symbol===s.pair||replace||(!revealed&&s.amount>0))}>
        <div>{stop?<PrintMark symbol={replace?s.pair:symbol} size="69%"/>:<span style={{animationDelay:-i*.135+"s"}}>
          {CARD_SYMBOLS.ruota.map(x=><i key={x}><PrintMark symbol={x} size="63%"/></i>)}</span>}</div>
        <b>{replace?"TRIS":stop?"FERMO":"FERMA"}</b>
      </button>
    })}</div>
    {offer||revealed ? <div className="arc-reserves" data-miss={revealed&&!wonReserve}>{[0,1,2].map(i=>{
      const picked=s.choice===i;
      return <div key={i} className="arc-silver" data-selected={revealed?picked:undefined}>
        {revealed?<b aria-label={picked?"La tua riserva":"Non scelta"}>{i===s.spare?"TRIS":"×"}</b>:
          foil(i,"Riserva "+(i+1)+" · rischi €20")}
      </div>
    })}</div>:<div className="arc-legend">
      {ready?s.why:<><span>COPPIA <b>€20</b></span><span>TRIS <b>€45 – 75</b></span></>}
    </div>}
    <footer aria-live="polite">
      <span>{offer?"Gratta una sola riserva":revealed?s.why:ready?"Rulli fermi":"Ferma i tre rulli"}</span>
      <b>{base||(offer?"1 su 3 per €60":"Tre diversi · €0")}</b>
    </footer>
  </>;
}

export function ArcadeGame({card,closed,tool,block,blocked,ambidestri,wear,win,lose,leave,onItem}){
  const [s,set]=useState(()=>card.arcade||printArcade(card));
  const live=useRef(s);
  const act=i=>{
    if(closed||live.current!==s)return;
    if(blocked && i!=="take")return block();
    const t=playArcade(s,i);
    if(t===s)return;
    set(t);live.current=t;
    if(Number.isInteger(i)){
      wear(false);
      if(card.find?.i===i && s.stopped?.length!==3)onItem?.(card.find.itemId);
      if(s.digits&&t.open>1&&t.amount!==0)AudioEngine.clink(.75);
      else AudioEngine.itemTap();
    }
    if(i==="up"||i==="down")AudioEngine.cardTap();
    if(t.amount>0)win(t.amount,t.why);
    else if(t.amount===0)lose(t.why);
  };
  const foil=(i,label,hold=false)=><ScratchCell printSkin fill idx={i} cell={{scratched:false}} onScratch={act}
    scratchLabel={"Gratta · "+label} toolId={tool?.id} blocked={blocked||hold} onBlockedAttempt={hold?undefined:block} finished={hold||closed} ambidestri={ambidestri}/>;
  const grab=cashValue(s);
  return <>
    <div className="st-stage"><div data-tilt="" data-foil={stock(card).grade} className={"arc-board arc-"+card.id}>
      <TicketFinish card={card}/>
      {s.fuses?<Power {...{s,foil,tool}}/>:s.digits?<Vault {...{s,foil,act,closed}}/>:<Wheels {...{s,foil,act,closed}}/>}
    </div></div>
    {!closed&&<div className="st-dock">
      <div className="st-progress" role="status">{blocked?"Scegli un grattatore":s.fuses?"Gratta nella colonna 0"+(s.picks.length+1):s.digits?(grab?"€30 disponibili":s.open?"Prima scelta · €30":"Due scatti per aprirla"):grab?"Se sbagli perdi i €20":"Scegli l’ordine"}</div>
      {!((s.digits||s.reels)&&grab)&&<KBtn size="small" kind="dark" onClick={leave}>Lascia</KBtn>}
      {grab>0&&<KBtn onClick={()=>act("take")}>Incassa €{grab}</KBtn>}
    </div>}
  </>;
}
