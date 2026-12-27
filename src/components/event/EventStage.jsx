import { useEffect, memo } from "react";
import { assetUrl } from "../../assets/registry.js";
import { Typed } from "../kit/Kit.jsx";
import { CastPortrait } from "../cast/CastPortrait.jsx";
import { Lamp } from "../cast/Quinte.jsx";
import "./event.css";

// Ogni incontro ha un luogo e una sua sorgente di luce. Le scelte e i
// prezzi arrivano da EventView, anche quando il giocatore torna a parlare.
const SCENES = {
  ladro:       ["Sottopasso",        "street", "#96322c"],
  miniboss:    ["Sala biliardi",     "cloth",  "#306948"],
  poliziotto:  ["Posto di blocco",   "street", "#284fad"],
  spacciatore: ["Uscita di servizio","street", "#6a3893"],
  bambino:     ["Chiosco",           "shelf",  "#ad562e"],
  mendicante:  ["Mercato coperto",   "cloth",  "#9d3e2e"],
  chirurgo:    ["Ambulatorio",       "tile",   "#1c7d73"],
  macellaio:   ["Cella frigorifera", "tile",   "#99312e"],
  anziana:     ["Primo piano",       "blind",  "#956833"],
  sacerdote:   ["Sagrestia",         "arch",   "#822a45"],
  stregone:    ["Camera oscura",     "arch",   "#553080"],
  maestroTe:   ["Saletta privata",   "blind",  "#9d2822"],
  streamer:    ["Studio 3",          "air",    "#335f89"],
  guantaio:    ["Laboratorio",       "shelf",  "#7d4e2f"],
  evento:      ["Vicolo cieco",      "street", "#1a655a"],
  zaino:       ["Pensilina",         "street", "#234863"],
  segreto:     ["Porta di servizio", "secret", "#673350"],
};
const RED = "#b32917";

const Setting = memo(function Setting({id,room,variant}){
  const scene=room==="secret"?assetUrl("scene-retrobottega"):null;
  const portrait=variant==="vecchio"?"vecchio":id==="segreto"?"evento":id;
  return <div className="ev-stage" aria-hidden="true">
    <div className="ev-back" style={scene?{backgroundImage:`url(${scene})`}:undefined}>
      {room==="street"&&[0,1,2,3,4].map(i=><i key={i} style={{"--i":i}}/>)}
      {room==="arch"&&[0,1,2].map(i=><i key={i}/>)}
      {room==="air"&&<b>● IN ONDA</b>}
    </div>
    {["shelf","cloth","tile"].includes(room)&&<Lamp/>}
    {variant==="moneta" ? <span className="ev-coin">₤</span> :
      <CastPortrait id={portrait} size={500} className={variant==="voce"?"ev-voice":"ev-figure"}/>}
    <div className="ev-light"/>
    <div className="ev-sill"/>
  </div>;
});

export function EventStage({ node, ev, cat, typedText, fullText, typingDone, onSkip, choices, onChoice, variant }) {
  const id=node.secret?"segreto":node.type;
  const [place,room,glow]=SCENES[id] || SCENES.evento;
  const many=choices.length>4;
  // Tasti 1–9: scegli senza mouse (solo quando la battuta è finita).
  useEffect(() => {
    if (!typingDone) {
      const reveal = e => {
        if (e.repeat || e.defaultPrevented || !["Enter","Space"].includes(e.code) ||
            document.querySelector('[aria-modal="true"]') || e.target.closest?.("button,input,textarea,select")) return;
        e.preventDefault();
        onSkip();
      };
      window.addEventListener("keydown", reveal);
      return () => window.removeEventListener("keydown", reveal);
    }
    const onKey = (e) => {
      // Anche se il focus è ancora sulla risposta precedente, i numeri
      // non devono comprare un secondo oggetto dietro una conferma.
      if (e.repeat || e.defaultPrevented || e.ctrlKey || e.altKey || e.metaKey ||
          document.querySelector('[aria-modal="true"]') || e.target.closest?.("input,textarea,select")) return;
      const n = Number(e.key);
      if (!Number.isInteger(n) || n < 1 || n > choices.length) return;
      const ch = choices[n - 1];
      if (ch && !ch.isDisabled) { e.preventDefault(); onChoice(ch.action); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [typingDone, choices, onChoice, onSkip]);

  return (
    <div className={`ev-room ev-${room}${many?" many":""}`} data-place={id} style={{"--glow":glow}}>
      <Setting id={id} room={room} variant={id==="evento"?variant:null}/>
      <div className="ev-copy">
        <article className="ev-line k-talk" aria-label={ev.title} onClick={onSkip}>
          <div className="ev-sign">
            <span>{place}</span>
            <span className={cat.danger?"ev-risk":""} aria-label={cat.danger ? `${cat.label}, pericolo ${cat.danger} su 3` : cat.label}>
              {cat.label}{cat.danger > 0 ? " " + "▲".repeat(cat.danger) : ""}
            </span>
          </div>
          <h2>{ev.title}</h2>
          <p className="k-line"><Typed shown={typedText} text={fullText ?? typedText} /></p>
        </article>
        <section aria-label="Cosa fai?" className={`k-choices${many ? " is-many" : ""}`}>
          {!typingDone && <button type="button" className="ev-skip" onClick={onSkip}>Leggi tutto　▸</button>}
          {choices.map((ch, i) => {
            const off = ch.isDisabled;
            return (
              <div key={ch.action}>
                <button type="button" className={`k-choice k-tilt${typingDone?" k-deal":""}`} data-tilt="" data-audio="card"
                  data-series={i} aria-disabled={off || undefined} aria-hidden={!typingDone || undefined} disabled={!typingDone}
                  style={{ "--i": i, "--deg": 2.5, "--tone": ch.risk ? RED : undefined }}
                  onClick={() => { if (!off) onChoice(ch.action); }}>
                  <span className="n">{i + 1}</span>
                  <span className="t">{ch.label}{(off ? ch.disabledNote : ch.hint) && <small>{off ? ch.disabledNote : ch.hint}</small>}</span>
                  <span className="c">{ch.cost || ch.tag}</span>
                </button>
              </div>
            );
          })}
        </section>
      </div>
    </div>
  );
}
