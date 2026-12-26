import { fitFoil } from "./scratch/foil.js";
import { useState, useEffect, useRef } from "react";
import { ENEMY_STATS, DEFAULT_ENEMY_STATS, EFFECT_DAMAGE } from "../data/combat.js";
import { roll, pick } from "../utils/random.js";
import { nailCursor, isDamagedNail } from "../utils/nail.js";
import { generateCombatHand, generateCombatCard } from "../utils/combat.js";
import { SPR_BIG } from "../data/art.js";
import { BOSS_SPRITE } from "../data/biomes.js";
import { AudioEngine, ParticleSystem } from "../audio.js";
import { hasRelic } from "../utils/hasRelic.js";
import { rewardMultiplier } from "../utils/tokens.js";
import { roundMoney, fmtMoney } from "../utils/money.js";
import { Asset } from "./Asset.jsx";
import { hasAsset } from "../assets/registry.js";
import { PixelIcon, CATEGORY_ICON } from "./PixelIcon.jsx";
import { KBtn } from "./kit/Kit.jsx";
import { ToolTray, Receipt } from "./scratch/ScratchTable.jsx";
import "./combat.css";
import { BrokerStage } from "./broker/BrokerStage.jsx";
import { attackTerms, lineFor } from "./broker/ledger.js";

// Tre categorie, tre nomi, tre colori: gli stessi sulle tue carte e sulle mosse del nemico.
const KIND = {
  COMBATTIMENTO: { word: "Botta", tone: "#b32917" },
  DIFESA: { word: "Parata", tone: "#2b4d9c" },
  DENARO: { word: "Premio", tone: "#8a5a12" },
};
// Colori delle scritte che volano sul panno scuro
const FX = { good: "#7fe08f", bad: "#ff7a5f", gold: "#ffcf38", block: "#8fc4ff", white: "#fff9db" };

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
export function CombatCardScratch({ cell, index = 0, compact = false, onRevealed, disabled, nailState = "sana", onDeadAttempt }) {
  const canvasRef = useRef(null);
  const drawing = useRef(false);
  const revealed = useRef(false);
  const [isRevealed, setIsRevealed] = useState(false); // al reveal la patina sparisce del tutto
  const lastScratchSound = useRef(0); // throttle audio
  const scratchTicks = useRef(0);     // throttle del check getImageData (costoso su mobile)
  const combatNailCursor = nailCursor(nailState);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    fitFoil(canvas, 220 * 100);
    const ctx = canvas.getContext("2d");
    // Patina argento a retino, come i biglietti; il tipo di carta si legge sopra.
    for (let y = 0; y < canvas.height; y += 2) for (let x = 0; x < canvas.width; x += 2) {
      const band = ((x + y * 0.8) % 150) < 34;
      ctx.fillStyle = (x + y) % 4 === 0 ? (band ? "#d5dcdc" : "#a9b4b6") : (band ? "#eef1ea" : "#bfc8c8");
      ctx.fillRect(x, y, 2, 2);
    }
  }, []);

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
    const ctx = canvas.getContext("2d");
    ctx.globalCompositeOperation = "destination-out";
    ctx.beginPath();
    ctx.arc(x, y, 46, 0, Math.PI * 2);
    ctx.fill();
    // Polverina d'oro a ogni passata
    ParticleSystem.spawn(clientX, clientY, 18, false);
    // Suono della grattata — throttled a ogni 80ms per non spammare
    const now = Date.now();
    if (now - lastScratchSound.current > 80) {
      AudioEngine.scratch();
      lastScratchSound.current = now;
    }
    // getImageData legge tutto il canvas: throttle a 1 ogni 3 passate come in
    // ScratchCell (su mobile il touchmove spara decine di eventi al secondo).
    scratchTicks.current += 1;
    if (scratchTicks.current % 3 !== 0) return;
    const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    let transparent = 0;
    for (let i = 3; i < data.length; i += 4) if (data[i] < 100) transparent++;
    if (transparent / (canvas.width * canvas.height) > 0.30 && !revealed.current) {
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
      drawing.current = true;
      e.currentTarget.setPointerCapture(e.pointerId);
      doScratch(e);
    },
    onPointerMove: e => { if (e.isPrimary && drawing.current) doScratch(e); },
    onPointerUp: () => { drawing.current = false; },
    onPointerCancel: () => { drawing.current = false; },
    onLostPointerCapture: () => { drawing.current = false; },
  };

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
      data-tilt={disabled || isRevealed ? undefined : ""} aria-label={isRevealed ? `${cell.name} ${cell.desc}` : `${kind.word}, da grattare`}
      className={`cb-card k-tilt k-foil k-deal${isRevealed ? " is-open" : disabled ? " is-off" : ""}`}
      style={{ "--tone": kind.tone, "--i": index, cursor: disabled ? "default" : combatNailCursor }}>
      <span className="side" aria-hidden><PixelIcon kind={CATEGORY_ICON[cell.category]} size={32} color="#fff4d6" /></span>
      <div className="body">
        {isRevealed ? (
          <div className="k-pop" style={{ display: "flex", alignItems: "center", gap: 10 }}>
            {!compact && <Asset id={!cell.emoji && cell.category ? `combat-${cell.category.toLowerCase()}` : null} emoji={cell.emoji || "?"} size={38} />}
            <span><b>{(cell.name || "").replace("!", "")}</b>{cell.desc || ""}</span>
          </div>
        ) : (<>
          <canvas ref={canvasRef} width={220} height={100} />
          <span className="word" aria-hidden>{kind.word}</span>
        </>)}
      </div>
    </div>
  );
}

// ─── V2: helper effetti duello HP ────────────────────────────
const FURY_TURN = 3; // dal turno 3 il nemico va in FURIA (enrage): +danno, niente cura

// Risolve UNA carta del player → produce delta {dmg, loot, heals, self, block, dodge, log}
function resolvePlayerCell(c) {
  const val = Math.round(c.value || 0);
  switch (c.effect) {
    case "lightDamage":
      return { dmg: EFFECT_DAMAGE.lightDamage, log: null };
    case "damageNail":
      return { dmg: EFFECT_DAMAGE.damageNail, log: null };
    case "berserk":
      return { dmg: EFFECT_DAMAGE.berserk, self: 1, log: "Berserk: ti rovini un'unghia." };
    case "stealMoney": {
      const dmg = EFFECT_DAMAGE.stealMoney;
      return { dmg, loot: val, log: `Gli rubi €${val}.` };
    }
    // All-in è una carta PREMIO (DENARO): niente danni, quindi niente tempismo né combo botte
    case "allIn":
      return { loot: val, enemyShield: c.cost || 0, log: `All-in: +€${val}, ma lui alza lo scudo di ${c.cost || 0}.` };
    case "money":
      return { loot: val, log: `Premio: +€${val}.` };
    case "gamble":
      return roll(0.5)
        ? { loot: val, log: `Schedina vincente: +€${val}.` }
        : { loot: -(c.cost || 0), log: `Schedina persa: −€${c.cost || 0}.` };
    case "freeCard": {
      const prize = pick([0, 0, 8, 12, 20]);
      return prize > 0
        ? { loot: prize, log: `Grattino: +€${prize}.` }
        : { log: "Grattino: niente." };
    }
    case "heal":
      return { heals: 1, log: "Curi un'unghia." };
    case "adrenaline":
      return { heals: 1, altLoot: val, log: `Adrenalina: curi un'unghia, o prendi €${val} se sono sane.` };
    case "block":
      return { block: true, log: `${c.name.replace("!", "")}: sei in guardia.` };
    case "fortress":
      return { guard: true, loot: -(c.cost || 0), log: `Fortezza: sei al sicuro. −€${c.cost || 0}.` };
    case "dodge":
      return { dodge: 1, log: `${c.name.replace("!", "")}: sei in guardia.` };
    default:
      return { log: `${c.name}` };
  }
}


// ─── TIMING BAR: minigioco tempismo (attacco / parata) ───────
// Un cursore oscilla su una barra; zona verde = PERFETTO, gialla = BUONO.
// Premi (click/spazio/tap) per fermarlo. onResult riceve "perfect"|"good"|"miss".
function TimingBar({ mode = "attack", speed = 1.5, onResult, perfectWiden = 0 }) {
  const isAttack = mode === "attack";
  // zone (0..1) — perfectWiden allarga la zona verde (Fascia da Polso)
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
    setTimeout(() => onResult(quality), 650);
  };

  useEffect(() => {
    const onKey = (e) => { if (!e.repeat && (e.code === "Space" || e.code === "Enter")) { e.preventDefault(); lock(); } };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const said = { perfect: isAttack ? "Colpo perfetto!" : "Parata perfetta!", good: isAttack ? "Buon colpo" : "Parato a metà", miss: isAttack ? "Colpo debole" : "Preso in pieno" }[result];
  const z = (n) => `${(n * 100).toFixed(1)}%`;
  return (
    <div className="cb-timing" onPointerDown={lock} role="dialog" aria-label={isAttack ? "Colpisci" : "Para"}
      style={{ "--tone": result ? (result === "miss" ? "#b32917" : "#12634e") : isAttack ? "#b32917" : "#2b4d9c" }}>
      <div className="k-paper k-pop">
        <h2 key={result || "go"} className={result ? "k-pop" : undefined}>{said || (isAttack ? "Colpisci!" : "Para il colpo!")}</h2>
        <p>Ferma il cursore nel verde.</p>
        <div className="cb-track" style={{ background: `linear-gradient(90deg, #c42f1f ${z(GOOD[0])}, #ffcf38 ${z(GOOD[0])} ${z(PERFECT[0])}, #3fae6a ${z(PERFECT[0])} ${z(PERFECT[1])}, #ffcf38 ${z(PERFECT[1])} ${z(GOOD[1])}, #c42f1f ${z(GOOD[1])})` }}>
          <i style={{ left: z(pos) }} />
        </div>
        <div className="cb-legend">
          <span>Rosso: {isAttack ? "metà danno" : "prendi il colpo"}</span>
          <span>Giallo: {isAttack ? "danno pieno" : "mezzo colpo"}</span>
          <span>Verde: {isAttack ? "+40% danno" : "niente danni"}</span>
        </div>
        <span className="k-btn is-red" style={{ visibility: result ? "hidden" : "visible" }}>Fermalo <span className="k-tear">spazio</span></span>
      </div>
    </div>
  );
}


// ─── COMBAT COMPONENT — DUELLO HP ────────────────────────────
// tokenCombat (G-01): { firstHitShield } Goccia di Mercurio · { stealMult } Sassolino
export function CombatView({ enemy, player, onEnd, onNailDamage, onNailHeal, onCellScratch, onGrattatoreConsumed, onCombo, onEquipGrattatore, tokenCombat = {} }) {
  // Nome mostrato all'utente: usa il flavor (displayName) se presente, altrimenti
  // la specie. Le lookup stats/pool/sprite restano su enemy.name (la specie).
  const isBroker = enemy.name === "Il Broker";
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
  const grEffect = player.equippedGrattatore?.effect;
  const guaranteedParryLeftRef = useRef(grEffect === "guaranteedParry"); // 1 sola volta a fight
  // Fascia da Polso (grattatore) + Maneki Neko (reliquia, "+10% vincita su TUTTE le carte"
  // → qui si traduce in zona PERFETTO più larga) si sommano.
  const perfectWiden = (grEffect === "widePerfect" ? (player.equippedGrattatore.value || 0.06) : 0)
    + (hasRelic(player, "globalWinBoost") ? 0.04 : 0);
  // Occhio di Tigre: primo colpo subito in QUESTO combattimento completamente assorbito.
  const tigerShieldLeftRef = useRef(hasRelic(player, "firstHitShield") || !!tokenCombat.firstHitShield);
  const shieldLabel = hasRelic(player, "firstHitShield") ? "Occhio di Tigre" : "Goccia di Mercurio";
  // ELITE: nodi ★ — non solo loot ×2 (in handleCombatEnd) ma anche fight più
  // dura. Scala HP/scudo e aggiunge +1 step ai colpi nemici (isEliteFight sotto).
  const isEliteFight = !!enemy.isElite;
  const baseStats = ENEMY_STATS[enemy.name] || DEFAULT_ENEMY_STATS;
  const stats = isEliteFight
    ? { hp: Math.round(baseStats.hp * 1.4), shieldPerDef: Math.round(baseStats.shieldPerDef * 1.3) }
    : baseStats;

  const [enemyMaxHp] = useState(stats.hp);
  const [enemyHp, setEnemyHp] = useState(stats.hp);
  const [enemyShield, setEnemyShield] = useState(0);

  const [phase, setPhase] = useState("intro"); // intro | player | turnEnd | win
  const [turn, setTurn] = useState(1);
  const [hand, setHand] = useState([]); // 3 carte grattabili del player
  const [revealedIdxs, setRevealedIdxs] = useState([]); // indici già grattati
  const [loot, setLoot] = useState(0); // € bottino accumulato
  const victoryTokenMult = player.tokens ? rewardMultiplier(player.tokens, { elite: isEliteFight }) : 1;
  const victoryBase = Math.max(0, loot);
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
  const hpRef = useRef(stats.hp);
  const shieldRef = useRef(0);
  const lootRef = useRef(0);
  const pendingParryRef = useRef(false); // true se il player ha giocato Scudo/Schiva (parata a tempo)
  const pendingGuardRef = useRef(false); // true se il player ha giocato Fortezza (blocco garantito, no minigioco)
  const atkDmgRef = useRef(0);     // danno d'attacco cumulato (per combo)
  const playedRef = useRef([]);    // indici giocati questo turno
  const turnLogRef = useRef([]);   // log del turno (cresce live)
  const resolvingRef = useRef(false);

  // ── Deal: inizio turno, pesca 9 carte (griglia 3x3) + prepara il piano nemico ──
  // Come l'originale: gratti 3 delle 9 carte; quelle 3 sono le mosse giocate.
  const dealTurn = () => {
    // Lo scudo nemico vale per il turno in cui viene giocato. Accumulandosi da un
    // turno all'altro (+16/+26 a carta DIFESA) i duelli coi boss andavano in
    // stallo: il Romanaccio arrivava a 83 di scudo al turno 17 e dal boss non si
    // può scappare, quindi la run restava bloccata.
    shieldRef.current = 0; setEnemyShield(0);
    setHand(generateCombatHand(9));
    playedRef.current = [];
    setRevealedIdxs([]);
    pendingParryRef.current = false; pendingGuardRef.current = false; atkDmgRef.current = 0;
    turnLogRef.current = []; setLog([]);
    resolvingRef.current = false; setBusy(false);
    setCurrentExchange(-1);
    const plan = generateCombatCard(false, enemy.name).cells;
    setEnemyPlan(plan);
    if (isBroker) setReceipt({rows:[],loss:[],jam:0});
  };

  const terms = {
    fury: Math.max(0, turn - FURY_TURN + 1), elite: isEliteFight,
    theftMultiplier: tokenCombat.stealMult ?? 1, shield: stats.shieldPerDef,
    armor: player.noCombatDegradeMeta, firstShield: tigerShieldLeftRef.current,
    immune: enemy.isBoss && (grEffect === "bossShield" || player.guantoBossActive),
  };
  const startCombat = () => { setPhase("player"); dealTurn(); };

  // ── Reveal di una carta = uno SCAMBIO: player agisce, poi il nemico risponde ──
  const onCellRevealed = (idx) => {
    if (phase !== "player" || resolvingRef.current || dead.current || hpRef.current <= 0) return;
    if (playedRef.current.includes(idx) || playedRef.current.length >= 3) return;
    const exchangeIdx = playedRef.current.length; // 0,1,2
    const isLast = exchangeIdx >= 2;
    if (isBroker) {
      const row = lineFor(enemyPlan[exchangeIdx],terms);
      setReceipt(r => ({...r, rows: [...r.rows,row]}));
    }
    playedRef.current = [...playedRef.current, idx];
    setRevealedIdxs([...playedRef.current]);
    setCurrentExchange(exchangeIdx);
    resolvingRef.current = true; setBusy(true); // blocca lo scratch delle altre carte durante lo scambio
    pendingParryRef.current = false; pendingGuardRef.current = false; // difesa di QUESTO scambio
    onCellScratch?.(false);
    const cell = hand[idx];
    if (!cell) { resolvingRef.current = false; setBusy(false); return; }

    const r = resolvePlayerCell(cell);
    const isAttack = cell.category === "COMBATTIMENTO" && r.dmg > 0;

    // Effetti non-danno della carta si applicano subito
    applyPlayerImmediate(cell, r);

    if (isAttack) {
      // Minigioco di tempismo: colpisci al momento giusto
      setActiveTiming({
        mode: "attack",
        onResult: (quality) => {
          setActiveTiming(null);
          applyAttackDamage(cell, r, quality);
          proceedToEnemy(exchangeIdx, isLast);
        },
        perfectWiden,
      });
    } else {
      // Nessun attacco da temporizzare → passa direttamente al nemico
      setTimeout(() => proceedToEnemy(exchangeIdx, isLast), 450);
    }
  };

  // Danno d'attacco modulato dal tempismo
  const applyAttackDamage = (cell, r, quality) => {
    const mult = quality === "perfect" ? 1.4 : quality === "good" ? 1.0 : 0.5;
    let dmg = Math.max(1, Math.round(r.dmg * mult));
    // Coltello Affilato: +50% sulla PROSSIMA carta ATTACCO grattata, poi si consuma.
    if (player.equippedGrattatore?.effect === "atkBoost") {
      const boosted = Math.round(dmg * (1 + (player.equippedGrattatore.value || 0.5)));
      pushLog(`Coltello Affilato: da ${dmg} a ${boosted} danni.`);
      dmg = boosted;
      onGrattatoreConsumed?.();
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
    dealDamage(dmg, isPerfect);
  };

  // Dopo l'azione del player, il nemico risponde per questo scambio
  const proceedToEnemy = (exchangeIdx, isLast) => {
    // Combo: se le 3 carte giocate sono tutte attacchi → bonus
    if (isLast) {
      const played = playedRef.current.map(i => hand[i]).filter(Boolean);
      if (played.length === 3 && played.every(c => c.category === "COMBATTIMENTO") && atkDmgRef.current > 0) {
        const bonus = Math.round(atkDmgRef.current * 0.25);
        pushLog(`Tre botte di fila: +${bonus} danni.`);
        onCombo?.();
        dealDamage(bonus, true);
      }
    }
    if (hpRef.current <= 0) { winNow(); return; }

    const ec = enemyPlan[exchangeIdx];
    const isEnemyAttack = ec && ec.category === "COMBATTIMENTO";
    if (isEnemyAttack) {
      // FORTEZZA: blocco garantito, a prescindere dal tempismo (nessun minigioco).
      if (pendingGuardRef.current) {
        recordResponse(ec,"Bloccato");
        pushLog("La Fortezza ferma il colpo.");
        setTimeout(() => finishExchange(exchangeIdx, isLast), 450);
        return;
      }
      // Guanto di Ferro: la prima parata della fight è automaticamente PERFETTA
      // (richiede comunque una carta Scudo/Schiva per attivare la parata).
      if (pendingParryRef.current && guaranteedParryLeftRef.current) {
        guaranteedParryLeftRef.current = false;
        pushLog("Guanto di Ferro: parata perfetta.");
        onGrattatoreConsumed?.();
        applyEnemyAttack(ec, "perfect");
        setTimeout(() => finishExchange(exchangeIdx, isLast), 550);
        return;
      }
      // La PARATA (minigioco) parte SOLO se hai giocato Scudo/Schiva in questo scambio.
      if (pendingParryRef.current) {
        setActiveTiming({
          mode: "parry",
          onResult: (quality) => {
            setActiveTiming(null);
            applyEnemyAttack(ec, quality);
            finishExchange(exchangeIdx, isLast);
          },
          perfectWiden,
        });
      } else {
        // Nessuna difesa giocata → l'attacco colpisce pieno, senza minigioco.
        applyEnemyAttack(ec, "miss");
        setTimeout(() => finishExchange(exchangeIdx, isLast), 550);
      }
    } else {
      // Difesa/cura nemico
      if (ec) applyEnemyNonAttack(ec);
      setTimeout(() => finishExchange(exchangeIdx, isLast), 450);
    }
  };

  const recordResponse = (card,text) => {
    if (!isBroker) return;
    const i = enemyPlan.indexOf(card);
    setReceipt(r => ({...r, rows: r.rows.map((v,k) => i===k ? text : v)}));
  };

  const applyEnemyNonAttack = (c) => {
    if (c.category === "DIFESA") {
      shieldRef.current += stats.shieldPerDef; setEnemyShield(shieldRef.current);
      pushLog(`${enemyLabel} alza lo scudo di ${stats.shieldPerDef}.`);
    } else if (c.category === "DENARO") {
      if (turn >= FURY_TURN) {
        // FURIA: troppo agitato per curarsi — colpo a vuoto, puoi bruciarlo
        pushLog(`${enemyLabel} è in furia: non si cura.`);
      } else {
        const healAmt = Math.round((c.value || 20) * 0.35);
        const gained = Math.min(enemyMaxHp-hpRef.current,healAmt);
        hpRef.current += gained; setEnemyHp(hpRef.current);
        recordResponse(c, "Vita +" + gained);
        pushLog(`${enemyLabel} recupera ${gained} di vita.`);
      }
    } else {
      // attacco bloccato da carta scudo del player
      pushLog("Colpo fermato.");
    }
  };

  // Attacco nemico risolto dal tempismo di parata
  const applyEnemyAttack = (c, quality) => {
    const {baseSteps, stealsMoney, stealVal} = attackTerms(c, terms.fury, isEliteFight, terms.theftMultiplier);
    const steal = requested => {
      const value = Math.min(lootRef.current, requested);
      lootRef.current -= value;
      setLoot(lootRef.current);
      if (!value) recordResponse(c,"Furto €0");
      if (isBroker && value) {
        const i = enemyPlan.indexOf(c);
        setReceipt(r => ({...r, loss:{...r.loss,[i]:value}}));
      }
      pushLog(!value ? "Bottino vuoto. Nessun furto." : quality === "good"
        ? `Parata a metà: ti ruba solo €${value}.` : `${enemyLabel} ti ruba €${value} dal bottino.`);
      if (value) spawnFloater(`−€${value}`, FX.bad, "loot");
    };
    if (quality === "perfect") {
      if (isBroker) {
        recordResponse(c,"Parata perfetta");
        AudioEngine.brokerStall();
        setReceipt(r => ({...r, jam:r.jam+1}));
      }
      // Annulla il danno + contrattacco
      pushLog("Parata perfetta: nessun danno.");
      AudioEngine.parry?.();
      spawnFloater("PARATA!", FX.block, "player", true);
      const counter = 14;
      pushLog(`Contrattacco: ${counter} danni.`);
      dealDamage(counter);
      if (hpRef.current <= 0) { winNow(); return; }
      return;
    }
    if (quality === "good") {
      if (stealsMoney) {
        steal(Math.round(stealVal * .5));
      } else if (tigerShieldLeftRef.current) {
        // Occhio di Tigre: primo colpo del combattimento assorbito gratis.
        tigerShieldLeftRef.current = false;
        pushLog(`${shieldLabel} ferma il colpo.`);
        spawnFloater("SALVO!", FX.gold, "player", true);
      } else {
        recordResponse(c, terms.immune || terms.armor ? "Colpo protetto" : "Unghia −1");
        onNailDamage?.(1);
        AudioEngine.nailCrack?.();
        setPainFlash(0.3); setTimeout(() => setPainFlash(0), 350);
        triggerShake("light"); // anche il colpo attutito si sente addosso
        const protectedNail = terms.immune || terms.armor;
        spawnFloater(protectedNail ? "SALVO!" : "Unghia −1", protectedNail ? FX.gold : FX.bad, "player");
        pushLog(protectedNail ? "Colpo assorbito." : "Parata a metà: un'unghia perde 1 stato.");
      }
      return;
    }
    // miss → danno pieno
    if (stealsMoney) {
      steal(stealVal);
    } else if (tigerShieldLeftRef.current) {
      // Occhio di Tigre: primo colpo del combattimento assorbito gratis.
      tigerShieldLeftRef.current = false;
      pushLog(`${shieldLabel} ferma il colpo.`);
      spawnFloater("SALVO!", FX.gold, "player", true);
    } else {
      const steps = terms.immune ? 0 : Math.max(0,baseSteps - Number(!!terms.armor));
      onNailDamage?.(baseSteps);
      setPainFlash(0.5); setTimeout(() => setPainFlash(0.2), 150); setTimeout(() => setPainFlash(0), 500);
      AudioEngine.painScream?.();
      // Scossa proporzionata: piena solo per i colpi pesanti (2+ unghie),
      // leggera per il colpo secco da 1 — prima era tutto o niente.
      triggerShake(baseSteps >= 2 ? "heavy" : "light");
      spawnFloater(steps ? `Unghia −${steps}` : "SALVO!", steps ? FX.bad : FX.gold, "player", true);
      pushLog(steps ? `${enemyLabel} ti colpisce. Perdi ${steps === 1 ? "1 stato" : `${steps} stati`}.` : "Colpo assorbito.");
    }
  };

  const finishExchange = (exchangeIdx, isLast) => {
    // Nemico già al tappeto (contrattacco della parata perfetta): la vittoria è
    // in arrivo. Prima lo scambio proseguiva: si potevano grattare altre carte,
    // le carte nemico extra colpivano ancora e col Guanto di Ferro il turnEnd
    // arrivava dopo la vittoria e la sovrascriveva.
    if (hpRef.current <= 0) return;
    if (dead.current) { setPhase("turnEnd"); return; }
    if (isLast) {
      // Carte nemico extra (es. 4a del Napoletano) si risolvono senza parata
      for (let k = 3; k < enemyPlan.length; k++) {
        const ec = enemyPlan[k];
        if (ec.category === "COMBATTIMENTO") applyEnemyAttack(ec, "miss");
        else applyEnemyNonAttack(ec);
      }
      setTimeout(() => setPhase("turnEnd"), 400);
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
  const dealDamage = (d, big = false) => {
    let remaining = d;
    if (shieldRef.current > 0) {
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
  const applyPlayerImmediate = (c, r) => {
    const damaged = player.nails.some(isDamagedNail);
    if (r.loot) {
      lootRef.current = Math.max(0, lootRef.current + r.loot);
      setLoot(lootRef.current);
      if (r.loot > 0) { flyCoins(Math.ceil(r.loot / 6)); AudioEngine.cash?.(); spawnFloater(`+€${r.loot}`, FX.gold, "loot"); }
      else { spawnFloater(`−€${Math.abs(r.loot)}`, FX.bad, "loot"); }
    }
    if (r.heals) {
      if (c.effect === "adrenaline" && !damaged) {
        lootRef.current += (r.altLoot || 0); setLoot(lootRef.current);
        if (r.altLoot) { flyCoins(Math.ceil(r.altLoot / 6)); AudioEngine.cash?.(); spawnFloater(`+€${r.altLoot}`, FX.gold, "loot"); }
      } else {
        onNailHeal?.(r.heals);
        AudioEngine.heal?.(); spawnFloater(`Unghia +${r.heals}`, FX.good, "player");
      }
    }
    // Scudo/Schivata → parata a tempo; Fortezza → blocco garantito (no minigioco)
    if (r.block || r.dodge) pendingParryRef.current = true;
    if (r.guard) pendingGuardRef.current = true;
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

  const nextTurn = () => {
    if (dead.current) return;
    setTurn(t => t + 1);
    setPhase("player");
    dealTurn();
  };

  const finishWin = () => {
    onEnd({
      won: true,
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
    else if (phase === "turnEnd") nextTurn();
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
    enemy: { left: isBroker ? "17%" : "42%", top: isBroker ? "26%" : "6%" },
    loot: { left: "88%", top: isBroker ? "14%" : "82%" },
    player: { left: "24%", top: "38%" },
  };

  const moveOf = (ec) => {
    if (ec.category === "DIFESA") return ["Scudo", `Assorbe ${stats.shieldPerDef} danni`];
    if (ec.category === "DENARO") return inFury ? ["Niente", "In furia non si cura"] : ["Si cura", `+${Math.round((ec.value || 20) * 0.35)} vita`];
    return ec.effect === "stealMoney" || ec.effect === "steal" ? ["Furto", "Ruba dal bottino"] : ["Attacco", "Rovina un'unghia"];
  };
  const activeEx = currentExchange >= 0 ? currentExchange : revealedIdxs.length;
  const nextMove = phase === "player" ? enemyPlan[activeEx] : null;
  const advice = nextMove?.category === "COMBATTIMENTO" ? "Sta per attaccare: gratta una Parata." : "Non attacca: gratta una Botta o un Premio.";
  const sprite = `spr-${enemySpriteKey(enemy)}`;

  const effects = floaters.map(f => {
    const a = FLOATER_ANCHOR[f.zone] || FLOATER_ANCHOR.enemy;
    return <div key={f.id} className={`cb-float${f.big ? " is-big" : ""}`} style={{ color: f.color, left: `calc(${a.left} + ${f.dx || 0}px)`, top: `calc(${a.top} + ${f.dy || 0}px)` }}>{f.text}</div>;
  });
  const tools = <>
        <ToolTray player={player} onEquipGrattatore={onEquipGrattatore} />
        <Receipt log={log.map((text, i) => ({ id: i + 1, text }))} />
  </>;
  const grid = (
    <div className="cb-grid">
      {hand.map((cell, i) => (
        <CombatCardScratch key={`${turn}-${i}`} index={i} compact={isBroker} cell={cell} onRevealed={() => onCellRevealed(i)}
          disabled={(phase !== "player" || revealedIdxs.length >= 3 || busy) && !revealedIdxs.includes(i)}
          nailState={activeNailState} onDeadAttempt={warnDeadNail} />
      ))}
      {deadNailWarn && <div className="cb-center" style={{ pointerEvents: "none" }}><div className="st-block k-pop" style={{ position: "static" }}>Quest'unghia è morta. Scegline un'altra a sinistra.</div></div>}
      {phase === "win" && (
        <div className="cb-center">
          <section className="k-paper k-pop k-shine" style={{ position: "relative", padding: "24px 54px 30px", textAlign: "center", minWidth: 420 }}>
            <h2 className="k-title">{isBroker ? "Saldo finale" : "Hai vinto!"}</h2>
            <div style={{ fontSize: 64, lineHeight: 1, color: "#12634e", margin: "10px 0 6px" }}>€{fmtMoney(victoryTotal)}</div>
            <div style={{ fontSize: 18, lineHeight: 1.3, marginBottom: 18 }}>
              {victoryTotal !== victoryBase && <div>Bottino €{fmtMoney(victoryBase)}{isEliteFight ? ", doppio perché era élite" : ""}{victoryTokenMult !== 1 ? `, pedina ${victoryTokenMult > 1 ? "+" : "−"}${Math.round(Math.abs(victoryTokenMult - 1) * 100)}%` : ""}</div>}
              {victoryTotal === 0 && <div>Niente bottino: i soldi arrivano<br />solo dalle carte Premio.</div>}
              {player.nails.some(n => n.state === "morta") && <div>Un'unghia morta torna sana.</div>}
            </div>
            <KBtn size="big" onClick={finishWin}>{victoryTotal > 0 ? "Incassa" : "Continua"}</KBtn>
          </section>
        </div>
      )}
    </div>
  );
  return (
    <div className={isBroker ? "bk cb" : "st-table cb"} style={{ animation: shake === "heavy" ? "screenShake 0.38s" : shake === "light" ? "screenShakeLight 0.24s" : "none" }}>
      {painFlash > 0 && <div style={{ position: "absolute", inset: 0, background: `rgba(232,57,39,${painFlash})`, pointerEvents: "none", zIndex: 50 }} />}

      {isBroker ? <>
        {effects}
        <BrokerStage {...{phase,turn,enemyHp,enemyMaxHp,enemyShield,enemyPlan,activeEx,terms,receipt,
          startCombat,nextTurn,grid,tools,loot,log,busy}} hit={enemyHitFlash} furyTurn={FURY_TURN}
          toolName={player.equippedGrattatore?.name}/>
      </> : <>
      <div className="cb-main">
        {effects}

        <section className={`cb-foe${enemyHitFlash ? " is-hit" : ""}`} aria-label={enemyLabel}>
          {perfectHit > 0 && <span key={perfectHit} aria-hidden className="cb-ring" />}
          <div className="cb-face k-tilt k-foil" data-tilt="">
            {hasAsset(sprite) ? <Asset id={sprite} size={108} />
              : <pre style={{ margin: 0, fontSize: 7, lineHeight: 1.05 }}>{(SPR_BIG[enemySpriteKey(enemy)] || SPR_BIG.miniboss).join("\n")}</pre>}
          </div>
          <div style={{ minWidth: 0 }}>
            <div className="k-spread">
              <h2>{enemyLabel}</h2>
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
          <div style={{ flex: 1, display: "grid", placeItems: "center" }}>
            <section className="k-paper k-drop" style={{ width: "min(100%, 640px)", padding: "22px 44px 28px" }}>
              <h2 className="k-title" style={{ fontSize: 34, marginBottom: 14 }}>Come si combatte</h2>
              <div style={{ display: "grid", gridTemplateColumns: "auto 1fr", gap: "10px 16px", alignItems: "center", fontSize: 21, lineHeight: 1.2 }}>
                {[["COMBATTIMENTO", "Botta: gli togli vita."], ["DIFESA", "Parata: fermi il colpo di quel momento."], ["DENARO", "Premio: soldi che prendi se vinci."]].map(([cat, text]) => (
                  <div key={cat} style={{ display: "contents" }}>
                    <span style={{ width: 46, height: 46, display: "grid", placeItems: "center", background: KIND[cat].tone, boxShadow: "0 4px 0 #0004" }}><PixelIcon kind={CATEGORY_ICON[cat]} size={30} color="#fff4d6" /></span>
                    <span>{text}</span>
                  </div>
                ))}
              </div>
              <p style={{ margin: "16px 0 0", paddingTop: 14, borderTop: "2px dashed #98865f", fontSize: 19, lineHeight: 1.25 }}>
                Gratti 3 carte a turno. Dopo ognuna lui fa la sua mossa, che vedi in anticipo. Dal turno {FURY_TURN} va in furia e picchia più forte.
              </p>
            </section>
          </div>
        ) : (<>
          <div className="cb-plan" aria-label="Le prossime mosse del nemico">
            {enemyPlan.slice(0, 3).map((ec, i) => {
              const [word, what] = moveOf(ec);
              const next = phase === "player" && i === activeEx;
              return (
                <div key={`${turn}-${i}`} className={`cb-move${next ? " is-next" : phase !== "player" || i < activeEx ? " is-done" : ""}`} style={{ "--tone": (KIND[ec.category] || KIND.DENARO).tone }}>
                  <span aria-hidden><PixelIcon kind={CATEGORY_ICON[ec.category] || "coin"} size={28} color="#fff4d6" /></span>
                  <span><b>{i + 1}. {word}</b>{what}</span>
                </div>
              );
            })}
          </div>
          {grid}
        </>)}

        <footer className="cb-dock">
          <span style={{ flex: 1 }}>
            {phase === "intro" ? `${enemyLabel} ti blocca la strada.`
              : phase === "player" ? <>Carta {Math.min(3, revealedIdxs.length + 1)} di 3. {advice}</>
              : phase === "turnEnd" ? `Turno finito. Gli restano ${enemyHp} di vita.` : ""}
          </span>
          <span className="cb-loot">Bottino <b>€{loot}</b>
            {coins.map(c => <span key={c.id} style={{ position: "absolute", left: "50%", top: 0, animation: "coinFly 1s ease-out forwards", "--dx": `${c.dx}px`, "--dy": `${c.dy}px`, "--rot": `${c.rot}deg`, fontSize: 18, pointerEvents: "none" }}>🪙</span>)}
          </span>
          {phase === "intro" && <KBtn kind="red" size="big" onClick={startCombat}>Combatti</KBtn>}
          {phase === "turnEnd" && <KBtn onClick={nextTurn}>Prossimo turno</KBtn>}
        </footer>
      </div>

      <aside className="st-rail" aria-label="Attrezzi e registro">
        {tools}
      </aside>
      </>}

      {activeTiming && (
        <TimingBar key={activeTiming.mode + activeEx} mode={activeTiming.mode} speed={enemy.isBoss ? 1.75 : 1.45}
          onResult={activeTiming.onResult} perfectWiden={activeTiming.perfectWiden || 0} />
      )}
    </div>
  );
}
