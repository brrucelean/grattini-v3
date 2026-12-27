import {favorRoutes} from "../../utils/favorRoutes.js";
import {brokerOffer} from "../../utils/bossRules.js";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import "./mapBoard.css";
import {Quartiere} from "./Quartiere.jsx";
import { fmtMoney } from "../../utils/money.js";
import { NODE_TOOLTIPS } from "../../data/map.js";
import { BIOMES, BIOME_MODIFIERS, BOSS_SPRITE, BOSS_MIN_MONEY } from "../../data/biomes.js";
import { hasAsset } from "../../assets/registry.js";
import { AudioEngine } from "../../audio.js";
import { useReducedMotion } from "../../hooks/useReducedMotion.js";
import { Asset } from "../Asset.jsx";
import { Tooltip } from "../Tooltip.jsx";
import { Pedina } from "./Pedina.jsx";
import { TokenDock } from "../tokens/TokenDock.jsx";
import { TokenPanel } from "../tokens/TokenPanel.jsx";
import { TOKENS } from "../../data/tokens.js";
import { canSwapToken, isSecretOpen, secretThreshold as tokenSecretThreshold } from "../../utils/tokens.js";
import { FAMILY, nodeFamily } from "./mapTheme.js";
import { Skyline } from "./Skyline.jsx";

const ACCENTS = ["#14367f", "#9d3462", "#ac4524", "#ae202f"];
const LABELS = { guantaio: "Guantaia", start: "Via", maestroTe: "Maestro Tè", spacciatore: "Spaccio", miniboss: "Mini boss" };
const capital = (w) => w[0].toUpperCase() + w.slice(1);
const MARKS = { danger: "▲", safe: "+", event: "?", secret: "◆", neutral: "●" };
const ROW_H = 28;
const serial = n => String(n).padStart(2, "0");

function useSize(ref) {
  const [size, setSize] = useState({ w: 0, h: 0 });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const read = () => setSize({ w: el.clientWidth, h: el.clientHeight });
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref]);
  return size;
}

export function MapBoard({ player, map, currentRow, visitedNodes, onSelectNode, reachableNodes, currentBiome = 0, playerFortuna = 0, playerMoney = 0, tokens = null, onEquipToken, onDiscardToken, mirror = false, tokenPowers = null }) {
  // Dado Scheggiato: modalità "scegli il nuovo percorso"
  const [dadoPicking, setDadoPicking] = useState(false);
  const pedinaId = tokens?.equipped || "ottone";
  const [inspectedToken, inspectToken] = useState(null);

  useEffect(() => { if (pedinaId !== "dado") setDadoPicking(false); }, [pedinaId]);
  const [pinned,pin]=useState(null);
  const [inspected, inspect] = useState(null);
  const boardRef = useRef(null);
  const { w: bw, h: bh } = useSize(boardRef);
  const reducedMotion = useReducedMotion();

  const cols = map.rows.length || 1;
  // Le quattro fermate delle colonne più dense si dividono lo spazio in
  // parti uguali. Le altre restano allineate agli estremi della stessa rete.
  const colW = bw / cols;
  const tile = Math.max(32, Math.floor(Math.min(72, colW - 19, (bh - ROW_H) / 4 - 38)));
  const pos = useMemo(() => {
    const out = {};
    const margin = Math.min(88, (bh - ROW_H) / 8 + 4);
    const span = bh - ROW_H - margin * 2;
    map.rows.forEach((row, i) => {
      const col = mirror ? cols - 1 - i : i;
      const ordered = [...row].sort((a, b) => a.x - b.x);
      ordered.forEach((node, idx) => {
        const y = row.length === 4 ? idx / 3 : ((node.x ?? .5) - .14) / .72;
        out[node.id] = {
          x: Math.round(colW * (col + .5)),
          y: Math.round(ROW_H + margin + span * y - 12),
        };
      });
    });
    return out;
  }, [map, cols, colW, bh, mirror]);

  const flat = useMemo(() => map.rows.flat(), [map]);
  const edges = useMemo(() => Object.entries(map.connections).flatMap(([fromId, next]) =>
    next.map(toId => ({ fromId, toId }))), [map]);

  // Un solo ingresso per scelta. Il timer non sopravvive alla schermata.
  const [moving, setMoving] = useState(null);
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);
  const choose = (node) => {
    if (moving || timer.current) return;
    inspectToken(null);
    inspect(null);
    if (reducedMotion) { onSelectNode(node, node.row); return; }
    setMoving(node);
    timer.current = setTimeout(() => {
      timer.current = null;
      onSelectNode(node, node.row);
    }, 345);
  };
  useEffect(() => { setMoving(null); inspect(null); }, [currentRow]);

  // All'ingresso la pedina è sopra la bandiera. Dopo il primo passo prende
  // il posto dello sprite visitato, senza coprire una destinazione vicina.
  const previous = map.rows[currentRow - 1]?.find(n => visitedNodes.includes(n.id));
  const pedinaNode = moving || previous;
  const startPos = pos[map.rows[0][0].id];
  const pedinaAt = pos[pedinaNode?.id] || { x: startPos.x, y: startPos.y - tile / 2 - 30 };

  // Scatti sonori quando la pedina avanza (stessa voce della mappa legacy).
  const lastPedina = useRef(null);
  useEffect(() => {
    const key = pedinaNode?.id || "start";
    if (lastPedina.current && lastPedina.current !== key) {
      lastPedina.current = key;
      const ticks = [0, 90, 180].map(delay => setTimeout(() => AudioEngine.mapTick(), delay));
      return () => ticks.forEach(clearTimeout);
    }
    lastPedina.current = key;
  }, [pedinaNode?.id]);

  const biome = BIOMES[currentBiome] || BIOMES[0];
  const mod = BIOME_MODIFIERS[currentBiome];
  // Soglia dei segreti: bioma, poi gettone (Fiche Truccata −1). Il Telefono
  // può aver aperto un segreto a prescindere dalla Fortuna.
  const baseSecret = mod?.secretFortuneThreshold ?? 2;
  const secretThreshold = tokens ? tokenSecretThreshold(tokens, baseSecret) : baseSecret;

  // Mostra solo le uscite note e percorribili con la fortuna attuale.
  const hiddenNode = n => n.secret && !visitedNodes.includes(n.id) &&
    !(tokens ? isSecretOpen(tokens, n, playerFortuna, baseSecret) : playerFortuna >= secretThreshold);
  const preview = !moving && !dadoPicking && inspected?.clickable ? inspected.id : null;
  const exits = new Set(preview == null ? [] : flat.filter(n =>
    map.connections[preview]?.includes(n.id) && !visitedNodes.includes(n.id) && !hiddenNode(n)
  ).map(n => n.id));

  const routes=dadoPicking||moving?[]:favorRoutes(player,map,reachableNodes,n=>visitedNodes.includes(n.id)||hiddenNode(n));
  const destination=r=>LABELS[r.node.type]||capital(r.node.type);
  const route=routes.find(r=>r.node.id===inspected?.id)||routes.find(r=>r.node.id===pinned);
  const trail=route?[previous?.id,...route.path]:[];
  const minMoney = BOSS_MIN_MONEY[biome.boss];
  const extraHp = brokerOffer(biome.boss,playerMoney);
  const shortfall = Math.max(0, minMoney - playerMoney);
  const step = Math.min(currentRow + 1, cols);
  const activeColumn = mirror ? cols - step : step - 1;

  return (
    <>
    <section className="mb" aria-label="Mappa del quartiere" style={{ "--district": ACCENTS[currentBiome] }}>
      <header className="mb-header">
        <div className="mb-series" aria-label={"Zona "+(currentBiome+1)}><small>ZONA</small><b>0{currentBiome+1}</b></div>
        <div className="mb-title">
          <small>TAPPA {step} DI {cols}</small>
          <strong>{biome.name.replace(/^🇨🇳 /, "")}</strong>
        </div>
        <Skyline district={currentBiome} />
        <div className="mb-boss">
          <span><small>SOGLIA €{minMoney}</small>
            <strong>{biome.boss}</strong>
            <em>{extraHp ? `Sfida con +${extraHp} vita al boss` : shortfall ? `Te ne mancano €${fmtMoney(shortfall)}` : "Puoi entrare"}</em>
          </span>
          <div className="mb-bust"><Asset id={`spr-${BOSS_SPRITE[biome.boss]}`} size={54} /></div>
        </div>
      </header>
      <div ref={boardRef} className="mb-board">
        <Quartiere zone={currentBiome}/>
        <div className="mb-drop">Lasciala qui</div>
        {bw > 0 && <>
          <div className="mb-strip" aria-hidden style={{ width: colW, left: colW * activeColumn }} />
          <div aria-hidden className="mb-steps" style={{ flexDirection: mirror ? "row-reverse" : "row" }}>
            {map.rows.map((_, i) => (
              <span key={i} className={i === currentRow ? "here" : i < currentRow ? "past" : ""}>
                {serial(i + 1)}
              </span>
            ))}
          </div>
          <svg aria-hidden className="mb-routes" width={bw} height={bh} fill="none">
            {edges.map(({ fromId, toId }) => {
              const a = pos[fromId], b = pos[toId];
              if (!a || !b) return null;
              const past = visitedNodes.includes(fromId) && visitedNodes.includes(toId);
              const active = previous?.id === fromId && reachableNodes.includes(toId);
              const onTrail=route&&trail.includes(fromId)&&trail[trail.indexOf(fromId)+1]===toId;
              const ahead = preview === fromId && exits.has(toId);
              const mid = (a.x + b.x) / 2;
              const shortcut = Math.abs(b.x - a.x) > colW * 1.5;
              const d = shortcut
                ? `M${a.x} ${a.y} Q${mid} ${Math.min(a.y, b.y) - 48} ${b.x} ${b.y}`
                : `M${a.x} ${a.y} C${mid} ${a.y} ${mid} ${b.y} ${b.x} ${b.y}`;
              return <path key={fromId + "-" + toId} d={d}
                className={onTrail?"mb-trail":ahead ? "mb-ahead" : undefined}
                stroke={ahead ? "#a5ddff" : past ? "#b7779d" : active ? "#89c4ff" : shortcut ? "#8179b3" : "#547891"}
                strokeWidth={ahead || active ? 3.5 : past ? 2.5 : 1.75}
                strokeDasharray={ahead ? "8 5" : past || active ? undefined : "4 4"} />;
            })}
          </svg>

          {flat.map(node => {
            const p = pos[node.id];
            const visited = visitedNodes.includes(node.id);
            const isBoss = node.type === "boss";
            const hidden = hiddenNode(node);
            const elite = node.elite && !visited && !hidden;
            const family = nodeFamily(node);
            const dadoTarget = dadoPicking && tokenPowers?.dado?.targets.includes(node.id);
            const clickable = dadoPicking ? !!dadoTarget : reachableNodes.includes(node.id) && !visited && !hidden;
            const label = isBoss ? "Boss" : hidden ? `Fortuna ${secretThreshold}` : node.secret ? "Segreto" : LABELS[node.type] || capital(node.type);
            const title = isBoss ? node.bossName : node.secret ? label : node.type === "spacciatore" ? "Spacciatore" : label;
            const tooltip = hidden ? `Tappa segreta. Per entrare ti serve Fortuna ${secretThreshold}.`
              : node.secret ? "Tappa segreta. Dentro scegli un regalo raro."
              : (elite && node.type !== "tabaccaio" ? "Élite: bottino doppio, nemico più duro. " : "") + (NODE_TOOLTIPS[node.type] || node.type).replace(/^\S+\s+/, "");
            const sprite = isBoss ? BOSS_SPRITE[node.bossName] : node.type;
            const size = isBoss ? Math.min(tile + 14, Math.floor(colW - 8)) : clickable ? tile + 4 : tile - 4;
            const stop=routes.find(r=>r.node.id===node.id);
            const marked=route?.node.id===node.id;
            const cls = ["mb-node", family, marked&&"marked",trail.includes(node.id)&&"on-trail", clickable && "is-active", visited && "visited", hidden && "locked",
              exits.has(node.id) && "is-exit", elite && "elite", dadoTarget && "dado"].filter(Boolean).join(" ");
            const show = () => inspect({ id: node.id, clickable, tooltip });
            const clear = () => inspect(prev => prev?.id === node.id ? null : prev);
            return (
              <div key={node.id} className={cls} data-node={node.id} data-favor={stop?.node.type}
                style={{ left: p.x, top: p.y, "--diam": size + "px", "--width": Math.floor(colW - 3) + "px" }}
                onMouseEnter={show} onMouseLeave={clear}
                onTouchStart={show}>
                <button type="button" className="mb-tile" disabled={!clickable} data-tilt={clickable ? "" : undefined}
                  onClick={() => {
                    if (dadoTarget) { tokenPowers.dado.onPick(node.id); setDadoPicking(false); }
                    else if (clickable) choose(node);
                  }}
                  onFocus={show} onBlur={clear}
                  aria-description={stop?stop.name+" · "+stop.hint:tooltip}
                  aria-label={`${title}${elite ? ", élite" : ""}, ${visited ? "già visitato" : clickable ? "raggiungibile" : hidden ? "segreto bloccato" : "non ancora raggiungibile"}`}>
                  <span className="mb-face" aria-hidden>
                    {hidden ? <svg viewBox="0 0 24 24" width="60%" fill="currentColor">
                      <path d="M5 10V7a7 7 0 1 1 14 0v3h2v13H3V10zm3 0h8V7a4 4 0 1 0-8 0zm3 5v4h2v-4z" fillRule="evenodd"/>
                    </svg> : node.secret ? <b>?</b> : hasAsset(`spr-${sprite}`)
                      ? <Asset id={`spr-${sprite}`} size={size - 6} />
                      : <Asset id="item-moneta_oro" size={size - 12} />}
                    {MARKS[family] && !visited && <i className="mb-mark">{MARKS[family]}</i>}
                    {stop&&<svg aria-hidden className="mb-tag" viewBox="0 0 24 24">
                      <path fill="#ffb5da" stroke="#291739" strokeWidth="2" d="M5 2H19V22L15 19L12 22L9 19L5 22Z"/>
                      <path stroke="#441540" strokeWidth="2" d="M8 7H16M8 11H14"/>
                    </svg>}
                    {elite && <i className="mb-star">★</i>}
                    {visited && previous?.id !== node.id && <b className="mb-stamp">VISTO</b>}
                  </span>
                  <span className="mb-label">{label}</span>
                </button>
              </div>
            );
          })}
          <div className="mb-pawn" style={{
            left: pedinaAt.x, top: pedinaAt.y, pointerEvents: tokens && !moving ? "auto" : "none",
            transition: reducedMotion ? "none" : "left 290ms ease-in-out, top 290ms ease-in-out",
          }}>
            <div key={pedinaNode?.id || "start"} className={moving ? "mb-hop" : ""}>
              {tokens ? (
                <Tooltip text={`${TOKENS[pedinaId]?.name || "Pedina"} \nApri il portapedine.`}>
                  <button type="button" aria-haspopup="dialog" onClick={() => inspectToken(pedinaId)}
                    aria-label={`Pedina: ${TOKENS[pedinaId]?.name}. Apri il portapedine`} aria-expanded={!!inspectedToken}>
                    <Pedina id={pedinaId} size={Math.min(42, tile - 2)} />
                  </button>
                </Tooltip>
              ) : <Pedina id={pedinaId} size={32} />}
            </div>
          </div>
        </>}
        {dadoPicking && (
          <div className="mb-dado">
            Scegli una tappa bordata in viola. Diventerà élite.
            <button type="button" onClick={() => setDadoPicking(false)}>Annulla</button>
          </div>
        )}
      </div>
      <footer className="mb-foot">
        {routes.length>0?<nav className="mb-favors" aria-label="Percorsi dei favori">
          <button type="button" className="mb-favor-toggle" onClick={()=>{
            const index=routes.findIndex(r=>r.node.id===pinned);
            pin(routes[index+1]?.node.id??null);
            AudioEngine.mapTick();
          }}>{pinned?(routes.at(-1)?.node.id===pinned?"Chiudi pista ×":"Altra pista →"):"Favori · "+routes.length+" "+(routes.length===1?"pista":"piste")+" →"}</button>
          {routes.map(r=><button type="button" key={r.node.id} aria-pressed={pinned===r.node.id}
            aria-label={r.name+" · "+destination(r)+". "+r.hint}
            onClick={()=>{pin(pinned===r.node.id?null:r.node.id);AudioEngine.mapTick()}}>
            {destination(r)} <small>{serial(r.node.row+1)}</small>
          </button>)}
        </nav>:<div className="mb-key">
          {Object.keys(MARKS).map(key => (
            <span key={key} className={key}><i className="mb-mark">{MARKS[key]}</i>{FAMILY[key].label}</span>
          ))}
          <span><i className="mb-star">★</i>Élite</span>
        </div>}
        <strong>{step === cols ? "Vai dal boss" : exits.size ? (exits.size === 1 ? "1 uscita" : exits.size + " uscite") : "Scegli la tappa"}</strong>
      </footer>
      <div className="mb-note">
        {route&&(!inspected||inspected.id===route.node.id)?<><b>{route.name}</b> {route.hint}</>:
          inspected?.tooltip || (mod && <><b>{mod.label}</b> {mod.desc.replace("🔮 ", "")}</>)}
      </div>
    </section>
    {tokens && <TokenDock tokens={tokens} canSwap={canSwapToken(tokens)}
      onEquip={onEquipToken} onInspect={inspectToken} />}
    {tokens && inspectedToken && <TokenPanel tokens={tokens} chosen={inspectedToken}
      onSelect={inspectToken} onClose={() => inspectToken(null)}
      onEquip={onEquipToken} onDiscard={onDiscardToken}
      powers={tokenPowers} dadoPicking={dadoPicking}
      onDado={() => { setDadoPicking(p => !p); inspectToken(null); }} />}
    </>
  );
}
