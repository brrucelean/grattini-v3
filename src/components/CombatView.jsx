import { revealedPrint, EDITIONS, printFactor } from "../utils/duelPrint.js";
import {bossEffect,bossRule} from "../utils/bossRules.js";
import {BIOMES} from "../data/biomes.js";
import {cutPlan,TEAR_DAMAGE} from "../utils/cut.js";
import {viceCounter,viceAttack,hasVice} from "../utils/vices.js";
import {CastPortrait} from "./cast/CastPortrait.jsx";
import {assetUrl} from "../assets/registry.js";
import {combatFloor,stampLine} from "../utils/gold.js";
import { fitFoil } from "./scratch/foil.js";
import { useState, useEffect, useLayoutEffect, useRef } from "react";
import { ENEMY_STATS, DEFAULT_ENEMY_STATS } from "../data/combat.js";
import { previewTactic, gloveShield } from "../utils/duelTactics.js";
import { resolvePlayerCell, defenseAgainst } from "../utils/duelEffects.js";
import { isDamagedNail, duelDamage, duelArmor } from "../utils/nail.js";
import { canChangeCard, changeCard, CHANGE_COST, swapDuelCards, dealDuelHand, generateCombatCard } from "../utils/combat.js";
import { BOSS_SPRITE } from "../data/biomes.js";
import { AudioEngine, ParticleSystem } from "../audio.js";
import { hasRelic } from "../utils/hasRelic.js";
import { rewardMultiplier } from "../utils/tokens.js";
import { roundMoney, fmtMoney } from "../utils/money.js";
import { hasAsset } from "../assets/registry.js";
import { engrave, scrape } from "./broker/silver.js";
import { PixelIcon, CATEGORY_ICON, SIGNS as KIND, Sign } from "./PixelIcon.jsx";
import { KBtn } from "./kit/Kit.jsx";
import {CombatTools} from "./CombatTools.jsx";
import {combatToolAllowed,duelToolUse} from "../utils/grattatore.js";
import { Receipt } from "./scratch/ScratchTable.jsx";
import "./combat.css";
import "./duelNotice.css";
import {duelNotice,duelRisk,nailImpact} from "../utils/duelNotice.js";
import {DuelDeck,CARD_READ_MS} from "./DuelDeck.jsx";
import { BrokerStage } from "./broker/BrokerStage.jsx";
import { lineFor } from "./broker/ledger.js";

// Tre categorie, tre nomi, tre colori: gli stessi sulle tue carte e sulle mosse del nemico.
// Colori delle scritte che volano sul panno scuro
const FX = { good: "#9bc3eb", bad: "#ff7a5f", gold: "#ffcf38", block: "#8fc4ff", white: "#fff9db" };

// Sprite ASCII del nemico (schermo "mostro" sopra le barre — come da bozza)
function enemySpriteKey(enemy) {
  const n = enemy?.name;
  if (n === "Ladro" || n === "Ladro Nascosto") return "ladro";
  if (n === "Poliziotto") return "poliziotto";
  if (n === "Spacciatore") return "spacciatore";
  // Ogni boss il suo sprite; se l'arte dedicata non c'è ancora si ricade
  // sul generico invece di mostrare un'immagine mancante.
  const bossKey = BOSS_SPRITE[n];
  if (bossKey) return hasAsset(`spr-${bossKey}`) ? bossKey : "boss";
  if (enemy?.isBoss) return "boss";
  return "miniboss";
}


// ─── COMBAT CARD SCRATCH ─────────────────────────────────────
export function CombatCardScratch({ cell, index = 0, onRevealed, disabled, nailState = "sana", onDeadAttempt }) {
  const canvasRef = useRef(null);
  const drawing = useRef(false);
  const revealed = useRef(false);
  const [isRevealed, setIsRevealed] = useState(false); // al reveal la patina sparisce del tutto
  const lastScratchSound = useRef(0); // throttle audio
  const lastPoint = useRef(null);     // throttle del check getImageData (costoso su mobile)

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    fitFoil(canvas, 290 * 110);
    canvas.parentElement.focus({preventScroll:true});
    engrave(canvas,index);
  }, [index]);

  const doScratch = (e) => {
    if (revealed.current || disabled) return;
    // Unghia MORTA: non si può grattare — avvisa di sceglierne una sana
    if (nailState === "morta") { onDeadAttempt?.(); return; }
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const clientX = e.clientX ?? e.touches?.[0]?.clientX;
    const clientY = e.clientY ?? e.touches?.[0]?.clientY;
    if (clientX == null) return;
    const x = (clientX - rect.left) * scaleX;
    const y = (clientY - rect.top) * scaleY;
    if(x < 0 || y < 0 || x > canvas.width || y > canvas.height){lastPoint.current=null;return}
    const ctx = canvas.getContext("2d");
    scrape(ctx,x,y,lastPoint.current);
    lastPoint.current={x,y};
    // Polverina d'oro a ogni passata
    ParticleSystem.spawn(clientX, clientY, 18, false);
    // Suono della grattata — throttled a ogni 80ms per non spammare
    const now = Date.now();
    if (now - lastScratchSound.current > 80) {
      AudioEngine.scratch();
      lastScratchSound.current = now;
    }
    const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    let transparent = 0;
    for (let i = 3; i < data.length; i += 4) if (data[i] < 100) transparent++;
    const fraction = transparent / (canvas.width * canvas.height);
    canvas.parentElement.style.setProperty("--progress",Math.min(100,fraction/.42*100)+"%");
    if (fraction > 0.42 && !revealed.current) {
      revealed.current = true;
      // Reveal completo: pulisci TUTTA la patina d'oro in un colpo (come i grattini originali)
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      // Burst di polverina su tutta la carta
      for (let k = 0; k < 6; k++) {
        ParticleSystem.spawn(rect.left + Math.random() * rect.width, rect.top + Math.random() * rect.height, 12, false);
      }
      AudioEngine.scratch();
      setIsRevealed(true);
      onRevealed();
    }
  };

  const evts = {
    // touch-action: none sul biglietto evita lo scroll senza listener touch passivi.
    onPointerDown: e => {
      if (!e.isPrimary || e.button !== 0 || disabled || revealed.current) return;
      lastPoint.current=null;
      drawing.current = true;
      e.currentTarget.setPointerCapture(e.pointerId);
      doScratch(e);
    },
    onPointerMove: e => { if (e.isPrimary && drawing.current) doScratch(e); },
    onPointerUp: () => { drawing.current = false; },
    onPointerCancel: () => { drawing.current = false; },
    onLostPointerCapture: () => { drawing.current = false; },
  };

  const face=isRevealed?revealedPrint(cell):null;
  const kind = KIND[cell.category] || KIND.DENARO;
  return (
    <div {...evts} role="button" aria-disabled={disabled || isRevealed} tabIndex={disabled || isRevealed ? -1 : 0}
      onKeyDown={e => {
        if (e.repeat || e.defaultPrevented || disabled || revealed.current || !["Enter","Space"].includes(e.code)) return;
        e.preventDefault();
        if (nailState === "morta") { onDeadAttempt?.(); return; }
        revealed.current = true;
        setIsRevealed(true);
        AudioEngine.scratch();
        onRevealed();
      }}
      aria-label={isRevealed ? face.name+" "+face.desc : kind.word+", gratta l’argento o premi Spazio"}
      className={"cb-card bank-strip"+(isRevealed?" is-open":"")}
      style={{ "--tone":kind.tone }}>
      {isRevealed ? <span className="bank-result" role="status"><b>{face.name}</b>{face.desc}</span> : <>
        <PixelIcon kind={CATEGORY_ICON[cell.category]} size={28}/>
        <canvas ref={canvasRef} width={290} height={110} />
        <span className="duel-progress" aria-hidden/>
      </>}
    </div>
  );
}

// ─── V2: helper effetti duello HP ────────────────────────────
const FURY_TURN = 3; // dal turno 3 il nemico va in FURIA (enrage): +danno, niente cura

// ─── TIMING BAR: minigioco tempismo (attacco / parata) ───────
// Un cursore oscilla su una barra; zona blu = PERFETTO, gialla = BUONO.
// Premi (click/spazio/tap) per fermarlo. onResult riceve "perfect"|"good"|"miss".
function TimingBar({ mode = "attack", risk, speed = 1.5, onResult, perfectWiden = 0 }) {
  const isAttack = mode === "attack";
  const theft=risk?.theft;
  const price=n=>!n?"nessuna perdita":theft?"−€"+n:n+(n===1?" danno":" danni");
  // zone (0..1) — perfectWiden allarga la zona blu (Fascia da Polso)
  const PERFECT = [0.44 - perfectWiden, 0.56 + perfectWiden];
  const GOOD = [0.26, 0.74];

  const [pos, setPos] = useState(0);
  const posRef = useRef(0);
  const dirRef = useRef(1);
  const doneRef = useRef(false);
  const rafRef = useRef(null);
  const [result, setResult] = useState(null);

  useEffect(() => {
    let last = performance.now();
    const loop = (t) => {
      const dt = Math.min(0.05, (t - last) / 1000); last = t;
      posRef.current += dirRef.current * speed * dt;
      if (posRef.current >= 1) { posRef.current = 1; dirRef.current = -1; }
      if (posRef.current <= 0) { posRef.current = 0; dirRef.current = 1; }
      setPos(posRef.current);
      if (!doneRef.current) rafRef.current = requestAnimationFrame(loop);
    };
    rafRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafRef.current);
  }, [speed]);

  const lock = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    cancelAnimationFrame(rafRef.current);
    const p = posRef.current;
    let quality = "miss";
    if (p >= PERFECT[0] && p <= PERFECT[1]) quality = "perfect";
    else if (p >= GOOD[0] && p <= GOOD[1]) quality = "good";
    AudioEngine.scratch();
    setResult(quality);
    setTimeout(() => onResult(quality), 425);
  };

  useEffect(() => {
    const onKey = (e) => { if (!e.repeat && (e.code === "Space" || e.code === "Enter")) { e.preventDefault(); lock(); } };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const said = { perfect: isAttack ? "Colpo perfetto!" : "Parata perfetta!", good: isAttack ? "Buon colpo" : "Parata parziale", miss: isAttack ? "Colpo debole" : "Parata mancata" }[result];
  const z = (n) => `${(n * 100).toFixed(1)}%`;
  return (
    <div className="cb-timing" onPointerDown={lock} role="dialog" aria-label={isAttack ? "Colpisci" : "Para"}
      style={{ "--tone": result ? (result === "miss" ? "#b32917" : "#0f2566") : isAttack ? "#b32917" : "#2b4d9c" }}>
      <div className="k-paper cb-meter k-pop">
        <h2 key={result || "go"} className={result ? "k-pop" : undefined}>{said || (isAttack ? "Colpisci!" : theft ? "Ferma il furto!" : "Para il colpo!")}</h2>
        <p>Ferma il cursore nel blu.</p>
        <div className="cb-track duel-track" style={{"--good-a":z(GOOD[0]),"--perfect-a":z(PERFECT[0]),"--perfect-b":z(PERFECT[1]),"--good-b":z(GOOD[1])}}>
          <i style={{ left: z(pos) }} />
        </div>
        <div className="cb-legend">
          <span>Rosso · {isAttack ? "metà danno" : price(risk.full)}</span>
          <span>Oro · {isAttack ? "danno pieno" : price(risk.partial)}</span>
          <span>Blu · {isAttack ? "+40% danno" : "pari e contrattacchi"}</span>
        </div>
        <span className="k-btn is-red" style={{ visibility: result ? "hidden" : "visible" }}>Fermalo <span className="k-tear">spazio</span></span>
      </div>
    </div>
  );
}


// ─── COMBAT COMPONENT — DUELLO HP ────────────────────────────
// tokenCombat (G-01): { firstHitShield } Goccia di Mercurio · { stealMult } Sassolino
export function CombatView({ onRecord, onChangeCard, onCut, onTear, enemy, node, biome, player, onEnd, onNailDamage, onNailHeal, onCellScratch, onGrattatoreConsumed, onDoubleShield, onCombo, onEquipGrattatore, onToolLockChange, tokenCombat = {} }) {
  // Nome mostrato all'utente: usa il flavor (displayName) se presente, altrimenti
  // la specie. Le lookup stats/pool/sprite restano su enemy.name (la specie).
  const featured = !!BOSS_SPRITE[enemy.name];
  const [tear,setTear]=useState(false);
  const [stamp,setStamp]=useState(null);
  const [hoverCard, setHoverCard] = useState(null);
  const latestNails=useRef(player.nails);
  useLayoutEffect(()=>{latestNails.current=player.nails},[player.nails]);
  useEffect(()=>{
    if(!stamp)return;
    const id=setTimeout(()=>setStamp(null),1100);
    return ()=>clearTimeout(id);
  },[stamp]);
  const [receipt, setReceipt] = useState({rows:[],loss:[],jam:0});
  const enemyLabel = enemy.displayName || enemy.name;
  // Stato dell'unghia attiva (selezionata nella sidebar) — serve per bloccare
  // la grattata quando è morta e avvisare di sceglierne una sana.
  const activeNailState = player.nails?.[player.activeNail]?.state ?? "sana";
  const [deadNailWarn, setDeadNailWarn] = useState(false);
  // Timer in un ref: come proprietà della funzione (ricreata a ogni render)
  // il clearTimeout non trovava mai il timer precedente.
  const deadNailTimer = useRef(null);
  const warnDeadNail = () => {
    setDeadNailWarn(true);
    clearTimeout(deadNailTimer.current);
    deadNailTimer.current = setTimeout(() => setDeadNailWarn(false), 2000);
  };
  const [committed,setCommitted]=useState(null);
  const gear=committed || (combatToolAllowed(player.equippedGrattatore,enemy.isBoss)?player.equippedGrattatore:null);
  const grEffect = gear?.effect;
  const guaranteedParryLeftRef = useRef(true); // 1 sola volta a fight
  // Fascia da Polso (grattatore) + Maneki Neko (reliquia, "+10% vincita su TUTTE le carte"
  // → qui si traduce in zona PERFETTO più larga) si sommano.
  const perfectWiden = (grEffect === "widePerfect" ? (gear.value || 0.06) : 0)
    + (hasRelic(player, "globalWinBoost") ? 0.04 : 0);
  // Ogni fonte assorbe un colpo distinto. Il furto e la parata perfetta
  // si risolvono prima di consumare la protezione.
  const protections = useRef([
    hasRelic(player,"firstHitShield") && "Occhio di Tigre",
    tokenCombat.firstHitShield && "Goccia di Mercurio"
  ].filter(Boolean));
  // ELITE: nodi ★ — non solo loot ×2 (in handleCombatEnd) ma anche fight più
  // dura. Scala HP/scudo e aggiunge +1 step ai colpi nemici (isEliteFight sotto).
  const isEliteFight = !!enemy.isElite;
  const baseStats = ENEMY_STATS[enemy.name] || DEFAULT_ENEMY_STATS;
  const stats = isEliteFight
    ? { hp: Math.round(baseStats.hp * 1.4), shieldPerDef: Math.round(baseStats.shieldPerDef * 1.3) }
    : baseStats;

  const [enemyMaxHp] = useState(stats.hp + (enemy.extraHp || 0));
  const [enemyHp, setEnemyHp] = useState(enemyMaxHp);
  const [enemyShield, setEnemyShield] = useState(0);

  const [phase, setPhase] = useState("intro"); // intro | player | turnEnd | win
  const [turn, setTurn] = useState(1);
  const changed=useRef(false);
  const [hand, setHand] = useState([]); // 9 carte, 3 giocate
  const [revealedIdxs, setRevealedIdxs] = useState([]); // indici già grattati
  const [loot, setLoot] = useState(0); // € bottino accumulato
  const victoryTokenMult = player.tokens ? rewardMultiplier(player.tokens, { elite: isEliteFight }) : 1;
  const victoryBase = Math.max(combatFloor(node?.type,biome),loot);
  const victoryElite = roundMoney(victoryBase * (isEliteFight ? 2 : 1));
  const victoryTotal = roundMoney(victoryElite * victoryTokenMult);
  const [log, setLog] = useState([]); // righe dello scontrino
  const [enemyPlan, setEnemyPlan] = useState([]); // carte nemico del turno
  const [enemyHitFlash, setEnemyHitFlash] = useState(0);
  // Colpo PERFETTO: payoff visivo dedicato (flash bianco + scatto di scala sullo
  // sprite). Prima il minigioco di tempismo meglio riuscito produceva solo testo
  // e lo stesso nudge di 4px del colpo normale.
  const [perfectHit, setPerfectHit] = useState(0); // 0 | id incrementale (per riavviare l'animazione)
  const perfectId = useRef(0);
  const [painFlash, setPainFlash] = useState(0);
  const [activeTiming, setActiveTiming] = useState(null); // {mode, onResult} minigioco tempismo
  const [currentExchange, setCurrentExchange] = useState(-1); // scambio in corso (per telegrafo)
  const [busy, setBusy] = useState(false); // uno scambio è in risoluzione → blocca la grattata delle altre carte
  // La fascia e il guanto da boss si impegnano alla prima carta risolta.
  // Durante la risposta impediamo lo scambio anche dallo zaino e dalla mano.
  const gearLocked=!!committed || phase==="win" || (busy && phase==="player");
  useLayoutEffect(()=>{onToolLockChange?.(gearLocked)},[gearLocked,onToolLockChange]);
  useLayoutEffect(()=>()=>onToolLockChange?.(false),[onToolLockChange]);
  const [coins, setCoins] = useState([]); // monete che volano
  const [floaters, setFloaters] = useState([]); // numeri/testi fluttuanti {id, text, color, zone, big, dx, dy}
  const [shake, setShake] = useState(null); // null | "light" | "heavy" — screen shake su danno subìto
  const coinId = useRef(0);
  const floaterId = useRef(0);
  const dead = useRef(false);

  // Sconfitta = 0 unghie vive, coerente col parent (che va in gameOver).
  // Le unghie arrivano aggiornate dal parent DOPO onNailDamage: il vecchio
  // checkDefeat() leggeva le props del render precedente e non vedeva mai
  // il colpo appena subito.
  const aliveNails = player.nails.filter(n => n.state !== "morta").length;
  useEffect(() => { if (aliveNails <= 0) dead.current = true; }, [aliveNails]);

  // Refs per applicazione LIVE degli effetti (accumulo sincrono, poi mirror in state)
  const hpRef = useRef(enemyMaxHp);
  const shieldRef = useRef(0);
  const lootRef = useRef(0);
  const atkDmgRef = useRef(0);     // danno d'attacco cumulato (per combo)
  const playedRef = useRef([]);    // indici giocati questo turno
  const turnLogRef = useRef([]);   // log del turno (cresce live)
  const resolvingRef = useRef(false);

  // Il piano nemico cambia ogni turno, le carte del boss solo a tavolo vuoto.
  const dealTurn = () => {
    // Lo scudo nemico vale per il turno in cui viene giocato. Accumulandosi da un
    // turno all'altro (+16/+26 a carta DIFESA) i duelli coi boss andavano in
    // stallo: il Romanaccio arrivava a 83 di scudo al turno 17 e dal boss non si
    // può scappare, quindi la run restava bloccata.
    shieldRef.current = 0; setEnemyShield(0);
    setHand(dealDuelHand(hand,playedRef.current,enemy.isBoss));
    setHoverCard(null);
    playedRef.current = [];
    setRevealedIdxs([]);
    atkDmgRef.current = 0;
    turnLogRef.current = []; setLog([]);
    resolvingRef.current = false; setBusy(false);
    setCurrentExchange(-1);
    const plan = generateCombatCard(false, enemy.name).cells;
    setEnemyPlan(plan);
    setReceipt({rows:[],loss:[],jam:0});
    setStamp(null);
  };

  const terms = {
    loot, fury: Math.max(0, turn - FURY_TURN + 1), elite: isEliteFight,
    theftMultiplier: tokenCombat.stealMult ?? 1, shield: stats.shieldPerDef,
    armor: player.noCombatDegradeMeta, firstShield: protections.current.length>0,
    immune: enemy.isBoss && (grEffect === "bossShield" || player.guantoBossActive),
  };
  const startCombat = () => { setPhase("player"); dealTurn(); };

  // ── Reveal di una carta = uno SCAMBIO: player agisce, poi il nemico risponde ──
  const onCellRevealed = (idx) => {
    if (phase !== "player" || resolvingRef.current || dead.current || hpRef.current <= 0) return;
    if (!hand[idx] || playedRef.current.includes(idx) || playedRef.current.length >= 3) return;
    const exchangeIdx = playedRef.current.length; // 0,1,2
    const isLast = exchangeIdx >= 2;
    setStamp(null);
    if (featured) {
      const row = lineFor(enemyPlan[exchangeIdx],terms);
      setReceipt(r => ({...r, rows: [...r.rows,row]}));
    }
    playedRef.current = [...playedRef.current, idx];
    setRevealedIdxs([...playedRef.current]);
    setCurrentExchange(exchangeIdx);
    resolvingRef.current = true; setBusy(true); // blocca lo scratch delle altre carte durante lo scambio
    const cell = hand[idx];


    setHoverCard(null);
    const tactic=tactics[idx];
    const special=tactic.special;
    if (tactic.cost) {
      // La condizione e la spesa guardano lo stesso bottino dell’anteprima.
      applyPlayerImmediate({loot:-tactic.cost,log:"Rilancio · −€"+tactic.cost+" dal bottino."});
    }
    const r = resolvePlayerCell(cell,{damaged:player.nails.some(isDamagedNail),loot:lootRef.current});
    if(cell.edition)pushLog(EDITIONS[cell.edition].name+" "+printFactor(cell.edition)+" · "+revealedPrint(cell).name+(r.dmg?" · "+r.dmg+" danni base":""));
    const defense=defenseAgainst(r, tear ? null : enemyPlan[exchangeIdx], grEffect==="guaranteedParry" && guaranteedParryLeftRef.current);
    const isAttack = cell.category === "COMBATTIMENTO" && r.dmg > 0;
    const use=duelToolUse(gear,{isBoss:enemy.isBoss,attack:isAttack,perfectParry:defense==="perfect"});
    if(use==="duel"&&!committed)setCommitted(gear);
    if(defense==="perfect")guaranteedParryLeftRef.current=false;
    onCellScratch?.(!!use);
    if(use==="card")onGrattatoreConsumed?.({notifyUses:true});
    applyPlayerImmediate(r);
    if(special){
      if(special.cash)applyPlayerImmediate({loot:special.cash,log:special.cash===12?"Dividendo · +€12.":"Corsa pulita · +€18."});
      if(special.shield){
        applyPlayerImmediate({enemyShield:special.shield,log:"Tassametro · +8 scudo al rivale."});
        spawnFloater("Scudo +8",FX.block,"enemy");
      }
      if(special.breakShield){
        shieldRef.current=0;setEnemyShield(0);
        AudioEngine.perfectHit?.();
        pushLog("Scaglia spezzata · "+special.direct+" danni diretti.");
        dealDamage(special.direct,true,true);
      }
      if(special.cancelExtra){
        setReceipt(r=>({...r,extraStopped:true}));
        pushLog("Mano morta · quarta mossa annullata.");
        AudioEngine.duelParry("napoletano");
        spawnFloater("IV ANNULLATA",FX.good,"enemy",true);
      }
      if(special.breakShield||special.cancelExtra||special.cash===18)onCombo?.();
    }
    if(tear){
      setTear(false);
      onTear();
      const boosted=player.bossTear>1;
      imprint(enemyPlan[exchangeIdx],"Strappata",boosted?"15 danni diretti":"Mossa annullata","safe");
      AudioEngine.duelParry(BOSS_SPRITE[enemy.name]);
      pushLog("Strappo · "+enemyPlan[exchangeIdx].name+" annullata"+(boosted?", 15 danni diretti.":"."));
      if(boosted)dealDamage(TEAR_DAMAGE,true,true);
      if(hpRef.current<=0){winNow();return;}
    }
    if(hpRef.current<=0){winNow();return;}
    if(tactic.active){
      if(tactic.cash) applyPlayerImmediate({loot:tactic.cash,log:"Taglia · +€"+tactic.cash+" dopo Attacco."});
      if(tactic.direct){
        pushLog(tactic.name+" · "+tactic.direct+" danni diretti.");
        dealDamage(tactic.direct,true,true);
      }
      if(tactic.pierce)pushLog("Affondo · ignori lo scudo.");
      if(tactic.direct || tactic.cash || tactic.bonus)onCombo?.();
      spawnFloater(tactic.name,FX.block,"player");
    }

    if (isAttack) {
      // Minigioco di tempismo: colpisci al momento giusto
      setTimeout(()=>setActiveTiming({
        mode: "attack",
        onResult: (quality) => {
          setActiveTiming(null);
          applyAttackDamage(tactic, r, quality);
          proceedToEnemy(exchangeIdx, isLast, defense, tactic);
        },
        perfectWiden,
      }),CARD_READ_MS);
    } else {
      // Nessun attacco da temporizzare → passa direttamente al nemico
      setTimeout(() => proceedToEnemy(exchangeIdx, isLast, defense, tactic), CARD_READ_MS);
    }
  };

  // Danno d'attacco modulato dal tempismo
  const applyAttackDamage = (tactic, r, quality) => {
    const mult = quality === "perfect" ? 1.4 : quality === "good" ? 1.0 : 0.5;
    let dmg = Math.max(1, Math.round(r.dmg * mult));
    // Coltello Affilato: +50% sulla PROSSIMA carta ATTACCO grattata, poi si consuma.
    if (grEffect === "atkBoost") {
      const boosted = Math.round(dmg * (1 + (gear.value || 0.5)));
      pushLog(`Coltello Affilato: da ${dmg} a ${boosted} danni.`);
      dmg = boosted;
    }
    const adjusted=viceAttack(player,dmg);
    if(adjusted!==dmg)pushLog("Ripicca · attacco da "+dmg+" a "+adjusted+".");
    dmg=adjusted;
    if(tactic.bonus){
      dmg+=tactic.bonus;
      pushLog((tactic.source || "Carica")+" · +"+tactic.bonus+" danni.");
    }
    atkDmgRef.current += dmg;
    const isPerfect = quality === "perfect";
    if (isPerfect) {
      pushLog(`Colpo perfetto: ${dmg} danni.`);
      AudioEngine.perfectHit?.();
      spawnFloater("PERFETTO!", FX.good, "enemy", true);
      // Payoff dedicato: flash bianco + scatto di scala sullo sprite nemico.
      // (Il vecchio setEnemyHitFlash(1.4) veniva comunque sovrascritto da
      // dealDamage con 1, quindi a schermo il perfetto era indistinguibile.)
      perfectId.current += 1;
      setPerfectHit(perfectId.current);
      setTimeout(() => setPerfectHit(0), 620);
    } else if (quality === "good") pushLog(`Buon colpo: ${dmg} danni.`);
    else pushLog(`Colpo debole: ${dmg} danni.`);
    flyCoins(2);
    dealDamage(dmg, isPerfect, tactic.pierce);
  };

  // Dopo l'azione del player, il nemico risponde per questo scambio
  const proceedToEnemy = (exchangeIdx, isLast, defense, tactic) => {
    // Combo: se le 3 carte giocate sono tutte attacchi → bonus
    if (isLast) {
      const played = playedRef.current.map(i => hand[i]).filter(Boolean);
      if (played.length === 3 && played.every(c => c.category === "COMBATTIMENTO") && atkDmgRef.current > 0) {
        const bonus = Math.round(atkDmgRef.current * 0.25);
        pushLog(`Tre attacchi di fila: +${bonus} danni.`);
        onCombo?.();
        dealDamage(bonus, true);
      }
    }
    if (hpRef.current <= 0) { winNow(); return; }

    if(tear){
      setTimeout(()=>finishExchange(exchangeIdx,isLast),300);
      return;
    }
    const ec = enemyPlan[exchangeIdx];
    const edition=hand[playedRef.current[exchangeIdx]]?.edition;
    const isEnemyAttack = ec && ec.category === "COMBATTIMENTO";
    if (isEnemyAttack) {
      // FORTEZZA: blocco garantito, a prescindere dal tempismo (nessun minigioco).
      if (defense==="guard") {
        imprint(ec,"Bloccato","Fortezza","safe");
        pushLog("La Fortezza ferma il colpo.");
        setTimeout(() => finishExchange(exchangeIdx, isLast), 290);
        return;
      }
      // Guanto di Ferro: la prima parata della fight è automaticamente PERFETTA
      if (defense==="perfect") {
        pushLog("Guanto di Ferro: parata perfetta.");
        applyEnemyAttack(ec, "perfect",edition);
        setTimeout(() => finishExchange(exchangeIdx, isLast), 340);
        return;
      }
      if (defense==="timed") {
        setActiveTiming({
          mode: "parry", risk:duelRisk(ec,terms,lootRef.current),
          onResult: (quality) => {
            setActiveTiming(null);
            applyEnemyAttack(ec, quality,edition);
            finishExchange(exchangeIdx, isLast);
          },
          perfectWiden,
        });
      } else {
        // Nessuna difesa giocata → l'attacco colpisce pieno, senza minigioco.
        applyEnemyAttack(ec, "miss");
        setTimeout(() => finishExchange(exchangeIdx, isLast), 340);
      }
    } else {
      // Difesa/cura nemico
      if (tactic.cancel) {
        const name = ec.category==="DIFESA" ? "Scudo annullato" : "Cura annullata";
        imprint(ec,name,tactic.name,"safe");
        AudioEngine.parry?.();
        pushLog(tactic.name+" · "+name.toLowerCase()+".");
      } else if (ec) applyEnemyNonAttack(ec);
      setTimeout(() => finishExchange(exchangeIdx, isLast), 290);
    }
  };

  const recordResponse = (card,text) => {
    const i = enemyPlan.indexOf(card);
    setReceipt(r => {
      const rows=r.rows.slice();
      rows[i]=text;
      return {...r,rows};
    });
  };

  const imprint=(card,headline,reply,ink)=>{
    recordResponse(card,headline);
    setStamp({headline,reply,ink,index:enemyPlan.indexOf(card)});
  };

  const applyEnemyNonAttack = (c) => {
    if (c.category === "DIFESA") {
      shieldRef.current += stats.shieldPerDef; setEnemyShield(shieldRef.current);
      recordResponse(c,"Scudo +"+stats.shieldPerDef);
      pushLog(`${enemyLabel} alza lo scudo di ${stats.shieldPerDef}.`);
    } else if (c.category === "DENARO") {
      if (turn >= FURY_TURN) {
        // FURIA: troppo agitato per curarsi — colpo a vuoto, puoi bruciarlo
        recordResponse(c,"Cura sospesa");
        pushLog(`${enemyLabel} è in furia: non si cura.`);
      } else {
        const healAmt = Math.round((c.value || 20) * 0.35);
        const gained = Math.min(enemyMaxHp-hpRef.current,healAmt);
        hpRef.current += gained; setEnemyHp(hpRef.current);
        recordResponse(c, gained ? "Vita +" + gained : "Vita già piena");
        pushLog(gained ? `${enemyLabel} recupera ${gained} di vita.` : "Cura sprecata. Il rivale è già al massimo.");
      }
    } else {
      // attacco bloccato da carta scudo del player
      pushLog("Colpo fermato.");
    }
  };

  // Attacco nemico risolto dal tempismo di parata
  const applyEnemyAttack = (c, quality, edition) => {
    const risk=duelRisk(c,{...terms,firstShield:protections.current.length>0},lootRef.current);
    const steal = requested => {
      const value = requested;
      lootRef.current -= value;
      setLoot(lootRef.current);
      imprint(c,value?"Furto −€"+value:"Furto €0",quality==="good"?"Parata parziale":value?"Dal bottino":"Bottino vuoto",value?"red":"safe");
      if (featured && value) {
        const i = enemyPlan.indexOf(c);
        setReceipt(r => ({...r, loss:{...r.loss,[i]:value}}));
      }
      pushLog(!value ? "Bottino vuoto. Nessun furto." : quality === "good"
        ? `Parata a metà: ti ruba solo €${value}.` : `${enemyLabel} ti ruba €${value} dal bottino.`);
      if (value) spawnFloater(`−€${value}`, FX.bad, "loot");
    };
    if (quality === "perfect") {
      const counter=viceCounter(player,edition);
      imprint(c,"Parata perfetta","Risposta · "+counter+" danni","safe");
      if (featured) {
        AudioEngine.duelParry(BOSS_SPRITE[enemy.name]);
        setReceipt(r => ({...r, jam:r.jam+1}));
      }
      // Annulla il danno + contrattacco
      onRecord?.("Parata perfetta contro "+enemyLabel+".",undefined,"defend");
      pushLog("Parata perfetta: nessun danno.");
      AudioEngine.parry?.();
      spawnFloater("PARATA!", FX.block, "player", true);
      if(hasVice(player,"ripicca"))pushLog("Ripicca · contrattacco doppio.");
      if(hasRelic(player,"mirrorParry"))pushLog("Specchio di Venere · +7 danni.");
      pushLog(`Contrattacco: ${counter} danni.`);
      dealDamage(counter);
      if (hpRef.current <= 0) { winNow(); return; }
      return;
    }
    const partial=quality==="good";
    if(risk.theft){
      steal(partial?risk.partial:risk.full);
      return;
    }
    if(protections.current.length>0){
      const shieldLabel=protections.current.shift();
      if(shieldLabel==="Goccia di Mercurio" && hasRelic(player,"firstHitShield"))onDoubleShield?.();
      imprint(c,"Protetto",shieldLabel,"safe");
      pushLog(shieldLabel+" ferma il colpo.");
      spawnFloater("SALVO!",FX.gold,"player",true);
      return;
    }
    const penalty=gloveShield({...terms,firstShield:protections.current.length>0},risk,quality);
    if(penalty){
      shieldRef.current+=penalty;
      setEnemyShield(shieldRef.current);
      imprint(c,"Guanto","Scudo rivale +"+penalty,"blue");
      pushLog("Guanto · nessun danno. Scudo rivale +"+penalty+".");
      spawnFloater("Scudo +"+penalty, FX.block,"enemy");
      return;
    }
    // L'usura della carta e la cura di Adrenalina sono già state applicate.
    // Seguiamo la stessa priorità della mano per contare solo i danni effettivi,
    // compresa la seconda risposta consecutiva del Napoletano.
    const steps=partial?risk.partial:risk.full;
    const before=latestNails.current;
    const {nails,hits}=nailImpact(before,steps,duelDamage);
    const broken=before.some((n,i)=>duelArmor(n) && !duelArmor(nails[i]));
    const cracked=before.some((n,i)=>duelArmor(n)>duelArmor(nails[i]));
    if(cracked)pushLog(broken?"Impianto rotto · unghia scoperta.":"Corazza danneggiata.");
    latestNails.current=nails;
    onNailDamage?.(partial?1:risk.baseSteps);
    const label=hits?(hits===1?"−1 stato":"−"+hits+" stati"):"Protetto";
    const why=partial?"Parata parziale":hits?"Colpo pieno":"Danno assorbito";
    imprint(c,label,why,hits?"red":"safe");
    spawnFloater(hits?label:broken?"IMPIANTO ROTTO":cracked?"CORAZZA":"SALVO!",hits?FX.bad:FX.gold,"player",!partial);
    pushLog(hits?why+". Perdi "+hits+(hits===1?" stato.":" stati."):"Colpo assorbito.");
    if(!hits)return;
    if(partial)AudioEngine.nailCrack?.();else AudioEngine.painScream?.();
    setPainFlash(partial ? .3 : .5);
    setTimeout(()=>setPainFlash(0),partial?350:500);
    triggerShake(hits>=2?"heavy":"light");
  };

  const finishExchange = (exchangeIdx, isLast) => {
    // Nemico già al tappeto (contrattacco della parata perfetta): la vittoria è
    // in arrivo. Prima lo scambio proseguiva: si potevano grattare altre carte,
    // le carte nemico extra colpivano ancora e col Guanto di Ferro il turnEnd
    // arrivava dopo la vittoria e la sovrascriveva.
    if (hpRef.current <= 0) return;
    if (dead.current) { setPhase("turnEnd"); return; }
    if (isLast) {
      if(enemyPlan.length>3 && bossEffect(enemy.name,playedRef.current.map(i=>hand[i]),turn,hpRef.current,enemyMaxHp).cancelExtra){
        setCurrentExchange(3);
        setReceipt(r=>({...r,rows:[...r.rows,"Annullata"]}));
        setTimeout(()=>setPhase("turnEnd"),400);
        return;
      }
      // Carte nemico extra (es. 4a del Napoletano) si risolvono senza parata
      for (let k = 3; k < enemyPlan.length; k++) {
        setCurrentExchange(k);
        const row = lineFor(enemyPlan[k],{...terms,firstShield:protections.current.length>0});
        setReceipt(r => ({...r, rows:[...r.rows,row]}));
        AudioEngine.duelCue("napoletano",1.3);
        const ec = enemyPlan[k];
        if (ec.category === "COMBATTIMENTO") applyEnemyAttack(ec, "miss");
        else applyEnemyNonAttack(ec);
      }
      setTimeout(() => setPhase("turnEnd"), enemyPlan.length>3 ? 950 : 400);
    } else {
      // Avanza l'evidenziazione allo scambio SUCCESSIVO (quello ancora da grattare),
      // così il player sa cosa arriva. Lo scambio appena risolto diventa ✓ fatto.
      setCurrentExchange(-1);
      resolvingRef.current = false; setBusy(false); // sblocca lo scratch per la prossima carta
    }
  };

  const flyCoins = (n) => {
    const batch = Array.from({ length: Math.min(8, Math.max(1, n)) }, () => ({
      id: coinId.current++,
      dx: (Math.random() - 0.5) * 120,
      dy: -40 - Math.random() * 80,
      rot: (Math.random() - 0.5) * 180,
    }));
    setCoins(prev => [...prev, ...batch]);
    setTimeout(() => setCoins(prev => prev.filter(c => !batch.find(b => b.id === c.id))), 1100);
  };

  // Testo/numero fluttuante ancorato a una zona: "enemy" | "player" | "loot"
  // Più floater possono nascere nello stesso istante e sulla stessa zona (es.
  // "PERFETTO!" + il numero di danno): senza scarto si sovrapponevano pixel su
  // pixel e ne restava leggibile uno solo.
  const spawnFloater = (text, color, zone = "enemy", big = false) => {
    const id = floaterId.current++;
    setFloaters(prev => {
      const sameZone = prev.filter(f => f.zone === zone).length;
      return [...prev, {
        id, text, color, zone, big,
        dx: (id % 2 ? 1 : -1) * (10 + sameZone * 16),
        dy: sameZone * 20,
      }];
    });
    setTimeout(() => setFloaters(prev => prev.filter(f => f.id !== id)), 1100);
  };
  // "heavy" = colpo pesante / FURIA (screenShake pieno). "light" = colpo subìto
  // normale: prima non scuoteva affatto, ora c'è una scossa breve e contenuta.
  const triggerShake = (intensity = "heavy") => {
    setShake(intensity);
    setTimeout(() => setShake(null), intensity === "heavy" ? 380 : 240);
  };

  // Aggiunge una riga al log del turno (mostrato live in turnEnd)
  const pushLog = (text) => {
    turnLogRef.current = [...turnLogRef.current, text];
    setLog(turnLogRef.current);
  };

  // Applica danno all'HP nemico (scudo prima, poi HP). Aggiorna gli state per il render.
  // `big` alza il numero fluttuante a taglia "critica" (colpo perfetto / combo).
  const dealDamage = (d, big = false, pierce = false) => {
    let remaining = player.godMode ? d*3 : d;
    const rawHit=remaining;
    if (!pierce && shieldRef.current > 0) {
      const absorbed = Math.min(shieldRef.current, remaining);
      shieldRef.current -= absorbed; remaining -= absorbed;
      setEnemyShield(shieldRef.current);
      if (absorbed > 0) {
        pushLog(`Il suo scudo assorbe ${absorbed}.`);
        // Anche il danno mangiato dallo scudo ha un suo numero: senza, il colpo
        // sembrava semplicemente non essere avvenuto.
        spawnFloater(`Scudo ${absorbed}`, FX.block, "enemy");
      }
    }
    if(rawHit>0){
      const lost=Math.min(hpRef.current,remaining);
      const blocked=rawHit-remaining;
      onRecord?.(enemyLabel+" · "+(lost?"−"+lost+" vita":"colpo bloccato")+(blocked?" · scudo −"+blocked:"")+".",undefined,"attack");
    }
    if (remaining > 0) {
      hpRef.current = Math.max(0, hpRef.current - remaining);
      setEnemyHp(hpRef.current);
      AudioEngine.hitEnemy?.(); // suono impatto
      setEnemyHitFlash(1); setTimeout(() => setEnemyHitFlash(0), 350);
      // Numero di danno rosso che sale e sfuma sul nemico — stesso pattern dei
      // floater di oro/cura; la barra HP da sola (transition 0.4s) non bastava.
      spawnFloater(`−${remaining}`, big ? FX.white : FX.bad, "enemy", big);
    }
  };

  // Applica gli effetti NON-danno di una carta player (bottino/cura/difesa/self).
  // Il danno d'attacco è gestito a parte da applyAttackDamage (dopo il minigioco).
  const applyPlayerImmediate = (r) => {
    if (r.loot) {
      const spent=Math.min(lootRef.current,Math.max(0,-r.loot));
      lootRef.current = Math.max(0, lootRef.current + r.loot);
      setLoot(lootRef.current);
      if (r.loot > 0) { flyCoins(Math.ceil(r.loot / 6)); AudioEngine.cash?.(); spawnFloater(`+€${r.loot}`, FX.gold, "loot"); }
      else if(spent>0) { spawnFloater(`−€${spent}`, FX.bad, "loot"); }
    }
    if (r.heals) {
      onNailHeal?.(r.heals);
      AudioEngine.heal?.(); spawnFloater("Unghia sana", FX.good, "player");
    }
    if (r.enemyShield) { shieldRef.current += r.enemyShield; setEnemyShield(shieldRef.current); }
    if (r.self) { onNailDamage?.(r.self); setPainFlash(0.35); setTimeout(() => setPainFlash(0), 400); triggerShake("light"); }
    if (r.log) pushLog(r.log);
  };

  const winNow = () => {
    setActiveTiming(null);
    pushLog(`${enemyLabel} è al tappeto!`);
    AudioEngine.win?.();
    setTimeout(() => setPhase("win"), 600);
  };

  // Una sola transizione dopo la risoluzione, anche se cambiano gli effetti sul giocatore.
  const advance = useRef(null);
  advance.current = () => {
    if (dead.current || hpRef.current <= 0 || phase !== "turnEnd") return;
    setTurn(t => t + 1);
    setPhase("player");
    dealTurn();
  };

  useEffect(() => {
    if (phase !== "turnEnd" || !aliveNails) return;
    const timer = setTimeout(() => advance.current(), 740);
    return () => clearTimeout(timer);
  }, [phase, aliveNails]);

  const finishWin = () => {
    onEnd({
      won: true,
      rival:enemy.name,
      duelGear:committed,
      playerMoney: loot,
      nailHeals: 0,    // già applicate live via onNailHeal (mantenuto: letto in handleCombatEnd)
      winNail: true,
    });
  };

  // FURIA: suono drammatico quando il nemico entra in enrage
  useEffect(() => {
    if (turn === FURY_TURN) { AudioEngine.bossEntrance?.(); triggerShake(); }
  }, [turn]);

  const inFury = turn >= FURY_TURN;

  // Spacebar: prosegui fasi
  const spaceRef = useRef(null);
  spaceRef.current = () => {
    if (phase === "intro") startCombat();
    else if (phase === "win") finishWin();
  };
  useEffect(() => {
    const onKey = (e) => { if (e.code !== "Space" || e.repeat || e.defaultPrevented || e.target.closest?.("button,input,[role=button]:not([aria-disabled=true])")) return; e.preventDefault(); spaceRef.current?.(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const hpPct = Math.max(0, Math.round((enemyHp / enemyMaxHp) * 100));

  // Floater per zona (ancoraggi in % nel container combat)
  const FLOATER_ANCHOR = {
    enemy: { left: featured ? "17%" : "42%", top: featured ? "26%" : "6%" },
    loot: { left: "88%", top: featured ? "14%" : "82%" },
    player: { left: "24%", top: "38%" },
  };

  const moveOf = (ec) => {
    if (ec.category === "DIFESA") return ["Parata", `Assorbe ${stats.shieldPerDef} danni`];
    if (ec.category === "DENARO") return inFury ? ["Cura", "Cura sospesa"] : ["Cura", `Rivale +${Math.round((ec.value || 20) * 0.35)} vita`];
    const risk=duelRisk(ec,terms,loot);
    return risk.theft?["Furto","Fino a €"+risk.limit]:["Attacco",risk.full?risk.full+(risk.full===1?" danno":" danni"):"Colpo protetto"];
  };
  const activeEx = currentExchange >= 0 ? currentExchange : revealedIdxs.length;
  const nextMove = phase === "player" && !tear && !(receipt.extraStopped && activeEx === 3) ? enemyPlan[activeEx] : null;
  const reserve=hand.filter((card,i)=>card && !revealedIdxs.includes(i));
  const available=new Set(reserve.map(card=>card.category));
  const played= revealedIdxs.map(i=>hand[i]);
  const rule=featured && bossRule(enemy.name,played,turn,enemyHp,enemyMaxHp);
  const tactics=hand.map(card=>{
    if(!card)return null;
    const tactic=previewTactic(card,{
    previous:hand[revealedIdxs.at(-1)], move:nextMove, loot, shield:enemyShield,
    last:activeEx>=2, fury:terms.fury
    });
    if(!rule)return tactic;
    const special=bossEffect(enemy.name,[...played,card],turn,enemyHp,enemyMaxHp);
    const cue=special.cancelExtra?"Fermi la quarta":special.shield?"Rivale +8 scudo":
      special.breakShield?"Scudo rotto · "+special.direct+" danni":special.cash?"+€"+special.cash:"";
    return {...tactic,special,cue};
  });
  const advice=tear?{headline:"Strappo"+(player.bossTear>1?" · 15 danni":""),reply:"Gioca per annullare la mossa",ink:"safe"}:duelNotice(nextMove,terms,loot,available,activeEx===3);
  const revocable=tactics.find((t,i)=>t?.cancel&&!revealedIdxs.includes(i));
  const preview=!busy && tactics[hoverCard];
  const displayStamp=!preview && !tear && stamp;
  const slip=displayStamp || advice;
  const slipStep=displayStamp?.index ?? activeEx;
  const counterHint=revocable?.direct
    ? revocable.name+" · "+revocable.direct+" danni"+(terms.fury?"":" e stop cura")
    : revocable?.name+" annulla la mossa";
  const guidance=preview?.cue || preview?.text || (revocable && !displayStamp && activeEx<3 ? counterHint : slip?.reply);
  const alert=slip&&phase==="player"&&(
    <div className="duel-note" data-ink={slip.ink} data-stamp={!!displayStamp} role="status" aria-atomic="true">
      <div key={turn+"-"+slipStep+"-"+!!displayStamp} className="duel-note-line">
        <small>{slipStep===3?"4ª EXTRA":(slipStep+1)+" / 3"}</small>
        <strong>{slip.headline}</strong>
        <span>{busy&&!displayStamp&&activeEx<3?"In corso…":guidance}</span>
      </div>
    </div>
  );
  const sprite = `spr-${enemySpriteKey(enemy)}`;
  const line=({ladro:"La prima mano che ho preso portava ancora la fede.",
    spacciatore:"Ti avevo detto di venire da solo. Chi è quello dietro di te?",
    poliziotto:"Le impronte le abbiamo già. Ci mancano le dita.",
    miniboss:"Vedi i nomi incisi qui sotto? Li ho battuti tutti."})[enemySpriteKey(enemy)];

  const effects = floaters.map(f => {
    const a = FLOATER_ANCHOR[f.zone] || FLOATER_ANCHOR.enemy;
    return <div key={f.id} className={`cb-float${f.big ? " is-big" : ""}`} style={{ color: f.color, left: `calc(${a.left} + ${f.dx || 0}px)`, top: `calc(${a.top} + ${f.dy || 0}px)` }}>{f.text}</div>;
  });
  const tools = <>
        <CombatTools player={player} boss={enemy.isBoss} onEquip={onEquipGrattatore}
          locked={gearLocked} committed={committed} parryUsed={!guaranteedParryLeftRef.current}/>
        <Receipt emptyText="Scegli una carta e gratta l’argento. Qui vedrai l’esito di ogni scambio." log={log.map((text, i) => ({ id: i + 1, text }))} />
  </>;
  const cutAvailable=featured && enemy.isBoss && player.bossCut && onCut && phase==="player" && !busy && !revealedIdxs.length;
  const tearAvailable=featured && enemy.isBoss && player.bossTear>0 && onTear && phase==="player" && !busy && activeEx<3;
  const cut=(cutAvailable||tearAvailable) ? <section className="bk-slips">
    {cutAvailable && <button className="bk-cut" type="button" data-audio="card" disabled={tear}
    aria-label="Taglio · sposta in fondo la prima mossa del boss, una volta"
    onClick={()=>{
      if(resolvingRef.current || playedRef.current.length)return;
      setHoverCard(null);
      setEnemyPlan(cutPlan);
      onCut();
    }}>Taglio <span>Prima mossa in fondo</span></button>}
    {tearAvailable && <button className="bk-cut bk-tear" type="button" data-audio="card" aria-pressed={tear}
      onClick={()=>{
        if(resolvingRef.current)return;
        setHoverCard(null);setStamp(null);setTear(v=>!v);
      }}>{tear?"Annulla":player.bossTear>1?"Strappo +15":"Strappo"}
      <span>{tear?"Conserva lo Strappo":"Salta la sua mossa"}</span></button>}
  </section> : null;
  const grid = (
    <div className="cb-grid">
      <DuelDeck player={player} key={Math.floor((turn-1)/3)}
        onChange={onChangeCard && canChangeCard(enemy,player) ? index=>{
          if(changed.current || phase!=="player" || busy || resolvingRef.current || playedRef.current.length>=3)return;
          const next=changeCard(hand,playedRef.current,index);
          if(next===hand)return;
          changed.current=true;
          onChangeCard();
          setHand(next);
          setHoverCard(null);
          AudioEngine.dealCards(1);
          pushLog("Cambio · −€"+CHANGE_COST+". Nessuna mossa consumata.");
        } : null} onSwap={(from,to)=>{
        if(phase!=="player" || busy || resolvingRef.current || playedRef.current.length>=3)return;
        setHand(swapDuelCards(hand,playedRef.current,from,to));
        setHoverCard(null);
      }} cutKey={player.bossCut} tactics={tactics} onPreview={setHoverCard} nextMove={nextMove} hand={hand} played={revealedIdxs} turn={turn} onPlay={onCellRevealed}
        disabled={phase!=="player" || revealedIdxs.length>=3 || busy}
        Scratch={CombatCardScratch} nailState={activeNailState} onDeadAttempt={warnDeadNail}/>
      {deadNailWarn && <div className="cb-center" style={{ pointerEvents: "none" }}><div className="st-block k-pop" style={{ position: "static" }}>Unghia morta. Scegli un altro dito.</div></div>}
      {phase === "win" && (
        <div className="cb-center">
          <section className="cb-prize k-pop k-shine" style={{ position: "relative", padding: "24px 54px 30px", textAlign: "center", minWidth: 420 }}>
            <h2 className="k-title">{featured ? "Saldo finale" : "Hai vinto!"}</h2>
            <div style={{ fontSize: 64, lineHeight: 1, color: "#ffd1eb", margin: "10px 0 6px" }}>€{fmtMoney(victoryTotal)}</div>
            <div style={{ fontSize: 18, lineHeight: 1.3, marginBottom: 18 }}>
              {victoryTotal !== victoryBase && <div>Bottino €{fmtMoney(victoryBase)}{isEliteFight ? ", doppio perché era élite" : ""}{victoryTokenMult !== 1 ? `, pedina ${victoryTokenMult > 1 ? "+" : "−"}${Math.round(Math.abs(victoryTokenMult - 1) * 100)}%` : ""}</div>}
              {victoryBase>loot && <div>Premio minimo del duello €{victoryBase}</div>}
              {!(enemy.isBoss && biome===BIOMES.length-1) && <strong className="gold-slip">{stampLine(player,node)}</strong>}
              {player.nails.some(n => n.state === "morta") && <div>Un'unghia morta torna sana.</div>}
            </div>
            <KBtn size="big" onClick={finishWin}>{victoryTotal > 0 ? "Incassa" : "Continua"}</KBtn>
          </section>
        </div>
      )}
    </div>
  );
  return (
    <div className={featured ? "bk cb" : "st-table cb"} style={{ animation: shake === "heavy" ? "screenShake 0.38s" : shake === "light" ? "screenShakeLight 0.24s" : "none" }}>
      {painFlash > 0 && <div style={{ position: "absolute", inset: 0, background: `rgba(232,57,39,${painFlash})`, pointerEvents: "none", zIndex: 50 }} />}

      {featured ? <>
        {effects}
        <BrokerStage remaining={reserve.length} available={available} extraHp={enemy.extraHp} rule={rule} played={played} tear={tear} cut={cut} boss={BOSS_SPRITE[enemy.name]} name={enemy.name} {...{phase,turn,enemyHp,enemyMaxHp,enemyShield,enemyPlan,activeEx,terms,receipt,
          startCombat,grid,tools,loot,log,busy,alert}} hit={enemyHitFlash} furyTurn={FURY_TURN}
          toolName={gear?.name}/>
      </> : <>
      <div className="cb-main" data-opening={phase==="intro"} style={{"--street":"url("+assetUrl("scene-biome-"+biome)+")"}}>
        {effects}

        <section className={`cb-foe${enemyHitFlash ? " is-hit" : ""}`} aria-label={enemyLabel}>
          {perfectHit > 0 && <span key={perfectHit} aria-hidden className="cb-ring" />}
          <div className="cb-face">
            <CastPortrait id={sprite} size="100%" />
          </div>
          <div style={{ minWidth: 0 }}>
            <div className="k-spread">
              <h2 className={enemyLabel.length>20?"long-rival":""}>{enemyLabel}</h2>
              <span className="k-row" style={{ flexWrap: "nowrap", gap: 10 }}>
                {isEliteFight && <span className="k-chip" style={{ "--tone": "#ffcf38" }}>Élite</span>}
                <span className="k-chip">Turno {turn}</span>
                {inFury ? <span className="k-stamp">Furia</span> : <span className="k-chip" style={{ "--tone": "#ffb08a" }}>Furia al turno {FURY_TURN}</span>}
              </span>
            </div>
            <div className="cb-bars">
              <span>Vita</span>
              <div className="cb-bar" style={{ "--tone": "#ff5743" }}><i style={{ width: `${hpPct}%` }} /></div>
              <b>{enemyHp}/{enemyMaxHp}</b>
              <span>Scudo</span>
              <div className="cb-bar is-thin" style={{ "--tone": "#8fc4ff" }}><i style={{ width: `${Math.min(100, enemyShield)}%` }} /></div>
              <b>{enemyShield}</b>
            </div>
          </div>
        </section>

        {phase === "intro" ? (
          <section className="cb-confront">
            <blockquote>«{line}»</blockquote>
            <div className="cb-terms">
              <strong>Tre grattate per turno</strong>
              {[["COMBATTIMENTO","Togli vita."],["DIFESA","Ferma il colpo col tempismo."],["DENARO","Incassi se vinci."]].map(([cat,meaning])=>
                <div key={cat}><Sign category={cat} size={24}/><span>{meaning}</span></div>)}
              <p>Trascina per riordinare. Clicca per grattare. Le carte rimaste si stringono. Dopo la nona ne peschi altre nove.</p>
            </div>
          </section>
        ) : (<>
          <div className="cb-plan" aria-label="Le prossime mosse del nemico">
            {enemyPlan.slice(0, 3).map((ec, i) => {
              const [word, what] = moveOf(ec);
              const next = phase === "player" && i === activeEx;
              return (
                <div key={`${turn}-${i}`} data-stamp={!!receipt.rows[i]} className={`cb-move${next ? " is-next" : phase !== "player" || i < activeEx ? " is-done" : ""}`} style={{ "--tone": (KIND[ec.category] || KIND.DENARO).tone }}>
                  <span aria-hidden><PixelIcon kind={CATEGORY_ICON[ec.category] || "coin"} size={28} color="#fff4d6" /></span>
                  <span><b>{i + 1}. {word}</b>{receipt.rows[i]||what}</span>
                </div>
              );
            })}
          </div>
          {grid}
        </>)}

        <footer className="cb-dock">
          {alert||<span style={{ flex: 1 }}>
            {phase === "intro" ? `Se vinci, almeno €${combatFloor(node?.type,biome)} prima dei modificatori.`
              : phase === "turnEnd" ? `Turno finito. Gli restano ${enemyHp} di vita.` : ""}
          </span>}
          <span className="cb-loot">Bottino <b>€{loot}</b>
            {coins.map(c => <span key={c.id} style={{ position: "absolute", left: "50%", top: 0, animation: "coinFly 1s ease-out forwards", "--dx": `${c.dx}px`, "--dy": `${c.dy}px`, "--rot": `${c.rot}deg`, fontSize: 18, pointerEvents: "none" }}>🪙</span>)}
          </span>
          {phase === "intro" && <KBtn kind="red" size="big" onClick={startCombat}>Combatti</KBtn>}

        </footer>
      </div>

      <aside className="st-rail" aria-label="Attrezzi e registro">
        {tools}
      </aside>
      </>}

      {activeTiming && (
        <TimingBar key={activeTiming.mode + activeEx} mode={activeTiming.mode} risk={activeTiming.risk} speed={enemy.isBoss ? 1.75 : 1.45}
          onResult={activeTiming.onResult} perfectWiden={activeTiming.perfectWiden || 0} />
      )}
    </div>
  );
}
