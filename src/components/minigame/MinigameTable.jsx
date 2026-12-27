import { PrintMark } from "../PrintMark.jsx";
import { useEffect, useRef, useState } from "react";
import { nextStep } from "../../utils/ticketPlay.js";
import { COMBAT_ONLY_EFFECTS } from "../../utils/grattatore.js";
import { FONT } from "../../data/theme.js";
import { CARD_TYPES } from "../../data/cards.js";
import { RuleRail, RightRail, TableTopBar } from "../scratch/ScratchTable.jsx";
import { TICKET_LAYOUT, TICKET_LAYOUT_FALLBACK, inset } from "../../data/ticketLayout.js";
import { fitFoil, paintFoil } from "../scratch/foil.js";
import { TicketHeader, ticketLight } from "../TicketHeader.jsx";
import { WinPanel, NoWinPanel } from "../scratch/OutcomePanel.jsx";
import { KBtn } from "../kit/Kit.jsx";
import { AudioEngine, ParticleSystem } from "../../audio.js";

// ─── MINIGIOCHI SUL TAVOLO DELLA GRATTATA ───────────────────────
// Labirinto, Gratta & Combina e Mappa del Tesoro: stesso tavolo dei grattini.
// Regole a sinistra, contatori sopra il biglietto, azioni sotto. Le caselle si
// grattano davvero (strato argentato su canvas).
// Solo presentazione: stato e regole restano in scratchlite.

const INK = "#161d38", EDGE = "#c9b27c";

// Strato argentato da grattare. Quando è scoperto il 35% la casella si apre
// (come ScratchCell): onReveal decide cosa succede.
function ScratchCoat({ onReveal, hot = false }) {
  const ref = useRef(null);
  const drawing = useRef(false);
  const done = useRef(false);
  const last = useRef(null);
  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    fitFoil(cv, 120 * 60);
    paintFoil(cv, 0, hot);
  }, [hot]);
  const scratch = (e) => {
    if (done.current) return;
    const cv = ref.current;
    const r = cv.getBoundingClientRect();
    const x = (e.clientX - r.left) * cv.width / r.width, y = (e.clientY - r.top) * cv.height / r.height;
    const ctx = cv.getContext("2d");
    ctx.globalCompositeOperation = "destination-out";
    ctx.beginPath();
    ctx.lineWidth = 34; ctx.lineCap="round";
    ctx.moveTo(last.current?.x ?? x, last.current?.y ?? y);
    ctx.lineTo(x,y); ctx.stroke();
    last.current = {x,y};
    AudioEngine.scratch?.();
    ParticleSystem.spawn?.(e.clientX, e.clientY, 9, false);

    const d = ctx.getImageData(0, 0, cv.width, cv.height).data;
    let clear = 0;
    for (let i = 3; i < d.length; i += 4) if (d[i] < 100) clear++;
    if (clear / (cv.width * cv.height) > 0.35) { done.current = true; onReveal(); }
  };
  return (
    <canvas ref={ref} width={120} height={60} aria-hidden
      style={{ position: "absolute", inset: 0, width: "100%", height: "100%", cursor: "crosshair", touchAction: "none",
        boxShadow: hot ? "inset 0 0 0 3px #1f7a4a" : "none" }}
      onPointerDown={(e) => { if(!e.isPrimary || e.button!==0)return; last.current=null; drawing.current = true; e.currentTarget.setPointerCapture?.(e.pointerId); scratch(e); }}
      onPointerMove={(e) => { if (drawing.current && e.isPrimary) scratch(e); }}
      onPointerUp={() => { drawing.current = false; }}
      onLostPointerCapture={() => { drawing.current = false; }} />
  );
}

// Casella: sotto c'è il contenuto (carta), sopra lo strato da grattare finché
// è coperta. Senza onClick → argento fermo (non ancora raggiungibile).
// hot = casella indicata (Labirinto: dove porta la freccia).
export function CoverCell({ revealed, onClick, children, mark = null, disabled = false, hot = false, shortcut = false, label }) {
  const scratchable = !revealed && !disabled && !!onClick;
  return (
    <div role={scratchable ? "button" : undefined} aria-label={label} tabIndex={scratchable?0:undefined}
      onKeyDown={e=>{
        if (!scratchable || e.repeat || !["Enter","Space"].includes(e.code)) return;
        e.preventDefault(); AudioEngine.scratch(); onClick();
      }} style={{
      position: "relative", width: "100%", height: "100%", minWidth: 0, minHeight: 0, fontFamily: FONT,
      background: "#fffbe6", boxShadow: mark ? `inset 0 0 0 5px ${mark}` : `inset 0 0 0 1px ${EDGE}`,
      display: "flex", alignItems: "center", justifyContent: "center", fontSize: "15cqh", color: INK, overflow: "hidden",
    }}>
      {revealed && children}
      {!revealed && (scratchable
        ? <ScratchCoat onReveal={onClick} hot={hot} />
        : <div aria-hidden style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: "7cqh", color: "#6c7278",
            background: "repeating-conic-gradient(#b9bec4 0% 25%, #c9ced3 0% 50%) 0 0 / 4px 4px",
            boxShadow: "inset 2px 2px 0 #e4e8ec, inset -2px -2px 0 #8a9096" }}>?</div>)}
      {shortcut && <b style={{position:"absolute",pointerEvents:"none",background:"#ffcf38",color:"#251529",fontSize:"5cqh",padding:"1cqh 1.8cqw",boxShadow:"0 3px #442610"}}>SALTA</b>}
    </div>
  );
}

// Freccia pixel del Labirinto: il font Tiny5 non ha ↓ ↑ (uscivano come ✚),
// quindi è disegnata a mano e ruotata. Le altre caselle usano le matrici dei biglietti.
const ARROW_ROT = { "→": 0, "↓": 90, "←": 180, "↑": 270 };
export function MazeGlyph({ ch, color }) {
  if (!(ch in ARROW_ROT)) return <PrintMark symbol={ch}/>;
  return (
    <svg viewBox="0 0 8 8" shapeRendering="crispEdges" aria-hidden
      style={{ width: "13cqh", height: "13cqh", transform: `rotate(${ARROW_ROT[ch]}deg)` }}>
      <path fill={color} d="M0 3h5v2H0zM4 1h1v6H4zM5 2h1v4H5zM6 3h1v2H6z" />
    </svg>
  );
}

// frame = { player, log, onEquipGrattatore } per il contorno del tavolo.
export function MinigameTable({ ticketId, status, hint, children, actions = [], result = null, onContinue, frame, maze, onScout }) {
  const card = CARD_TYPES.find(t => t.id === ticketId) || { id: ticketId, name: ticketId, cost: 0, maxPrize: 0 };
  const lay = TICKET_LAYOUT[ticketId] || TICKET_LAYOUT_FALLBACK;
  const { player, log, onEquipGrattatore } = frame;
  const [scouted, setScouted] = useState(null);
  const spent = useRef(false);
  const next = nextStep(maze);
  const tool = player.equippedGrattatore;
  const canScout = tool && player.grattatori[tool.inventoryIdx]?.usesLeft > 0
    && tool.effect!=="portaChiavi" && !COMBAT_ONLY_EFFECTS.has(tool.effect);
  const scanned = next && next.key===scouted;
  const scout = () => {
    if (!next || !canScout || !onScout || spent.current || result) return;
    spent.current=true;
    setScouted(next.key);
    onScout();
    AudioEngine.paperNote(3);
  };
  const clue = !scanned ? "" : next.safe ? "Via libera. La prossima casella è sicura." : "Trappola. Incassa prima di muoverti.";

  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 9000, display: "flex", flexDirection: "column", overflow: "hidden", fontFamily: FONT }}>
      <TableTopBar goldPlayer={player} onPurse={frame.onPurse} title={card.name} nails={player.nails} activeNail={player.activeNail} money={player.money} />
      <div className="st-table">
        <RuleRail card={card} player={player} />
        <div className="st-center"><div className="st-play">
          <div className="st-strip" data-state={scanned&&!next.safe ? "hot" : undefined}>
            {status.map(([k, v]) => <span key={k} style={{ display: "inline-flex", alignItems: "center", gap: 10, marginRight: 14 }}>
              {k}<b key={v} className="k-pop" style={{ fontSize: 34 }}>{v}</b></span>)}
            <span className="st-say" style={{ textAlign: "right", paddingRight: 12 }}>{result ? "" : clue || hint}</span>
          </div>
          <div className="st-stage">
            <article className="ticket97 st-ticket" {...ticketLight} aria-label={card.name}>
              <TicketHeader card={card} layout={lay} />
              <div style={{ position: "absolute", inset: inset(lay.play), containerType: "size" }}>
                <div style={{ width: "100%", height: "100%", boxSizing: "border-box", padding: "2.5cqh 1.5cqw", display: "flex", alignItems: "stretch", justifyContent: "center" }}>
                  {children}
                </div>
              </div>
            </article>
          </div>
          <div className="st-dock" style={{ justifyContent: "center" }}>
            {result && (
              <div style={{width:"100%"}}>
                {result.kind === "win"
                  ? <WinPanel tool={tool} beats={result.beats} cost={card.paid??card.cost} amountLabel={result.amount ? `€${result.amount}` : "€0"} detail={result.detail} onOk={onContinue} okLabel="Avanti" />
                  : <NoWinPanel extra={result.extra} reason={result.detail} onOk={onContinue} />}
              </div>
            )}
            {!result && next && !next.exit && !scouted && onScout && maze.prize>0 && (
              <KBtn kind="plain" size="small" disabled={!canScout} onClick={scout}
                title={canScout ? tool.name+" perde un uso. Un solo indizio per biglietto." : "Prima di aprire il biglietto equipaggia un attrezzo a usi limitati."}>
                {canScout ? "Sbircia · 1 uso" : "Sbircia · equipaggia prima di aprire"}
              </KBtn>
            )}
            {!result && actions.filter(Boolean).map(({ label, kind, ...a }) => (
              <KBtn key={label} kind={kind === "primary" ? "" : kind === "danger" ? "red" : "dark"} {...a}>{label}</KBtn>
            ))}
          </div>
        </div></div>
        <RightRail locked={frame.toolLocked} player={player} onEquipGrattatore={onEquipGrattatore} log={log} setGameHost={null} />
      </div>
    </div>
  );
}
