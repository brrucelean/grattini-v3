import { useState, useLayoutEffect, useRef } from "react";
import { ToolCase } from "./desk/ToolCase.jsx";
import { CARD_TYPES, ticketGuide } from "../data/cards.js";
import { TicketThumb } from "./TicketThumb.jsx";
import "./title.css";
import { ACHIEVEMENTS } from "../data/achievements.js";
import { CEDOLE } from "../data/biomes.js";
import { RELIC_DEFS } from "../data/items.js";
import { TOKENS } from "../data/tokens.js";
import { FONT } from "../data/theme.js";

const META_CARDS = [
  { key:"trophies", label:"TROFEI", path:"M3 1h10v2h3v5h-2v2h-3v1H9v2h3v2H4v-2h3v-2H5v-1H2V8H0V3h3zM2 5v2h1v1h1V5zm10 0v3h1V7h1V5z" },
  { key:"relics", label:"RELIQUIE", path:"M3 2h10v2h2v2h1v2h-2v2h-2v2h-2v2H9v1H7v-1H6v-2H4v-2H2V8H0V6h1V4h2zm2 2v2H3v2h3V6h2V4z" },
  { key:"stats", label:"STATISTICHE", path:"M1 8h3v6H1zm5-4h3v10H6zm5-3h3v13h-3z" },
  { key:"tokens", label:"PEDINE", path:"M5 0h6v2h2v2h2v8h-2v2h-2v2H5v-2H3v-2H1V4h2V2h2zm0 4v8h6V7H8v2h1v1H7V6h4V4z" },
];

// Si sfogliano i tipi di carta, senza generare premi o consumare la sequenza della run.
function Fan() {
  const [index, setIndex] = useState(2);
  const [pinned, setPinned] = useState(false);
  const [reading, setReading] = useState(false);
  const stack = useRef(null);
  const refocus = useRef(false);
  useLayoutEffect(() => {
    if (refocus.current) stack.current.querySelector(".pos-0")?.focus({preventScroll:true});
    refocus.current = false;
  }, [index]);
  const n = CARD_TYPES.length;
  const guide = ticketGuide(CARD_TYPES[index]);
  const explain = pinned || reading;
  const step = delta => {
    refocus.current = stack.current.contains(document.activeElement) && document.activeElement.matches(":focus-visible");
    setIndex(i => (i + delta + n) % n);
  };
  return (
    <section className="tm-fan" aria-label="Collezione biglietti"
      onKeyDown={e=>{
        if(e.key==="Escape"){setPinned(false);setReading(false);}
        if(e.key==="ArrowLeft" || e.key==="ArrowRight"){
          e.preventDefault();step(e.key==="ArrowLeft" ? -1 : 1);
        }
      }}>
      <div ref={stack} className="tm-stack"
        onPointerEnter={e=>{if(e.pointerType!=="touch")setReading(true);}}
        onPointerLeave={()=>setReading(false)}
        onFocus={e=>{if(e.target.matches(":focus-visible"))setReading(true);}}
        onBlur={()=>setReading(false)}>
        {[2,1,0].map(offset => {
          const card = CARD_TYPES[(index + offset) % n];
          return <button key={card.id} className={`tm-card pos-${offset}`} data-tilt={offset ? undefined : ""}
            tabIndex={offset ? -1 : 0} aria-hidden={!!offset} aria-label={card.name + ". Sfoglia il prossimo biglietto"}
            type="button" data-series={(index+offset)%n} onClick={e=>{
              if (!offset && e.nativeEvent.pointerType==="touch") setPinned(v=>!v);
              else step(offset || 1);
            }} data-audio="card" aria-describedby={offset ? undefined : "tm-guide"}>
            <span className="tm-face k-tilt k-foil" style={{ "--deg": 12 }}><TicketThumb card={card} width="100%">
              {offset===0 && <span id="tm-guide" className={"tm-guide"+(explain?" visible":"")}>
                <span className="tm-instructions">
                  <strong>COME SI VINCE</strong>
                  <span>{guide.how}</span>
                  {guide.risk && <em>{guide.risk}</em>}
                </span>
              </span>}
            </TicketThumb></span>
          </button>;
        })}
      </div>
      <div className="tm-pager">
        <button type="button" data-audio="card" data-series={(index+n-1)%n} aria-label="Biglietto precedente" onClick={()=>step(-1)}>◀</button>
        <span aria-live="polite">{CARD_TYPES[index].name} &nbsp; {String(index+1).padStart(2,"0")}/{n}</span>
        <button type="button" data-audio="card" data-series={(index+1)%n} aria-label="Biglietto successivo" onClick={()=>step(1)}>▶</button>
      </div>
      <button className="tm-read" type="button" aria-pressed={pinned} aria-controls="tm-guide"
        data-audio="card" onClick={()=>setPinned(v=>!v)}>{pinned?"Nascondi regole":"Come si vince?"}</button>
    </section>
  );
}

export function TitleScreen({
  onStart,onPractice,ticketCount=0,
  activeCedola,
  onRemoveCedola,
  achievements,
  discoveredRelics,
  discoveredTokens,
  allTimeStats,
  onOpenTrophies,
  onOpenReliquie,
  onOpenStats,
  onOpenPedine,
  onOpenSettings,
}) {
  const [tools, setTools] = useState(false);
  const cedola = CEDOLE.find(c => c.id === activeCedola);
  const counts = {
    trophies: [Object.keys(achievements || {}).length, ACHIEVEMENTS.length],
    relics: [(discoveredRelics || []).length, Object.keys(RELIC_DEFS).length],
    stats: [allTimeStats?.totalWins || 0, allTimeStats?.totalRuns || 0],
    tokens: [(discoveredTokens || []).length, Object.keys(TOKENS).length],
  };
  const actions = {
    trophies:onOpenTrophies,
    relics:onOpenReliquie,
    stats:onOpenStats,
    tokens:onOpenPedine,
  };

  return (
    <>
    <main inert={tools ? "" : undefined} className="tm" style={{fontFamily:FONT}} aria-label="Grattini">
      <header data-tilt="" className="tm-rail">
        <span><b>T</b> TABACCHI CLANDESTINI</span>
        <span>{onPractice?<button className="b3-practice" onClick={onPractice}>BANCO DI PROVA · {ticketCount}/{CARD_TYPES.length}</button>:"RICEVITORIA DELLA FORTUNA"}</span>
        <button type="button" onClick={onOpenSettings} aria-label="Impostazioni e azzeramento progressi">IMPOSTAZIONI</button>
      </header>
      <div className="tm-main">
        <section className="tm-hero">
          <div className="tm-stamp">APERTO 24 ORE</div>
          <h1 aria-label="Grattini">
            <svg viewBox="0 0 640 160" aria-hidden="true">
              {[["#080f20",13,11],["#652ae0",9,7],["#104fd8",5,3],["#e2f0ff",0,0]].map(([fill,x,y])=>
                <text key={fill} x={x+12} y={y+121} fontSize="158" textLength="600" lengthAdjust="spacingAndGlyphs"
                  fill={fill} stroke={x === 13 ? "#080f20" : fill} strokeWidth={x === 13 ? 12 : 2}
                  strokeLinejoin="bevel">GRATTINI</text>)}
            </svg>
          </h1>
          <p>Cinque unghie, quattro quartieri e nemmeno un euro.</p>
          <button type="button" className="tm-play" onClick={onStart}>INIZIA <span>▶</span></button>
          {cedola && <div className="tm-coupon">
            <strong>CEDOLA ATTIVA · {cedola.name}</strong> + {cedola.pro} / − {cedola.contro}
            <button type="button" onClick={onRemoveCedola}>RIMUOVI</button>
          </div>}
        </section>
        <Fan/>
      </div>
      <nav className="tm-stubs" aria-label="Archivio">
        <button type="button" onClick={()=>setTools(true)} data-audio="item" aria-haspopup="dialog" aria-expanded={tools}>
          <svg width="26" height="26" viewBox="0 0 16 16" aria-hidden="true" fill="currentColor">
            <path fillRule="evenodd" d="M1 4h3V2h8v2h3v10H1zM6 3v1h4V3zM2 7v1h4v2h4V8h4V7z"/>
          </svg>
          GRATTATORI
        </button>
        {META_CARDS.map(({key,label,path})=>{
          const [current, total] = counts[key];
          const value = key === "stats" ? Math.round(current / (total || 1) * 100) + "% VINTE" : current + " / " + total;
          return <button type="button" key={key} onClick={actions[key]}>
            <svg width="26" height="26" viewBox="0 0 16 16" aria-hidden="true" fill="currentColor" fillRule="evenodd"><path d={path}/></svg>
            {label}<span>{value}</span>
          </button>
        })}
      </nav>
      <footer>SPAZIO PER COMINCIARE &nbsp; · &nbsp; I PROGRESSI RESTANO SU QUESTO DISPOSITIVO</footer>
    </main>
    {tools && <ToolCase onClose={()=>setTools(false)} />}
    </>
  );
}
