import {Mask, Tooth} from "./DragonArt.jsx";
import {TicketFinish} from "../TicketFinish.jsx";
import {stock} from "../stock.js";
import { Asset } from "../Asset.jsx";
import {useEffect,useRef,useState} from "react";
import {AudioEngine} from "../../audio.js";
import {toothMark,uvLeft,uvTwin,checkNote,bite,dragonTeeth,mintNotes,offerings} from "../../utils/nightGames.js";
import {ScratchCell} from "../ScratchCell.jsx";
import {KBtn} from "../kit/Kit.jsx";
import "./night.css";

export function Pact({player,onChoose}) {
  const available=offerings(player);
  const [offer,choose]=useState(0);
  const cost=available.slice(0,offer);
  return <div className="pact97" data-tilt="">
    <TicketFinish card={{id:"maledetto"}}/>
    <div className="sigil97">Ⅲ</div>
    <small>ATTO N. 009 · IRREVOCABILE</small>
    <h2>Il patto di sangue</h2>
    <p>Quanto vale un’unghia? Se firmi, la perdi subito.<br/>Anche se il biglietto non paga.</p>
    <div>{[0,1,2].map(n=><button key={n} disabled={n>available.length} aria-pressed={n===offer} onClick={()=>choose(n)}>
      <b>×{n+1}</b>{["Nessun sacrificio","1 unghia","2 unghie"][n]}</button>)}</div>
    <p>{!offer?"Tieni tutte le unghie.":cost.length===offer?"Perderai "+(offer===1?"l’unghia del dito ":"le unghie delle dita ")+cost.map(i=>i+1).join(" e ")+".":"Scegli un’altra offerta."}</p>
    <KBtn kind={offer?"red":"primary"} disabled={cost.length!==offer} onClick={()=>onChoose(cost)}>{offer?"Firma col sangue":"Gioca senza sacrifici"}</KBtn>
  </div>;
}

function Note({cell,twin,chosen,onPick,onCheck,remaining,closed}) {
  const timer=useRef(null);
  const [lit,light]=useState(false);
  const cancel=()=>{clearTimeout(timer.current);light(false)};
  useEffect(()=>()=>clearTimeout(timer.current),[]);
  const start=()=>{
    onPick();
    if(cell.checked || !remaining || closed || lit) return;
    light(true);
    timer.current=setTimeout(()=>{light(false);onCheck()},620);
  };
  return <button className="voucher97" data-twin={twin} data-echo={!!cell.echo} data-lit={lit} aria-pressed={chosen} disabled={closed||cell.offset}
    onClick={onPick} onPointerDown={e=>{if(e.button===0){e.currentTarget.setPointerCapture(e.pointerId);start()}}}
    onKeyDown={e=>{if(!e.repeat && ["Enter","Space"].includes(e.code)){e.preventDefault();start()}}}
    onKeyUp={cancel} onPointerUp={cancel} onLostPointerCapture={cancel} onPointerCancel={cancel} onBlur={cancel}
    data-stamp={cell.offset?"ba":cell.checked ? cell.real?"ok":"no":""}>
    <strong style={{transform:cell.offset?"rotate(-4deg)":""}}>€{cell.amount.toLocaleString("it-IT")}</strong>
    <small>{cell.checked?(cell.real?"◆ AUTENTICO ":"✕ FALSO ")+cell.serial:lit?"IN VERIFICA":cell.offset?"BA · FALSO":"SERIE ••"}</small>
  </button>;
}

// Il calore si diffonde dal primo contatto. Le coordinate restano locali al
// dente e il movimento del puntatore non provoca render della griglia.
function warmMetal(e){
  const el=e.currentTarget, r=el.getBoundingClientRect();
  el.style.setProperty("--contact-x",((e.clientX-r.left)*100/r.width)+"%");
  el.style.setProperty("--contact-y",((e.clientY-r.top)*100/r.height)+"%");
  AudioEngine.ember();
}

export function NightGame({pair,card,dragon,closed,tool,relics,wear,block,blocked,ambidestri,onItem,shield,damage,onTooth,win,lose,leave}) {
  const [tiles,setTiles]=useState(()=>{
    const all=dragon ? dragonTeeth(card,relics.includes("trapToJolly")) : mintNotes(card);
    if(dragon && tool?.effect==="revealPath") all.filter(t=>t.kind==="gold").slice(0,2).forEach(t=>{t.scratched=true});
    return all;
  });
  const [pot,setPot]=useState(()=>tiles.filter(t=>t.scratched).reduce((s,t)=>bite(s,t),{gold:0,ruby:false,loot:0,heat:0}));
  const [selected,select]=useState(-1);
  const [line,say]=useState("");
  const [stamp,stampIt]=useState("");
  const done=useRef(false);
  const remaining=uvLeft(tiles);
  const twin=uvTwin(tiles,selected,pair);
  const ice=pair==="tempra"&&pot.heat===1&&tiles.some(t=>t.smoke&&!t.scratched);
  // Carta carbone può trovare l’AB sulla cifra opposta. Fissa subito
  // il titolo incassabile, anche se il giocatore continua a grattare.
  const verified=dragon?-1:tiles.findIndex(t=>t.checked&&t.real);
  const active=verified>=0?verified:selected;
  const chosen=tiles[active];
  const hot=pot.heat===1 && !closed;
  useEffect(()=>{
    if(!hot) return;
    AudioEngine.hush(true);
    AudioEngine.breath();
    const id=setInterval(()=>AudioEngine.breath(),1650);
    return ()=>{clearInterval(id);AudioEngine.hush(false)};
  },[hot]);
  const settle=(amount,reason)=>{
    if(done.current || closed) return;
    done.current=true;
    if(amount>0) win(amount);
    else lose(reason);
  };
  const verify=i=>{
    if(closed || done.current) return;
    setTiles(prev=>checkNote(prev,i,pair));
    AudioEngine.click();
  };
  const reveal=i=>{
    if(closed || done.current || tiles[i].scratched) return;
    if(blocked) return block();
    const next=tiles.slice();
    const extra=next.flatMap((t,j)=>j!==i&&!t.scratched&&!t.isItem?[j]:[]);
    const rows=[i];
    if(tool?.effect==="doubleCell" && extra.length && !next[i].isItem) rows.push(extra[Math.floor(Math.random()*extra.length)]);
    let state=pot;
    const logs=[];
    for(const j of rows) {
      const cooled=toothMark(next[j],state.heat,pair)==="ice";
      const t=next[j]={...next[j],scratched:true,...(cooled?{kind:"incense",cooled:true}:{})};
      if(t.isItem) {onItem?.(t.itemId);wear(true,true);continue}
      const fire=t.kind==="fire";
      wear(fire,false);
      if(!dragon){
        if(!t.offset && verified<0) select(j);
        continue;
      }
      const safe=fire && shield(1)===0;
      state=bite(state,t,safe);
      logs.push(cooled?"Tempra · fuoco spento":safe?"Fuoco parato":({gold:"Oro +€"+t.amount,ruby:"Rubino ×2",fire:"Fuoco!",incense:"Incenso"})[t.kind]);
      if(state.heat===2) {
        damage?.();AudioEngine.snapJaw();
        settle(0,"Il drago si è svegliato. Bottino perso.");
        break;
      }
    }
    setTiles(next);
    if(dragon) {
      if(state.gold>pot.gold || (!pot.ruby && state.ruby)) AudioEngine.paperNote(state.ruby?5:2);
      setPot(state);say(logs.join(" · "));
      if(state.heat<2 && next.every(t=>t.scratched)) {
        onTooth();say("Dente d’oro · Prima grattata gratis sui prossimi biglietti");
        settle(state.loot);
      }
    }
  };
  const collect=()=>{
    if(dragon) return settle(pot.loot);
    if(!chosen || chosen.offset || (chosen.checked&&!chosen.real) || done.current) return;
    stampIt(chosen.real?"AUTENTICO":"FALSO");
    AudioEngine.stamp();
    settle(chosen.real?chosen.amount:0,"Titolo falso. Incasso rifiutato.");
  };
  const follow=e=>{
    const r=e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--dx",((e.clientX-r.left)/r.width-.5)*25+"px");
    e.currentTarget.style.setProperty("--dy",((e.clientY-r.top)/r.height-.5)*14+"px");
  };
  const bankHint=verified>=0?(chosen.echo?"Carta carbone · AB trovato di fronte":"Autentico · Incassa il titolo")
    :!remaining?"UV esauriti · Puoi rischiare su una cifra"
    :chosen?.checked?"Falso · Scegli un’altra cifra"
    :twin>=0?"Tieni premuto · 2 cifre per 1 verifica"
    :!chosen?"Gratta una cifra · I BA sono già scartati"
    :pair==="carbone"&&remaining===3&&!tiles[8-selected]?.scratched?"Gratta anche la cifra opposta"
    :"Tieni premuta la cifra per verificarla";
  const missing=tiles.filter(t=>!t.scratched).length;
  return <>
    <div className="st-stage">
      <div data-tilt="" data-foil={stock(card).grade} className={"night97 "+(dragon?"dragon97":"bank97")} data-heat={pot.heat} onPointerMove={dragon?follow:undefined}>
      <TicketFinish card={card}/>
        {dragon?<><Mask/><div className="throat97"/><div className="jaw97"/>
          <div className="danger97">BOCCA DEL DRAGO</div>
          <div className="temp97" data-ice={ice&&!closed}>{ice&&!closed?"TEMPRA PRONTA":pot.heat===2?"SVEGLIO":hot?"UN ALTRO FUOCO E SI SVEGLIA":closed?"AL SICURO":"DORME"} · {pot.heat}/2</div>
        </>:<>
          <div className="mint97">IL FINTO MILIONARIO <small>BUONO AL PORTATORE</small></div>
          <div className="uv97" role="status" aria-label={remaining+" verifiche UV rimaste su 3"}>
            <small>LAMPADA UV</small>
            <b>{remaining} <i>/ 3</i></b>
            <span>{remaining===1?"VERIFICA":"VERIFICHE"}<br/>{remaining===1?"RIMASTA":"RIMASTE"}</span>
            <div aria-hidden>{[0,1,2].map(n=><i key={n} data-on={n<remaining}/>)}</div>
            <small>{remaining?"AB = VERO":"ESAURITA"}</small>
          </div>
        </>}
        <div className="teeth97">{tiles.map((t,i)=><div className="tile97" key={i} data-mark={closed?null:toothMark(t,pot.heat,pair)} onPointerEnter={!closed&&t.smoke&&!t.scratched?warmMetal:undefined}>
          {!t.scratched?<ScratchCell ember={toothMark(t,pot.heat,pair)} cell={t} idx={i} onScratch={reveal} blocked={blocked} onBlockedAttempt={block}
            finished={closed} ambidestri={ambidestri} toolId={tool?.id} fill printSkin/>:
            t.isItem?<Asset id={`item-${t.itemId}`} emoji={t.symbol} alt={t.symbol} size="60%"/>:dragon?<Tooth tile={t}/>:
              <Note twin={twin===i} cell={t} chosen={active===i} closed={closed||verified>=0} remaining={remaining} onPick={()=>select(i)} onCheck={()=>verify(i)}/>}
        </div>)}</div>
        <div className="ticker97" aria-live="polite">{dragon && pot.heat===2 ? <><span>BOCCA CHIUSA · BOTTINO PERSO</span><b>€0</b></> : dragon?<><span key={line} className="k-pop">{line||"Gratta un dente"}</span><b>€{pot.gold}{pot.ruby?" × 2":""}</b></>:
          <><b>UV {remaining}/3</b><span>{closed?"UFFICIO CAMBI · SPORTELLO B":bankHint}</span></>}</div>
        {stamp&&<div className="stamp97" data-real={chosen?.real}>{stamp}</div>}
      </div>
    </div>
    {!closed&&<div className="st-dock"><div className="st-progress">{dragon?"Denti rimasti":"Titoli coperti"} · {missing}</div>
      <KBtn size="small" kind="dark" onClick={leave}>Lascia</KBtn>
      <KBtn disabled={dragon?!pot.loot:!chosen || (chosen.checked&&!chosen.real)} onClick={collect}>{dragon?"Incassa €"+pot.loot:chosen?.checked&&!chosen.real?"Titolo falso":chosen?"Incassa €"+chosen.amount.toLocaleString("it-IT"):"Scegli un titolo"}</KBtn>
    </div>}
  </>;
}
