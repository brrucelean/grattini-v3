import { sprintLimit } from "../utils/carmelo.js";
import { Asset } from "./Asset.jsx";
import { PrintMark } from "./PrintMark.jsx";
import { Banco13 } from "./scratch/Banco13.jsx";
import { SteadyHand } from "./scratch/SteadyHand.jsx";
import {ArcadeGame} from "./scratch/ArcadeGame.jsx";
import {arcadeTicket} from "../utils/arcadeGames.js";
import { NightGame, Pact } from "./scratch/NightGames.jsx";
import { catMiss } from "../utils/nightGames.js";
import { catVisits, quickScratchIndices, openGift } from "../utils/blackCat.js";
import { CatChoice, CatLeap, CatReceipt } from "./scratch/BlackCat.jsx";
import {maniaFactor,maniaHits} from "../utils/mania.js";
import {ticketExtras,petalsPerLoss} from "../utils/ticketExtras.js";
import {ticketPair,bisWithPair,settleDraw} from "../utils/ticketSynergies.js";
import {TicketPair,BurnedCard} from "./scratch/TicketPair.jsx";
import {openChances,localPrize,winSequence,touristMiss,canWarnAboutRot} from "../utils/ticketBeats.js";
import {LastCall} from "./scratch/LastCall.jsx";
import { payingCells, ticketSettlement } from "../utils/ticketPlay.js";
import { collectRisk, boltGuard, collectReceipt } from "../utils/collectRisk.js";
import { createPortal } from "react-dom";
import { useState, useEffect, useLayoutEffect, useRef } from "react";
import { NAIL_INFO } from "../data/nails.js";
import { ITEM_DEFS } from "../data/items.js";
import { CARD_SYMBOLS, lossLine, ticketGuide, waivedFee } from "../data/cards.js";
import { AudioEngine } from "../audio.js";
import { roll, pick, shuffle } from "../utils/random.js";
import { KBtn, KWindow } from "./kit/Kit.jsx";
import { WinPanel, NoWinPanel } from "./scratch/OutcomePanel.jsx";
import { BancoTable } from "./scratch/BancoTable.jsx";
import { ScratchCell } from "./ScratchCell.jsx";

import { ticketLayout, inset } from "../data/ticketLayout.js";
import { applyTrapToJolly, matchWinSymbol, matchWinPrize, setteEMezzoPrize } from "../utils/card.js";
import { combatOnlyScratchBlock } from "../utils/grattatore.js";
import { TicketHeader, ticketLight } from "./TicketHeader.jsx";

const RUOTA_SYMS = CARD_SYMBOLS.ruota;
const CANCELLED_MSG = "L'unghia ha rovinato il biglietto: vincita annullata.";
// Meccaniche che non si vincono accoppiando simboli (niente checkWin né "Gratta tutto").
// Labirinto, Gratta & Combina e Mappa del Tesoro hanno una schermata loro: se
// questa vista le mostra comunque (galleria dev), con matchNeeded 0 la prima
// cella sarebbe già una "vincita".
const MINIGAME_MECHANICS = new Set(["labirinto", "combina", "tesoro"]);
const NO_MATCH_MECHANICS = new Set(["banco13", "sum13", "collect", "setteemezzo", "ruota", "doppioOnulla", "labirinto", "combina", "tesoro"]);
// Solo qui la Chiave d'Ottone rivela celle: altrove (somme, accumulo) una cella
// segnata come grattata senza passare da doScratch andrebbe semplicemente persa.
const REVEAL_MECHANICS = new Set(["match", "jolly", "trap"]);
// ─── SCRATCH CARD COMPONENT (per-cell nail damage + early stop) ───
export function ScratchCardView({ lanePaused=false, card, settlement, onDone, nailState, nailImplant=null, grattaMania, equippedGrattatore, onCellScratch, onNailDamage=null, onItemFound=null, showFirstWarning, ambidestri=false, onCardActivate=null, lastWonPrize=0, extraTiles=[], onExtraTileUsed=null, relicEffects=[], onAdviceShown=null, layoutOverride=null, gameHost=null, huntHost=null, finalIntroTicket=false }) {
  // null, non l'id della carta montata: la vista si monta a ogni grattino, e con
  // l'id già impostato l'effetto di preparazione qui sotto non partiva mai
  // (Malocchio e Chiave d'Ottone non si attivavano).
  const cardId = useRef(null);
  const [cells, setCells] = useState(card.cells.map(c => ({...c})));
  const isCat = card.id==="portaFortuna";
  const casino=card.id==="tredici";
  const lane=card.mechanic==="doppioOnulla";
  const dragon = card.id==="boccaDrago";
  const arcade=arcadeTicket(card);
  const Board=arcade?ArcadeGame:NightGame;
  const night = arcade || dragon || (card.id==="fintoMilionario" && !card.bluffCard && !card.isContrabbando);
  const [nightReason,reason]=useState("");
  const [stake,sign]=useState(card.id==="maledetto"?0:1);
  const [cat,setCat] = useState(null);
  const [scratched, countScratched] = useState(0);
  // Registra il dito PRIMA che il danno selezioni l'eventuale sostituto.
  const setScratched = count => {
    if (count !== 0) onCardActivate?.("started");
    countScratched(count);
  };
  const [finished, setFinished] = useState(false);
  // Ref-based guard to prevent double-fire of onDone from rapid clicks / spacebar spam
  // (React state updates are async: two clicks in the same tick both see finished=false).
  const finishedRef = useRef(false);
  // Real-time win detection
  const [winFound, setWinFound] = useState(false);
  // Cercare un oggetto dopo la combinazione vincente non annulla lo sprint.
  const [matchedAt,setMatchedAt]=useState(null);
  const choosingGift = cat?.phase==="choose" && !winFound;
  const [winSymbol, setWinSymbol] = useState(null);
  const [winPrize, setWinPrize] = useState(0);
  const [cancelled, setCancelled] = useState(false);
  const [nailAdviceDismissed, setNailAdviceDismissed] = useState(false);
  // Avviso "non puoi grattare": testo del motivo, o false
  const [deadNailWarn, setDeadNailWarn] = useState(false);
  const deadNailTimer = useRef(null);
  const warnDeadNail = (text = "Unghia morta: scegline un'altra per grattare") => {
    setDeadNailWarn(text);
    clearTimeout(deadNailTimer.current);
    deadNailTimer.current = setTimeout(() => setDeadNailWarn(false), 2000);
  };
  // Grattatore da combattimento in mano (Fascia da Polso, Coltello, Guanti):
  // sul grattino non gratta, come l'unghia morta. Niente cella, niente uso speso.
  const toolBlock = combatOnlyScratchBlock(equippedGrattatore);
  const needsTool=card.requiresGrattatore && !equippedGrattatore;
  const scratchBlocked = needsTool || !!toolBlock || nailState === "morta";
  const warnBlocked = () => needsTool ? warnDeadNail("Impugna un grattatore per Lavoro.") : (toolBlock ? warnDeadNail(toolBlock) : warnDeadNail());
  const scratchedWhileMarcia = useRef(false);
  // Celle "sporcate di sangue" — set di indici grattati con unghia marcia/sanguinante.
  // Usato per renderizzare macchie rosse persistenti sulla schedina.
  const [bloodyCells, setBloodyCells] = useState(() => new Set());
  const firstHitUsed = useRef(false); // Reliquia Occhio di Tigre
  // Mechanic-specific state
  const runningSumRef = useRef(0);
  const [runningSum, setRunningSum] = useState(0);
  const [awardOpen,openAward]=useState(false);
  const [banked,bankHand]=useState(false);
  const [burned,setBurned]=useState(null);
  const intro=settlement?.returnScreen==="introScratch";
  const pair=ticketPair(settlement?.player,card,{intro,hint:!scratched && !toolBlock});
  const [busted, setBusted] = useState(false);
  const collectedRef = useRef(0);
  const [collected, setCollected] = useState(0);
  const [hitStop, setHitStop] = useState(false);
  const [showNoWin, setShowNoWin] = useState(false);
  const [revealMsg, setRevealMsg] = useState(null); // "🔑 2 celle rivelate!" or "💿 x2!"
  const [saved,setSaved] = useState(0);
  const precision = card.id==="fortunaFlash" && !equippedGrattatore;
  const order = useRef([]);
  const bluff = useRef(null);
  // Premio "nominale" della vincita in sospeso, prima dei moltiplicatori: serve a
  // ricalcolarla se l'unghia cambia stato mentre si continua a grattare.
  const winBaseRef = useRef(0);
  const localRef=useRef({prize:0,steps:[]});
  // Carta chiusa: sballo / STOP / nessuna vincita, oppure vincita già decisa su
  // una carta a somma o accumulo (continuare potrebbe solo farla perdere).
  const [bis,takeBis]=useState(false);
  const guard=boltGuard(cells,equippedGrattatore,settlement?.player?.tokens);
  // Solo gli STOP effettivamente neutralizzati, in ordine di scoperta.
  const protectedStops=card.mechanic==="collect" && guard.limit ?
    order.current.filter(i=>cells[i]?.scratched && cells[i].isStop).slice(0,guard.limit):[];
  const locked = banked || bis || !stake || choosingGift || finished || showNoWin || busted || hitStop
    || (winFound && (night || NO_MATCH_MECHANICS.has(card.mechanic)));
  // Doppio o Nulla (carta): raddoppia l'ultimo premio, ma mai oltre il premio
  // in palio sul biglietto (CARD_BALANCE). Senza tetto una vincita da €1400
  // trasformava ogni carta da €20 in €2800, e ogni raddoppio alimentava il
  // successivo. Senza un premio precedente vale il premio in palio.
  const doppioStake = card.doppioStake ?? card.prize;
  const doppioPrize = lastWonPrize > 0 ? Math.min(lastWonPrize * 2, doppioStake) : doppioStake;

  // ── La Ruota: rulli in spin prima del click ──────────────────
  const [reelSpinSyms, setReelSpinSyms] = useState(() =>
    card.mechanic === "ruota"
      ? [pick(RUOTA_SYMS), pick(RUOTA_SYMS), pick(RUOTA_SYMS)]
      : []
  );
  useEffect(() => {
    if (arcade || card.mechanic !== "ruota" || finished) return;
    const id = setInterval(() => {
      setReelSpinSyms(prev =>
        prev.map((s, i) => cells[i]?.scratched ? s : pick(RUOTA_SYMS))
      );
    }, 100);
    return () => clearInterval(id);
  }, [card.mechanic, finished, cells]);

  const totalCells = cells.length;

  // Un uso copre il biglietto intero. La Chiave può già averlo aperto
  // prima del gesto manuale. Un esito deciso chiude anche il cambio dito.
  useLayoutEffect(() => {
    if (winFound || showNoWin) onCardActivate?.("settled",winFound && !cancelled && !bluff.current && !card.isContrabbando ? winPrize : 0);
  }, [winFound, showNoWin, winPrize, cancelled]); // eslint-disable-line react-hooks/exhaustive-deps

  // Spacebar: gratta prossima cella o incassa vincita (ref pattern — no stale closure)
  const scratchSpaceRef = useRef(null);
  scratchSpaceRef.current = () => {
    if (finished || choosingGift || askAboutRot) return;
    if (banked && !winFound) { revealAward(); return; }
    if (ahead && !winFound) { handleFinish(true); return; }
    if (winFound) { handleFinish(true); return; }
    if (showNoWin) { handleFinish(false); return; }
    if(night||lane||casino) return;
    const nextIdx = cells.findIndex(c => !c.scratched);
    if (nextIdx >= 0) doScratch(nextIdx);
  };
  useEffect(() => {
    const onKey = (e) => { if (e.code !== "Space" || e.repeat || e.target.closest?.("button,input,[role=button]") || document.querySelector('[aria-modal="true"]')) { return; } e.preventDefault(); scratchSpaceRef.current?.(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Ricalcola winPrize live se nailState cambia mentre c'è una vincita in sospeso
  useEffect(() => {
    if (winFound && !finished) declareWin(winBaseRef.current, winSymbol);
  }, [nailState,nailImplant,equippedGrattatore]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const newId = card.name + card.prize + card.symbols?.join("");
    if (newId !== cardId.current) {
      cardId.current = newId;
      // Reliquia Malocchio: trappole 🔥 → jolly ✨ (il premio lo garantisce matchWinPrize)
      const newCells = relicEffects.includes("trapToJolly")
        ? applyTrapToJolly(card.cells)
        : card.cells.map(c => ({...c}));
      // Chiave d'Ottone: rivela 2 celle-simbolo sui grattini tier 3+ (mai un
      // oggetto nascosto: segnato come grattato senza doScratch andrebbe perso)
      if (!night && equippedGrattatore?.effect === "revealPath" && card.tier >= 3 && REVEAL_MECHANICS.has(card.mechanic)) {
        const hidden = newCells.map((c,i) => ({c,i})).filter(x => !x.c.scratched && !x.c.isItem);
        const toReveal = shuffle(hidden).slice(0, 2);
        toReveal.forEach(x => { newCells[x.i] = {...newCells[x.i], scratched: true}; });
        if (toReveal.length > 0) {
          setRevealMsg(`Chiave d'Ottone: ${toReveal.length} caselle già scoperte.`);
          setTimeout(() => setRevealMsg(null), 2500);
        }
      }
      if (dragon && equippedGrattatore?.effect==="revealPath") onCardActivate?.("started");
      setCat(isCat ? catVisits.plan() : null);
      setSaved(0);
      order.current=newCells.flatMap((c,i)=>c.scratched?[i]:[]);
      bluff.current=null;
      setCells(newCells);
      setScratched(newCells.filter(c => c.scratched).length);
      finishedRef.current = false;
      setFinished(false);
      setBloodyCells(new Set());
      scratchedWhileMarcia.current = false;
      setWinFound(false);setMatchedAt(null); setWinSymbol(null); setWinPrize(0); setCancelled(false);
      runningSumRef.current = 0; setRunningSum(0); setBusted(false); setBurned(null);
      takeBis(false);
      collectedRef.current = 0; setCollected(0); setHitStop(false); setShowNoWin(false);
    }
  }, [card]); // eslint-disable-line react-hooks/exhaustive-deps -- una volta per carta

  // Check for winning combo among revealed cells
  const checkWin = (newCells) => {
    if (NO_MATCH_MECHANICS.has(card.mechanic)) return null;
    return matchWinSymbol(newCells, card.matchNeeded);
  };

  // Moltiplicatore-unghia per lo stato corrente (NAIL_INFO: vale per qualsiasi
  // stato). Se l'unghia era marcia mentre grattavi e poi è guarita, la schedina
  // resta "sporca": il 25% vale comunque (coerente con isDirty nell'UI).
  const getNailMult = (usingGrattatore) => {
    const effMarcia = !usingGrattatore && (nailState === "marcia" || scratchedWhileMarcia.current);
    const nailInfo = NAIL_INFO[nailState] || NAIL_INFO.sana;
    const rawMult = usingGrattatore ? Math.max(nailInfo.mult, 1.0) : nailInfo.mult;
    return effMarcia ? Math.min(rawMult, 0.25) : rawMult;
  };

  const calcPrize = base => {
    const info=NAIL_INFO[nailState]||NAIL_INFO.sana;
    if(base<=0||(info.cancelChance>0&&roll(info.cancelChance))){
      localRef.current={prize:0,steps:[]};
      return {prize:0,cancelled:base>0};
    }
    const options={stake,implant:nailImplant,tool:equippedGrattatore,maneki:relicEffects.includes("globalWinBoost")};
    const nailMult=getNailMult(!!equippedGrattatore);
    const local=localPrize(base,{...options,nailMult,nailName:scratchedWhileMarcia.current&&nailMult===.25?"Marcia":info.label,foot:nailState==="piede"});
    localRef.current=local;
    return {prize:local.prize,cancelled:false};
  };

  // Dichiara (o ricalcola) la vincita partendo dal premio nominale.
  const declareWin = (base, symbol = null) => {
    winBaseRef.current = base;
    if (card.bluffCard && bluff.current===null) bluff.current=roll(.4);
    const { prize, cancelled: wc } = calcPrize(base);
    setWinFound(true); setWinSymbol(symbol);
    setWinPrize(prize); setCancelled(wc);
  };

  // Sconfitta a carta non finita (sballo, STOP, ❌) o carta finita senza
  // vincita: resta a schermo col motivo e un OK. Prima sballo/STOP/❌ chiudevano
  // la carta da soli dopo 700ms e il messaggio non arrivava mai al giocatore
  // ("sette e mezzo dopo due grattate si chiude e bugga").
  const stopWithLoss = () => {
    AudioEngine.lose();
    setShowNoWin(true);
  };

  const lossReason = () => {
    if (card.mechanic === "doppioOnulla") return "Doppio o Nulla: è uscito nulla.";
    if (busted) return burned!==null?"Secondo sballo. Avevi già scartato una carta.":"Hai superato 7 e mezzo.";
    if (card.mechanic==="setteemezzo" && scratched===totalCells) return "Non hai superato il Banco.";
    if (hitStop) return "STOP: il bottino è perso.";
    if (nightReason) return nightReason;
    if (isCat && scratched>=totalCells) return catMiss(cells);
    if (card.id==="turistaPerSempre" && scratched>=totalCells) return touristMiss(cells);
    if (scratched >= totalCells) return lossLine(card);
    return "Hai lasciato il biglietto a metà.";
  };

  // La Ruota a rulli fermi: tris = premio, coppia = consolazione, altrimenti niente
  const resolveRuota = (newCells) => {
    const [a, b, c] = newCells.map(cell => cell.symbol);
    if (a===b && b===c) declareWin(card.prize,a);
    else if (card.prize>0 && (a===b || b===c || a===c)) declareWin(card.prize);
    else stopWithLoss();
  };

  // Reliquia Occhio di Tigre: il primo danno da trappola è assorbito gratis.
  const shieldTraps = (count) => {
    if (count === 0 || firstHitUsed.current || !relicEffects.includes("firstHitShield")) return count;
    firstHitUsed.current = true;
    setRevealMsg("Occhio di Tigre: fuoco ignorato.");
    setTimeout(() => setRevealMsg(null), 1500);
    return count - 1;
  };

  const advanceCat = (next,idx) => {
    if (!cat || winFound) return;
    const move = catVisits.advance(cat,next,idx);
    if (move===cat) return;
    if (cat.phase==="waiting") AudioEngine.catArrive(move.target%3);
    else AudioEngine.catStep(move.caught,(move.target ?? idx)%3);
    setCat(move);
  };

  const chooseGift = choice => {
    if (!choosingGift || finishedRef.current) return;
    const gift = openGift(cells,cat,choice);
    if (!gift) return;
    setCat(gift.cat);
    order.current.push(...gift.cat.opened);
    setCells(gift.cells);
    setScratched(scratched+gift.cat.opened.length);
    AudioEngine.paperNote(4);
    const sym=checkWin(gift.cells);
    if (sym) { setMatchedAt(scratched+gift.cat.opened.length); declareWin(matchWinPrize(card),sym); }
    else if (gift.cells.every(c=>c.scratched)) stopWithLoss();
  };

  const doScratch = (idx, precise = false) => {
    if (cells[idx].scratched || locked) return;
    // Stesso blocco delle celle (ScratchCell `blocked`), che però spazio e
    // "Gratta tutto" scavalcavano: con l'unghia morta non si gratta (né con
    // un grattatore da combattimento in mano).
    if (scratchBlocked) { warnBlocked(); return; }
    if (!equippedGrattatore && nailState === "marcia") scratchedWhileMarcia.current = true;
    // Macchia visiva: SOLO con unghia marcia (rosso) e senza grattatore.
    // Sanguinante (arancione) è uno stato "dolore" — fa male ma il premio resta
    // intero, e non sporca ancora visivamente la schedina. Solo marcia penalizza
    // il premio (25%) e macchia davvero la carta.
    if (!equippedGrattatore && nailState === "marcia") {
      setBloodyCells(prev => { if (prev.has(idx)) return prev; const next = new Set(prev); next.add(idx); return next; });
    }

    // ── Item cell: dagli l'oggetto, non conta per win/nail ──────
    if (cells[idx].isItem) {
      const newCells = [...cells];
      newCells[idx] = {...newCells[idx], scratched: true};
      setCells(newCells);
      setScratched(scratched + 1);
      advanceCat(newCells,idx);
      onItemFound?.(cells[idx].itemId);
      // Se l'oggetto era l'ultima cella la carta va chiusa comunque: prima
      // restava aperta per sempre (niente esito, spazio inerte, solo
      // "Abbandona" con il malus).
      if (scratched + 1 >= totalCells && !winFound) {
        if (card.mechanic === "ruota") resolveRuota(newCells);
        else stopWithLoss();
      }
      return;
    }

    // Disco Rotto: due celle per gesto.
    const indicesToScratch = [idx];
    if (equippedGrattatore?.effect === "doubleCell" && card.mechanic !== "doppioOnulla") {
      const unscratched = cells.map((c,i) => ({c,i})).filter(x => !x.c.scratched && x.i !== idx && !x.c.isItem);
      if (unscratched.length > 0) {
        indicesToScratch.push(pick(unscratched).i);
        setRevealMsg("💿 x2!");
        setTimeout(() => setRevealMsg(null), 800);
      }
    }

    // "Gratta tutto" e la barra spaziatrice non passano dal primo tocco
    const newCells = [...cells];
    indicesToScratch.forEach(i => { newCells[i] = {...newCells[i], scratched: true}; });
    // Gli aiuti scoprono solo inchiostro già stampato. Non creano un tris.
    let help=null;
    const turn=order.current.length;
    const same=(c)=>!c.scratched && !c.isItem && c.symbol===newCells[idx].symbol;
    if(card.id==="puzzle" && !turn) {
      help={index:newCells.findIndex(same),text:"Pezzo gemello · nessuna usura"};
    } else if(card.id==="turistaPerSempre" && newCells[idx].isJolly) {
      help={index:newCells.findIndex(c=>!c.scratched&&!c.isItem),text:"Passaporto · scalo gratuito"};
    } else if(card.id==="jackpotMix" && equippedGrattatore && !turn) {
      help={index:newCells.findIndex((c,j)=>!c.scratched&&!c.isItem&&j%3===idx%3),text:"Ingranaggio · seconda casella"};
    }
    const bonus=help && help.index>=0 ? 1:0;
    if(bonus) {
      const j=help.index;
      newCells[j]={...newCells[j],scratched:true};
      order.current.push(j);
      setRevealMsg(help.text);
      setTimeout(()=>setRevealMsg(null),1200);
    }
    setCells(newCells);
    const newScratched = scratched + indicesToScratch.length + bonus;
    setScratched(newScratched);
    const revealedNow = indicesToScratch.map(i => newCells[i]);
    order.current.push(...indicesToScratch);
    advanceCat(newCells,idx);

    // ── Trappole fuoco (boccaDrago): danno all'unghia, poi si prosegue come match
    const trapHits = shieldTraps(revealedNow.filter(c => c.isTrap).length);
    for (let t = 0; t < trapHits; t++) { onNailDamage?.(); AudioEngine.scratch(); }
    if (precise && precision) {
      setSaved(n=>n+1);
      AudioEngine.paperNote(3);
    } else if(!lane) revealedNow.filter(c => !c.isTrap).forEach(() => onCellScratch(!!equippedGrattatore));

    // ── collect mechanic ──────────────────────────────────────────
    if (card.mechanic === "collect") {
      if (revealedNow.some(c => c.isStop)) {
        if(!guard.left){
          setRevealMsg(null);
          setHitStop(true);
          stopWithLoss();
          return;
        }
        AudioEngine.paperNote(3);
        const magnet=guard.limit===2&&guard.left===1;
        AudioEngine.boltImpact(magnet);
        setRevealMsg(magnet?"Magnetica · secondo STOP bloccato":"Bullone · STOP bloccato");
        setTimeout(()=>setRevealMsg(null),1200);
        return;
      }
      const newCollected = collectedRef.current + revealedNow.reduce((s, c) => s + (c.value || 0), 0);
      collectedRef.current = newCollected;
      setCollected(newCollected);
      if (newCells.every(c => c.scratched || c.isStop)) { declareWin(newCollected); }
      return;
    }

    // ── setteemezzo mechanic ──────────────────────────────────────
    if (card.mechanic === "setteemezzo") {
      // Valori tutti positivi: se il totale non sballa, nessun parziale ha sballato
      const gained = revealedNow.reduce((s, c) => s + (c.value || 0), 0);
      const {sum:newSum,burn}=settleDraw(runningSumRef.current,gained,pair,burned!==null);
      if(burn){
        setBurned(idx);
        AudioEngine.paperNote(3);
        setRevealMsg("Carta bruciata · il punteggio resta "+String(newSum).replace(".",","));
        setTimeout(()=>setRevealMsg(null),1200);
      }
      runningSumRef.current = newSum;
      setRunningSum(newSum);
      const beats = newSum > (card.bancoTotal || 0);
      if (newSum > 7.5) { setBusted(true); onNailDamage?.(); stopWithLoss(); }
      // 7½ esatto è il massimo: si incassa subito, un'altra carta farebbe solo danni.
      else if (newSum === 7.5 || (newScratched >= totalCells && beats)) { bankSeven(newSum); }
      else if (newScratched >= totalCells) stopWithLoss();
      return;
    }

    // ── ruota mechanic ─────────────────────────────────────────────
    if (card.mechanic === "ruota") {
      AudioEngine.scratch();
      if (newScratched >= totalCells) {
        resolveRuota(newCells);
      }
      return;
    }

    // ── doppioOnulla mechanic ─────────────────────────────────────
    if (card.mechanic === "doppioOnulla") {
      if (revealedNow[0].isDoppioWin) { declareWin(doppioPrize); }
      else stopWithLoss();
      return;
    }

    // ── Normal match / jolly / trap ───────────────────────────────
    // matchWinPrize: mai €0, anche su un biglietto nato perdente (Malocchio)
    const sym = checkWin(newCells);
    if (sym && !winFound) { setMatchedAt(newScratched); declareWin(matchWinPrize(card)*stake, sym); }
    if (newScratched >= totalCells && !sym && !winFound) stopWithLoss();
  };

  const scratchAll = () => {
    if (NO_MATCH_MECHANICS.has(card.mechanic) || locked) return;
    if (scratchBlocked) { warnBlocked(); return; }
    const opening = quickScratchIndices(cells,cat);
    if (!opening.length) return;
    const newCells = [...cells];
    opening.forEach(i=>{newCells[i]={...cells[i],scratched:true};});
    order.current.push(...opening);
    const fresh = opening.map(i=>newCells[i]);
    if (cat?.phase==="hunt") setCat({...cat,phase:"skipped"});
    else advanceCat(newCells,opening.at(-1));
    setCells(newCells);
    if (!equippedGrattatore && nailState === "marcia") scratchedWhileMarcia.current = true;
    // Macchia TUTTE le celle appena grattate SOLO se l'unghia è marcia (rosso).
    // Sanguinante (arancione) non sporca la carta visivamente.
    if (!equippedGrattatore && nailState === "marcia") {
      setBloodyCells(prev => {
        const next = new Set(prev);
        opening.forEach(i=>next.add(i));
        return next;
      });
    }
    fresh.filter(c => c.isItem).forEach(c => onItemFound?.(c.itemId));
    const trapHits = shieldTraps(fresh.filter(c => c.isTrap).length);
    for (let t = 0; t < trapHits; t++) onNailDamage?.();
    fresh.filter(c => !c.isTrap && !c.isItem).forEach(() => { AudioEngine.scratch(); onCellScratch(!!equippedGrattatore); });
    setScratched(scratched+opening.length);
    if (scratched+opening.length < newCells.length) return;
    const sym = checkWin(newCells);
    if (sym && !winFound) { declareWin(matchWinPrize(card)*stake, sym); }
    else if (!sym && !winFound) stopWithLoss();
  };

  // Fermarsi fissa la mano. Scoprire l’importo non pesca carte e non costa usura.
  const bankSeven = total => {
    const prize=setteEMezzoPrize(total,card.bancoTotal,card.baseAward);
    if(!prize || banked)return;
    bankHand(true);
    onCardActivate?.("banked");
    if(awardOpen)declareWin(prize);
  };
  const revealAward = () => {
    if(awardOpen || finished || showNoWin)return;
    openAward(true);
    if(banked)declareWin(setteEMezzoPrize(runningSumRef.current,card.bancoTotal,card.baseAward));
  };
  const handleFinish = (claiming) => {
    if (finished || finishedRef.current) return;

    // Sette e Mezzo, "Fermati e incassa": il pulsante compare solo quando la
    // somma batte il Banco. Il premio dipende dal punteggio raggiunto.
    if (card.mechanic === "setteemezzo" && claiming && !winFound) {
      bankSeven(runningSumRef.current);

      return;
    }

    if (card.mechanic==="collect" && claiming && !winFound) {
      declareWin(collectedRef.current);
      return;
    }
    finishedRef.current = true;
    setFinished(true);

    if (claiming && winFound) {
      onDone({
        bluffFailed: bluff.current, win: !cancelled && winPrize > 0, prize: cancelled ? 0 : winPrize,
        cellsScratched: scratched, matchedAt, message: cancelled ? CANCELLED_MSG : undefined,
        base:winBaseRef.current, localSteps: cancelled ? [] : localRef.current.steps,
      });
      return;
    }

    // Sconfitta o abbandono. Sballo e STOP hanno già il loro castigo
    // (danno all'unghia / accumulato perso): niente malus in più.
    let msg = lossReason();
    const hasBullone = equippedGrattatore?.effect === "ignoreMalus";
    const bulloneSuccess = hasBullone && roll(0.8);
    const ignoreMalus = winFound || bulloneSuccess || hitStop || busted;
    if (hasBullone && !hitStop && !busted && card.malus) {
      msg += bulloneSuccess
        ? " Il Bullone ti salva dalla penalità."
        : " Stavolta il Bullone non è bastato.";
    }
    const malusType = ignoreMalus || waivedFee(card,intro) ? null : card.malus?.type;
    if (malusType === "payExtra" || malusType === "nailDamage") msg += ` ${card.malus.desc}`;
    onDone({
      win: false,
      prize: malusType === "payExtra" ? -card.malus.amount : 0,
      message: msg, cellsScratched: scratched, abandoned:!showNoWin,
      applyNailMalus: malusType === "nailDamage",
      malusAmount: card.malus?.amount || 0,
    });
  };

  const tier = Math.min(4, Math.max(1, card.tier || 1));

  // Count matching symbols for highlighting
  const revealedCounts = {};
  cells.filter(c => c.scratched).forEach(c => {
    revealedCounts[c.symbol] = (revealedCounts[c.symbol] || 0) + 1;
  });

  // Le carte della serie hanno una matrice comune, con override per l'editor.
  const layout = layoutOverride || ticketLayout(card.id);
  // Gli esiti si posano sopra il biglietto, gli avvisi nella colonna di destra:
  // il biglietto non cambia mai misura e non si scorre.
  const [overlayHost, setOverlayHost] = useState(null);
  const toOverlay = (node) => (overlayHost && node) ? createPortal(node, overlayHost) : null;
  const toSide = (node) => (gameHost && node) ? createPortal(node, gameHost) : null;

  const guide = ticketGuide(card,{intro});
  // Avviso "non puoi grattare" (unghia morta, grattatore da combattimento)
  const blockBanner = deadNailWarn && <div role="alert" className="st-block k-pop">{deadNailWarn}</div>;
  const isMinigame = MINIGAME_MECHANICS.has(card.mechanic);
  const isRuota = card.mechanic === "ruota";
  const isSette = card.mechanic === "setteemezzo";
  const bancoTotal = card.bancoTotal || 0;
  const ahead = isSette && !busted && runningSum > bancoTotal;
  const invalid = cancelled || bluff.current || card.isContrabbando;
  const winning = winFound && !invalid && !night && !casino ? payingCells(cells,card,winSymbol,order.current) : [];
  const payout = ticketSettlement(invalid?0:winPrize,card.id,{...settlement,card,opened:matchedAt??scratched});
  const sprint=sprintLimit(settlement?.player,card,settlement?.currentBiome);
  const sprintLive=scratched<sprint || (isSette && ahead && scratched===sprint);
  const extra=ticketExtras(settlement?.player,card,payout.total,{intro,base:winBaseRef.current});
  const detail = [];
  if(invalid) detail.push(cancelled?"L’unghia ha rovinato il biglietto.":"Biglietto falso. Un colpo all’unghia.");
  else if(winFound){
    if(bis) detail.push("Bis del Disco Rotto · metà listino arrotondata per difetto");
    detail.push(...extra.lines);
    if(card.mechanic==="jolly"&&winning.some(i=>cells[i]?.isJolly))detail.push("Tris + jolly");
    if(burned!==null)detail.push("Carta bruciata · sballo evitato");
    if(isSette)detail.push(runningSum===7.5?"7½ esatto":card.bancoTotal>=6 && runningSum===card.bancoTotal+.5 && (card.baseAward??1)<2?"Di misura · mezzo punto sopra il Banco":"Banco battuto");
    if(casino||arcade)detail.push(nightReason);
    if(intro)detail.push(finalIntroTicket?"Scegli un solo premio":"Da Carmelo puoi già incassare");
    if(payout.cinquino)detail.unshift("Cinquino"+(payout.cinquino===8?" sprint":"")+" +€"+payout.cinquino);
  }
  const beats=winFound&&!invalid?winSequence(localRef.current,payout):[];
  const close=!locked&&!winFound&&!night&&!casino&&!lane&&!scratchBlocked&&REVEAL_MECHANICS.has(card.mechanic)
    ?openChances(cells,card.matchNeeded):null;
  const callAt=pair?.id==="latoB"&&pair.active?5:3;
  const showdown=close&&(close.last>=0||(close.targets.length&&cells.length-scratched<=callAt))&&cat?.phase!=="hunt";
  const offer=showdown&&!intro?bisWithPair(card,equippedGrattatore,cells.length-scratched,close.targets,pair):0;
  // La corsia usa tutta la superficie stampata.
  const gridRows = Math.max(1, Math.ceil(cells.length / (card.cols || 1)));
  const gridSize = "100%";

  const askAboutRot = canWarnAboutRot({
    locked, winFound, scratched, totalCells, counts:revealedCounts,
    protectedByTool:!!equippedGrattatore, alreadyWarned:nailAdviceDismissed||showFirstWarning,
    rot:nailState==="marcia" || scratchedWhileMarcia.current
  });
  const playContent = casino ? (
    <Banco13 card={card} tool={equippedGrattatore} closed={locked} blocked={scratchBlocked} warn={warnBlocked}
      wear={()=>{
        setScratched(n=>n+1);
        if(!equippedGrattatore&&nailState==="marcia") scratchedWhileMarcia.current=true;
        onCellScratch(!!equippedGrattatore);
      }}
      settle={(amount,text)=>{reason(text);if(amount)declareWin(amount);else stopWithLoss()}}/>
  ) : lane ? (
    <SteadyHand won={!!cells[0].isDoppioWin} closed={locked} paused={lanePaused||askAboutRot}
      blocked={scratchBlocked} warn={warnBlocked} onStart={()=>onCardActivate?.("started")} onHit={()=>onNailDamage?.()} onFinish={()=>doScratch(0)}/>
  ) : isMinigame ? (
    <div className="k-sheet" style={{ margin: "auto", maxWidth: "86%", fontSize: 18 }}>{guide.how}</div>
  ) : isRuota ? (
    <div className="st-reels">
      {cells.map((cell, idx) => {
        const match = winFound && cells.every(c => c.scratched) && cells.filter(c => c.symbol === cell.symbol).length > 1;
        return (
          <button key={idx} type="button" className={`st-reel${cell.scratched ? " is-still" : ""}${match ? " is-win" : ""}`}
            disabled={cell.scratched || locked} onClick={() => doScratch(idx)}
            aria-label={cell.scratched ? `Rullo ${idx + 1}: ${cell.symbol}` : `Ferma il rullo ${idx + 1}`}>
            <span className="st-reel-sym">{cell.scratched && cell.isItem
              ? <Asset id={`item-${cell.itemId}`} emoji={cell.symbol} size="1em"/>
              : <PrintMark symbol={cell.scratched ? cell.symbol : (reelSpinSyms[idx] || "?")}/>}</span>
            <span className="st-reel-key">{cell.scratched ? (match ? "UGUALE" : "FERMO") : "FERMA"}</span>
          </button>
        );
      })}
    </div>
  ) : (
    <div data-scratch-field={locked?undefined:""} className={isCat?"cat-board"+(cat?.turns?" tracking":""):undefined} style={{
      display: "grid", gridTemplateColumns: `repeat(${card.cols}, 1fr)`, gridTemplateRows: `repeat(${gridRows}, 1fr)`,
      gap: "2%", width: gridSize, height: gridSize, margin: "auto",
      background: bloodyCells.size > 0 || scratchedWhileMarcia.current
        ? "repeating-conic-gradient(#b3291a66 0 25%, transparent 0 50%) 0 0 / 6px 6px" : "transparent",
    }}>
      {cells.map((cell, idx) => {
        if(isSette && idx===burned)return <BurnedCard key={idx} cell={cell}/>;
        const matchCount = revealedCounts[cell.symbol] || 0;
        return (
          <ScratchCell guardNumber={protectedStops.indexOf(idx)+1} catPrint={isCat} gift={cat?.opened?.includes(idx)}
            eyes={!winFound && cat?.phase==="hunt" ? idx===cat.target ? "real" : idx===cat.decoy ? "echo" : null : null}
            finalFoil={!!showdown&&close.last===idx} contender={!!showdown&&close.lit.has(idx)} precision={precision} pulseIndex={winning.indexOf(idx)}
            toolId={equippedGrattatore?.id} key={idx} cell={cell} idx={idx}
            onScratch={doScratch} finished={locked}
            isWinSymbol={winning.includes(idx)}
            isPartialMatch={cell.scratched && !winFound && matchCount >= 2 && matchCount < card.matchNeeded}
            bloodMode={nailState === "marcia"} isBloody={bloodyCells.has(idx)}
            blocked={scratchBlocked} onBlockedAttempt={warnBlocked}
            ambidestri={ambidestri} themeColor={card.theme?.border} fill printSkin
            /* La festa cresce col valore del biglietto. */
            winTier={tier} />
        );
      })}
      {cat && !winFound && <CatLeap cat={cat}/>}
    </div>
  );

  const reducedByRot = !finished && (nailState === "marcia" || scratchedWhileMarcia.current);
  const canScratchAll = !locked && !winFound && scratched < totalCells && !NO_MATCH_MECHANICS.has(card.mechanic);

  const remaining = totalCells - scratched;
  const doubleCell = equippedGrattatore?.effect === "doubleCell";
  const risk = card.mechanic === "collect" ? collectRisk(remaining, doubleCell,guard.stops) : 0;

  return (
    <div className="st-play" data-cat-win={isCat && winFound && !invalid ? "" : undefined}>
      {cat && huntHost && createPortal(<CatReceipt cat={cat} cells={cells} won={winFound && !invalid} symbol={winSymbol}/>,huntHost)}
      {/* ═══ IL BANCO — Sette e Mezzo: l'avversario sta di fronte, sopra le tue carte ═══ */}
      {isSette && (
        <BancoTable cards={card.bancoCards || []} total={bancoTotal} mine={runningSum} played={scratched}
          base={awardOpen?(card.baseAward??1):null} waiting={banked&&!awardOpen} doubleCell={doubleCell} busted={busted} ahead={ahead} sure={!!card.sureWin} closed={locked} />
      )}
      {/* ═══ CONTATORI — quello che devi guardare mentre gratti ═══ */}
      {card.mechanic === "collect" && (
        <div className="st-strip" data-state={hitStop || (!winFound && !guard.left && risk >= .5) ? "hot" : undefined}>
          <span>BOTTINO</span><b key={collected} className="k-pop">€{hitStop ? 0 : collected}</b>
          <span className="st-say" aria-live="polite">
            {hitStop ? (collected ? `STOP · persi €${collected}` : "STOP · bottino vuoto") : winFound ? collectReceipt(remaining,guard.stops) :
              <>{guard.stops} STOP su {remaining} caselle<br/>
                {guard.left?<span className="st-risk">{guard.limit===2?"Bullone + Magnetica":"Bullone"} · blocchi {guard.left} STOP</span>:
                <span key={remaining} className="st-risk k-pop">Rischio {doubleCell ? "su due caselle" : "al prossimo colpo"} {Math.round(risk * 100)}%</span>}
              </>}
          </span>
          {!hitStop && !winFound && !finished && collected > 0 && <KBtn onClick={() => handleFinish(true)}>Incassa ora</KBtn>}
        </div>
      )}
      {card.mechanic === "doppioOnulla" && !finished && (
        <div className="st-strip">
          <span>IN PALIO</span><b>€{doppioPrize}</b>
          <span className="st-say">{lastWonPrize > 0 ? `Il doppio dell'ultima vincita (€${lastWonPrize}), al massimo €${doppioStake}` : "Non hai ancora vinto niente: vale il premio del biglietto"}</span>
        </div>
      )}

      {night ? <Board pair={pair?.active?pair.id:null} card={card} dragon={dragon} closed={locked} tool={equippedGrattatore}
        relics={relicEffects} block={warnBlocked} blocked={scratchBlocked} ambidestri={ambidestri}
        wear={(skip,item)=>{
          setScratched(n=>n+1);
          if(!item&&!equippedGrattatore&&nailState==="marcia") scratchedWhileMarcia.current=true;
          if(!skip) onCellScratch(!!equippedGrattatore);
        }}
        onItem={onItemFound} shield={shieldTraps} damage={onNailDamage}
        onTooth={()=>onCardActivate?.("goldTooth")} win={arcade?(amount,text)=>{reason(text);declareWin(amount)}:declareWin}
        lose={msg=>{reason(msg);stopWithLoss()}} leave={()=>handleFinish(false)}/> : <>
      {stake>1 && <div className="st-strip"><span>Patto firmato</span><b>×{stake}</b><span>Premio massimo €{stake*card.maxPrize}</span></div>}
      <div className="st-stage">
        {!stake && <Pact player={settlement?.player} onChoose={cost=>{sign(cost.length+1);onCardActivate?.("pact",cost)}}/>}
        <div ref={setOverlayHost} className="st-outcome" />
        <div inert={!stake ? "" : undefined} style={!stake?{visibility:"hidden"}:undefined} className="ticket97 st-ticket" {...ticketLight} data-ticket-face={card.id}>
          <TicketHeader card={stake>1?{...card,maxPrize:card.maxPrize*stake}:card} layout={layout} />
          <div style={{ position: "absolute", inset: inset(layout.play), zIndex: 2, containerType: "size",
            display: "flex", alignItems: "center", justifyContent: "center" }}>
            {playContent}
          </div>
        </div>
      </div>
      </>}
      {blockBanner}

      {/* ═══ SOTTO IL BIGLIETTO — a che punto sei e cosa puoi fare ═══ */}
      {choosingGift && <CatChoice cells={cells} choose={chooseGift}/>}
      {isSette && !winFound && !showNoWin && !finished && (
        <div className="seven-slip" data-banked={banked}>
          <div className="seven-stub"><small>{banked?"HAI VINTO":"PREMIO"}</small>
            <span>{banked?"Gratta qui →":awardOpen?"Se vinci":"Gratta quando vuoi"}</span>
          </div>
          <div className="seven-foil" data-scratch-field="">
            {awardOpen ? <strong className="k-pop">€{card.baseAward??1}</strong>
              : <ScratchCell scratchLabel="Gratta il premio" printSkin fill idx={4} cell={{scratched:false}}
                  toolId={equippedGrattatore?.id} onScratch={revealAward}/>}
          </div>
          <div className="seven-call">
            {banked ? <strong>Mano chiusa · {scratched} su 4</strong> : ahead ?
              <><KBtn size="small" kind="dark" onClick={()=>doScratch(cells.findIndex(c=>!c.scratched))}>Pesca ancora</KBtn>
                <KBtn className="k-pop seven-stop" onClick={()=>handleFinish(true)}>Mi fermo</KBtn></> :
              <><span>{scratched ? "Scopri un’altra carta" : "Gratta una carta"}</span>
                {scratched>0 && <KBtn kind="dark" size="small" onClick={()=>handleFinish(false)}>Lascia</KBtn>}</>}
          </div>
        </div>
      )}
      {!isSette && !night && !lane && !casino && !!stake && !choosingGift && !winFound && !showNoWin && <div className="st-dock">
        {showdown ? <LastCall chances={close} tourist={card.id==="turistaPerSempre"} remaining={remaining} paused={lanePaused||askAboutRot}/> : <div className="st-progress">
          <span className="k-spread"><span>{isRuota ? "Rulli fermati" : "Caselle grattate"} {scratched} / {totalCells}</span>
            <span style={{ color: equippedGrattatore ? "#8ab9e7" : "#ffcf38" }}>
              {cat?.phase==="hunt" ? (cat.turns ? "Sfiora le ombre" : "È qui! Gratta gli occhi verdi") : cat?.phase==="helped" ? "Aiuto ricevuto" : isRuota ? "Clicca un rullo per fermarlo" : equippedGrattatore ? "Il grattatore evita l’usura" : precision ? saved ? "Usura risparmiata "+saved : "Segui la fascia o tieni premuta la freccia destra" : "Trascina per grattare"}</span></span>
          <div className="k-meter"><span style={{ width: `${totalCells ? scratched / totalCells * 100 : 0}%` }} /></div>
        </div>}
        {!finished && !showNoWin && !askAboutRot && !winFound && <>
          {offer>0 && <KBtn className="disc-offer" size="small" onClick={()=>{takeBis(true);declareWin(offer*stake);}}>Bis · €{offer*stake} base</KBtn>}
          {!offer && canScratchAll && <KBtn kind="plain" size="small" title={cat?.phase==="hunt"?"Salta la caccia e gratta tutte le caselle con usura normale.":isCat?"Se spunta il gatto, la grattata si ferma per lasciarti scegliere.":precision?"Scopri subito tutte le caselle con usura normale.":undefined} onClick={scratchAll}>{cat?.phase==="hunt"?"Salta e gratta tutto":"Gratta tutto"}</KBtn>}
          {!offer && scratched > 0 && <KBtn kind="dark" size="small" onClick={() => handleFinish(false)}>Lascia il biglietto</KBtn>}
        </>}
      </div>}

      {/* ═══ AVVISI NELLA COLONNA DI DESTRA ═══ */}
      {toSide(pair&&!offer&&!finished&&!winFound&&!showNoWin&&<TicketPair pair={pair} burned={burned!==null}/>)}
      {toSide(offer>0 && <div className="st-note luck-slip"><b>{remaining>3?"Lato B · Bis anticipato":"Bis · Disco Rotto"}</b>Ti manca un simbolo. Prendi €{offer} di base o continua a grattare. Valgono i moltiplicatori.</div>)}
      {toSide(!intro && !finished && !winFound && !showNoWin && sprint>0 && (
        <div className="st-note sprint-slip" data-fast={sprintLive}>
          <b>Cinquino <span>{sprintLive?"+€8":"+€5"}</span></b>
          <div className="sprint-stamps" aria-hidden="true">{Array.from({length:sprint},(_,i)=><i key={i} data-used={i<scratched}/>)}</div>
          {banked ? "Mano chiusa. Scopri il premio." : isSette && ahead && scratched===sprint ? "Fermati per +€8. Se peschi ancora, puoi vincere +€5." :
            sprintLive ? "Vinci entro "+sprint+(isSette?" carte":" caselle")+". Dopo, +€5." : "Vinci per incassarlo. Se perdi, resta attivo."}
        </div>
      ))}
      {toSide(!intro && !finished && !winFound && !showNoWin && card.paid>0 && !card.bluffCard && !card.isContrabbando && settlement?.player && petalsPerLoss(settlement.player)>0 && (
        <div className="st-note luck-slip"><b>Fortuna · {settlement.player.petals||0}/4</b>
          {(settlement.player.petals||0)+petalsPerLoss(settlement.player)>=4?"Se perdi recuperi €"+String(Math.min(card.paid,25)).replace(".",",")+".":"Se perdi, +"+petalsPerLoss(settlement.player)+(petalsPerLoss(settlement.player)===1?" petalo.":" petali.")+" A 4 recuperi fino a €25."}
        </div>
      ))}
      {toSide(reducedByRot && !equippedGrattatore && (
        <div className="st-note is-bad"><b>Unghia marcia</b>{scratchedWhileMarcia.current || scratched>0 ? 'Unghia marcia durante la grattata. Resta il 25% del premio.' : 'Premio al 25%. Cambia dito o impugna un grattatore prima di iniziare.'}</div>
      ))}
      {toSide(settlement?.player?.prizeSeal && !finished && (
        <div className="st-note"><b>GrattaMania ×3</b>Il prossimo premio vale il triplo. Se perdi, il sigillo resta.</div>
      ))}
      {toSide(grattaMania && !finished && (
        <div className="st-note is-bad"><b>GrattaMania</b>Premio ×{maniaFactor(settlement.player)}. A fine biglietto, {maniaHits(settlement.player)} {maniaHits(settlement.player)===1?"danno":"danni"} sul dito in uso. Anche con un attrezzo.</div>
      ))}
      {toSide(!guide.risk && card.malus && card.malus.type !== "nailBleed" && !finished && (
        <div className="st-note is-bad"><b>Se perdi</b>{card.malus.desc}</div>
      ))}
      {toSide(extraTiles.length > 0 && (
        <div className="st-note"><b>Tessere extra</b>
          <div className="k-row" style={{ gap: 8, marginTop: 6 }}>
            {extraTiles.map((id, i) => {
              const def = ITEM_DEFS[id];
              return <KBtn key={i} size="small" onClick={() => onExtraTileUsed?.(id, i)}><Asset id={`item-${id}`} size="1.25em" emoji={def?.emoji}/> {def?.name || id}</KBtn>;
            })}
          </div>
        </div>
      ))}

      {/* ═══ ESITI, POSATI SUL BIGLIETTO ═══ */}
      {toOverlay(revealMsg && <div role="status" className="st-toast k-pop">{revealMsg}</div>)}
      {winFound && !finished && (
        <WinPanel cancelled={!!invalid} amountLabel={"€"+payout.total}
          tool={equippedGrattatore} beats={beats} cost={intro ? 0 : card.paid??card.cost} chain={night ? Math.min(scratched,4) : winning.length} detail={detail.join(" · ")}
          onOk={() => handleFinish(true)}
          okLabel={invalid ? "Chiudi" : finalIntroTicket ? "Vai ai premi" : intro ? "Metti da parte" : "Ritira"}
          aside={!invalid && scratched < totalCells && !locked ? "o continua a grattare" : null}/>
      )}
      {showNoWin && !finished && (
        <NoWinPanel extra={extra} onOk={() => handleFinish(false)} okLabel={finalIntroTicket ? "Torna da Carmelo" : "Avanti"}
          reason={lossReason()} />
      )}
      {toOverlay(finished && (
        <div role="status" className="st-toast k-pop">{winFound && !invalid ? (intro ? "Premio in gioco" : "Premio ritirato") : winFound ? "Vincita annullata" : showNoWin ? (extra.refund ? "Rimborso ricevuto" : "Nessun premio") : "Biglietto lasciato"}</div>
      ))}

      {askAboutRot && (
        <KWindow label="Occhio" title="Stai grattando con un'unghia marcia" width={600} z={9500}
          footer={<>
            <KBtn kind="plain" onClick={() => { onAdviceShown?.(); setNailAdviceDismissed(true); }}>Continua lo stesso</KBtn>
            <KBtn kind="red" onClick={() => handleFinish(false)}>Lascia il biglietto</KBtn>
          </>}>
          <p style={{ margin: 0, fontSize: 20, lineHeight: 1.35 }}>Se vinci, prendi il 25% del premio. Se lasci, perdi il biglietto e si applicano le eventuali penalità.</p>
        </KWindow>
      )}
    </div>
  );
}
