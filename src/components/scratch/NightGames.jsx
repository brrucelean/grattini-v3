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

const glyphs={
  fire:<path fill="#eb4623" d="M22 1Q30 12 27 16L33 12Q42 35 21 38Q0 37 8 15L13 19Z M18 32L22 23L26 32Z"/>,
  gold:<path fill="#f3b325" d="M3 26L12 12H32L38 26L31 31H3ZM4 26H30L33 14M30 26L31 31"/>,
  ruby:<path fill="#d1214a" d="M3 15L11 6H29L37 15L20 35ZM3 15H37M20 35L13 15L20 6L27 15Z"/>,
  incense:<><path fill="#36997b" d="M5 22H35L28 32H12ZM10 34H30"/><path fill="none" d="M20 21C9 10 29 14 20 2M29 19Q25 16 31 11M11 19L6 10"/></>
};
// Il calore si diffonde dal primo contatto. Le coordinate restano locali al
// dente e il movimento del puntatore non provoca render della griglia.
function warmMetal(e){
  const el=e.currentTarget, r=el.getBoundingClientRect();
  el.style.setProperty("--contact-x",((e.clientX-r.left)*100/r.width)+"%");
  el.style.setProperty("--contact-y",((e.clientY-r.top)*100/r.height)+"%");
  AudioEngine.ember();
}

function Tooth({tile}) {
  if(tile.cooled)return <div className="tooth97 cooled k-pop"><svg viewBox="0 0 40 40"><path fill="none" stroke="currentColor" strokeWidth="4" d="M20 3V37M5 11L35 29M5 29L35 11M13 7L20 13L27 7M13 33L20 27L27 33"/></svg>−1 fuoco</div>;
  return <div className="tooth97 k-pop"><svg viewBox="0 0 40 40" stroke="#48172c" strokeWidth="2.4">{glyphs[tile.kind]}</svg>
    {({fire:"Fuoco",incense:"Incenso",ruby:"×2",gold:"+€"+tile.amount})[tile.kind]}</div>;
}
function Mask() {
  return <svg className="mask97" viewBox="0 0 640 165" preserveAspectRatio="none" aria-hidden>
    <defs><linearGradient id="brass97" x2="0" y2="1"><stop stopColor="#fff58b"/><stop offset=".5" stopColor="#ec9420"/><stop offset="1" stopColor="#8c310e"/></linearGradient></defs>
    {[0,1].map(n=><g key={n} transform={n?"translate(640 0) scale(-1 1)":""} stroke="#3b0d12" strokeWidth="4" strokeLinejoin="round">
      <path fill="url(#brass97)" d="M319 162L239 142 154 141 97 158 115 131 32 145 79 112 9 71 123 90 49 14 167 60 217 49 322 92"/>
      <path fill="#c96615" d="M320 123L248 132 182 67 255 83 277 42 323 63"/>
      <path fill="#e99729" d="M253 79L249 45 226 13 256 23 250 0 279 17 290 58Z"/>
      <path fill="none" stroke="#ffdf77" strokeWidth="3" d="M126 69L68 29 99 60M90 105L56 98 97 112M125 126L90 135 126 116M208 52L254 69 227 24M240 24L260 36 275 59"/>
      <path fill="#260c1c" d="M123 76Q193 66 263 120Q147 152 123 76Z"/>
      <g className="lid97"><ellipse fill="#ffef80" cx="191" cy="106" rx="33" ry="25"/><g className="iris97"><path fill="#281222" d="M191 82Q174 108 191 131Q208 108 191 82Z"/><circle fill="#fff" stroke="none" cx="182" cy="99" r="5"/></g></g>
      <path fill="url(#brass97)" d="M276 119Q158 49 105 76L146 55 115 38 209 54 190 21 270 72Z"/>
      <path fill="none" stroke="#ffe087" d="M129 117L84 112 99 105 34 85M139 135L174 129 118 150M182 66L209 74 226 70 263 102"/>
      <path fill="url(#brass97)" d="M321 164L222 150Q235 119 269 125L296 87 322 105"/>
      <path d="M263 124Q210 115 148 142T40 121Q39 100 59 115Q70 126 46 122" fill="none" stroke="#efae32" strokeWidth="5"/>
      <path fill="#380d20" d="M296 150Q257 150 266 134Q283 131 296 150Z"/>
    </g>)}
    <path d="M320 15L349 49 320 91 291 49Z" fill="#bf1934" stroke="#ffcc57" strokeWidth="6"/>
    <path d="M320 24L320 60 301 48Z" fill="#ff948a"/>
  </svg>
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
