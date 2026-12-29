import { CHANGE_COST } from "./utils/combat.js";
import { leaveCounter } from "./utils/carmelo.js";
import {readTicketCollection,recordTickets} from "./utils/ticketCollection.js";
import {hasRelic} from "./utils/hasRelic.js";
import {PrintSettings} from "./components/cast/PrintSettings.jsx";
import {Vizi} from "./components/Vizi.jsx";
import {enterBoss,recoverAtGate} from "./utils/counter.js";
import {VICES,drawVices,pickVice} from "./utils/vices.js";
import { PrintMark } from "./components/PrintMark.jsx";
import {miniPrize,winSequence} from "./utils/ticketBeats.js";
import { ticketSettlement } from "./utils/ticketPlay.js";
import { canChangeScratchTool, creditLiveMinigame, liveOutcome } from "./utils/ticketSession.js";
import {toothRelic} from "./utils/nightGames.js";
import { useState, useCallback, useEffect, useRef, lazy, Suspense } from "react";
import { C, FONT, MAX_ITEMS, W, R } from "./data/theme.js";
import { KEYFRAMES, EFFECTS_CSS } from "./styles/animations.js";
import { useLog } from "./hooks/useLog.js";
import { useMeta } from "./hooks/useMeta.js";
import { useAudioTheme } from "./hooks/useAudioTheme.js";
import { useVictoryCanvas } from "./hooks/useVictoryCanvas.js";
import { useNailEffects } from "./hooks/useNailEffects.js";
import { useNailHandlers } from "./hooks/useNailHandlers.js";
import { useItemHandlers } from "./hooks/useItemHandlers.js";
import { useShopHandlers } from "./hooks/useShopHandlers.js";
import {Mania} from "./components/Mania.jsx";
import {finishMania,resolveSeal} from "./utils/mania.js";
import { finishFortuneNode } from "./utils/fortune.js";
import { combatToolAllowed } from "./utils/grattatore.js";
import {notePairs} from "./utils/ticketSynergies.js";
import {preparePair} from "./utils/crafting.js";
import { ticketExtras, creditExtras, tickSmoke, smokeNote } from "./utils/ticketExtras.js";
import { useScratchHandlers, washAfterTicket } from "./hooks/useScratchHandlers.js";
import { useNodeHandlers } from "./hooks/useNodeHandlers.js";
import { useEventHandlers } from "./hooks/useEventHandlers.js";
import { useSpacebarShortcut } from "./hooks/useSpacebarShortcut.js";
import { useIsMobile } from "./hooks/useIsMobile.js";
import { useReducedMotion } from "./hooks/useReducedMotion.js";
import { RELIC_DEFS } from "./data/items.js";
import { BIOMES, CEDOLE, BIOME_PALETTE, BOSS_MIN_MONEY } from "./data/biomes.js";
import { AudioEngine } from "./audio.js";
import { Haptics } from "./utils/haptics.js";
import { FIXED_WEAR } from "./utils/wear.js";
import { scratchNail, degradeNailObj, duelDamage, healDamagedNails, clearLostNailCoatings } from "./utils/nail.js";
import { makeGrattatore } from "./data/items.js";
import { winLiveBand } from "./utils/npcEncounters.js";
import { generateCard, generateIntroCards } from "./utils/card.js";
import {
  generateMap,
  LABIRINTO_CELL_PRIZE, LABIRINTO_JACKPOT,
  TESORO_X_PRIZE, TESORO_JACKPOT,
  COMBINA_COMBO_PRIZE, COMBINA_MEGA_MULT,
} from "./utils/map.js";

import { S } from "./utils/styles.js";
import { assetUrl } from "./assets/registry.js";
import { Purse } from "./components/inventory/Purse.jsx";
import { handSide } from "./utils/handSide.js";
import { FingerCursor } from "./components/shell/FingerCursor.jsx";
import {stockGod,guardGod,refillGod} from "./utils/godMode.js";
import {stockShowcase,showManicure,lastTicket,readyTill} from "./utils/showcase.js";
import {TicketPocket} from "./components/shell/TicketPocket.jsx";
import { RunBar } from "./components/shell/RunBar.jsx";
import { NailRail } from "./components/shell/NailRail.jsx";
import { LogColumn, ReceiptPaper } from "./components/shell/LogColumn.jsx";
import { TickerRow } from "./components/shell/TickerRow.jsx";
import { RuleRail, RightRail, TableTopBar } from "./components/scratch/ScratchTable.jsx";
import { NodeThreshold, nodeTitle } from "./components/node/NodeThreshold.jsx";
import { IntroDesk } from "./components/intro/IntroDesk.jsx";
import { TutorialDesk } from "./components/intro/TutorialDesk.jsx";
import { SelectCardDesk } from "./components/desk/SelectCardDesk.jsx";
import { GameOverDesk, VictoryDesk, CedoleDesk } from "./components/desk/EndScreens.jsx";
import { MinigameTable, CoverCell, MazeGlyph } from "./components/minigame/MinigameTable.jsx";
import { CellDesk } from "./components/desk/CellDesk.jsx";
import { KBtn, KScreen, KWindow } from "./components/kit/Kit.jsx";
import { Pocket } from "./components/map/Pocket.jsx";
import { FoundModal, NailPickModal, NailLostModal, SmokeModal, SmokeCloud, DreamModal, TrophyToast, TrophiesModal, RelicsModal, StatsModal } from "./components/modals/GameModals.jsx";
import { Backpack } from "./components/inventory/Backpack.jsx";
import { TokenPouchModal } from "./components/tokens/TokenPouchModal.jsx";
import { TokenCollection } from "./components/tokens/TokenCollection.jsx";
import { ResetProgress } from "./components/desk/ResetProgress.jsx";
import { PedinaroDesk } from "./components/tokens/PedinaroDesk.jsx";
import { TokenChoiceModal } from "./components/tokens/TokenChoiceModal.jsx";
import { GameToasts } from "./components/shell/GameToasts.jsx";
import { TokenDebug, TokenPreviewBar } from "./components/tokens/TokenDebug.jsx";
import { TokenVisualLayer } from "./components/tokens/TokenVisualLayer.jsx";
import { TOKEN_VISUAL_CSS, visualOf, visualWrapperStyle, playLiquidPulse } from "./components/tokens/tokenVisuals.js";
import { onFx } from "./utils/fx.js";
import { TOKENS, TOKEN_RARITY, TOKEN_RELEASE, PEDINARO, NPC_GIFT_CHANCE } from "./data/tokens.js";
import {
  activeToken, createTokenState, pouchCapacity, acquireToken, resolveFullPouch, equipToken, discardToken,
  canSwapToken, onNodeResolved, returnToMap, onNegativeEvent, theftMult,
  openPedinaro, barterToken, barterChange, drawDistinct, compensationOffer, claimNpcGift,
  mapGenParams, onMapGenerated, rewindPlayer, callTelefono, telefonoTarget,
  dadoOptions, rollDado, chargesLeft, firstHitShield,
} from "./utils/tokens.js";
import { TitleScreen } from "./components/TitleScreen.jsx";
// ScratchCell usato solo dentro ScratchCardView — non serve importarlo qui
import { STORAGE_KEYS, getStored, setStored, removeStored } from "./utils/storage.js";
import { openLedger, recordBalance, creditMinigame } from "./utils/runLedger.js";
import { fmtMoney, roundMoney } from "./utils/money.js";

// ─── LAZY CHUNKS — ogni schermata scaricata on-demand ─────────────────────────
const ScratchCardView  = lazy(() => import("./components/ScratchCardView.jsx").then(m => ({ default: m.ScratchCardView })));
// DEV-only: galleria biglietti (?ticket=<cardId>) per rivedere l'impaginazione dei 17.
const TicketGallery    = lazy(() => import("./components/TicketGallery.jsx").then(m => ({ default: m.TicketGallery })));
const DoppioONullaView = lazy(() => import("./components/DoppioONullaView.jsx").then(m => ({ default: m.DoppioONullaView })));
const MapBoard         = lazy(() => import("./components/map/MapBoard.jsx").then(m => ({ default: m.MapBoard })));
const ShopView         = lazy(() => import("./components/ShopView.jsx").then(m => ({ default: m.ShopView })));
const LocandaView      = lazy(() => import("./components/LocandaView.jsx").then(m => ({ default: m.LocandaView })));
const EventView        = lazy(() => import("./components/EventView.jsx").then(m => ({ default: m.EventView })));
const CombatView       = lazy(() => import("./components/CombatView.jsx").then(m => ({ default: m.CombatView })));
// ═══════════════════════════════════════════════════════════════
//  G R A T T I N I  —  Beta 5
//  A roguelike scratch card game with ASCII aesthetics
// ═══════════════════════════════════════════════════════════════


// ─── LAZY FALLBACK — schermata di attesa per i chunk on-demand ───────────────
function LazyFallback() {
  return (
    <div style={{
      flex:1, display:"flex", alignItems:"center", justifyContent:"center",
      color:"#333355", fontFamily:"monospace", fontSize:"11px", letterSpacing:"2px",
    }}>
      ░░░
    </div>
  );
}

// ─── UTILITY FUNCTIONS ───────────────────────────────────────
// Schermate "ferme" in cui una run senza unghie va chiusa subito (grattino,
// combattimento e cella gestiscono da sé la propria sconfitta)
const IDLE_SCREENS = new Set(["map", "event", "preScratch", "shop", "locanda", "selectCard", "node", "labirinto", "grattaCombina", "mappaTesor0"]);

// ═══════════════════════════════════════════════════════════════
//  MAIN GAME COMPONENT
// ═══════════════════════════════════════════════════════════════
export default function Grattini({ labTicket, backToLab, onPractice }) {
  // ─── DEV: ?ticket=<cardId> apre la galleria biglietti, saltando il gioco ───
  const devTicket = import.meta.env.DEV
    ? new URLSearchParams(window.location.search).get("ticket")
    : null;

  // ─── GAME STATE ─────────────────────────────────────────────
  const [screen, setScreen] = useState("title");
  const [player, setPlayer] = useState(null);
  const knownPairs=player?.knownPairs;
  useEffect(()=>{
    if(knownPairs?.length)setStored(STORAGE_KEYS.knownPairs,knownPairs);
  },[knownPairs]);
  useEffect(()=>{
    if(import.meta.env.VITE_GOD && screen==="map")setPlayer(refillGod);
  },[screen,setPlayer]);
  const [map, setMap] = useState(null);
  const [currentRow, setCurrentRow] = useState(0);
  const [visitedNodes, setVisitedNodes] = useState([]);
  const [currentNode, setCurrentNode] = useState(null);
  // ─── HOOK: useLog ───
  const { log, setLog, carmeloLog, setCarmeloLog, addLog, triggerNpcComment } = useLog();
  const [preScratchCount, setPreScratchCount] = useState(0);
  const [scratchingCard, setScratchingCard] = useState(null);
  const [toolChoice, setToolChoice] = useState(null);
  const [duelLocked,setDuelLocked]=useState(false);
  const [combatEnemy, setCombatEnemy] = useState(null);
  const [, setIntroCardsLeft] = useState(3);
  const [introPrizes, setIntroPrizes] = useState([]); // prizes from both intro cards, not yet pocketed
  const [, setCardSelectMode] = useState(false);
  const [, setSelectedCardIdx] = useState(null);
  const [returnScreen, setReturnScreen] = useState(null); // where to go back after scratch
  const [currentBiome, setCurrentBiome] = useState(0);
  const [counters, setGameStats] = useState({ nodesVisited:0, cardsScratched:0, scratchWins:0, scratchLosses:0 });
  const gameStats = {...counters, ...player?.runLedger, balance: player?.money || 0};
  const [firstScratchShown, setFirstScratchShown] = useState(false);
  const [cellaProgress, setCellaProgress] = useState(0); // graffi al muro in cella (0-8 = evaso)
  const [tutorialPage, setTutorialPage] = useState(0); // capitolo del quaderno: 0 dita · 1 duello · 2 strada · 3 pedina · 4 zaino
  // ─── HOOK: useMeta ───
  const {
    achievements,
    activeCedola, setActiveCedola,
    pendingCedoleOffer, setPendingCedoleOffer,
    achievementToast,
    showTrophies, setShowTrophies,
    showReliquie, setShowReliquie,
    discoveredRelics, discoverRelic,
    discoverToken, discoveredTokens, resetMeta,
    enabledRelics, toggleRelic, relicOverflow,
    showAllTimeStats, setShowAllTimeStats,
    unlockAchievement,
    updateAllTimeStats,
  } = useMeta();
  // ─── SPECIAL MINIGAME STATES ─────────────────────────────────
  const [huntHost, setHuntHost] = useState(null);
  const [scratchGameHost, setScratchGameHost] = useState(null); // colonna "sul tavolo" della grattata desktop
  const [labirintoState, setLabirintoState] = useState(null); // {pos, revealed, prize, grid, done}
  const [showSlip,openSlip]=useState(false);
  const [ticketPocket,setTicketPocket]=useState(false);
  const [purseOpen,openPurse]=useState(false);
  const [showPedine, setShowPedine] = useState(false); // G-01: collezione pedine (Archivio della home)
  const [castOpen,openCast]=useState(false);
  const [showResetProgress, setShowResetProgress] = useState(false); // Impostazioni → azzera progressi
  const [combinaState, setCombinaState] = useState(null); // gratta & combina
  const [tesoroState, setTesoroState] = useState(null); // mappa del tesoro
  // nessuno zoom — il contenuto riempie il frame 16:9 naturalmente

  // ─── HOOK: useAudioTheme ───
  const playingToken=player?.tokens?.counters ? activeToken(player.tokens) : null;
  useAudioTheme({ screen, currentNode, combatEnemy, currentBiome, speaker:playingToken==="cassa" });

  useEffect(() => AudioEngine.bindUI(), []);


  // Commenti reattivi al cambio schermata
  useEffect(() => {
    if (!player) return;
    if (screen === "shop") triggerNpcComment("shop");
    else if (screen === "combat") triggerNpcComment("combat");
    else if (screen === "map") triggerNpcComment("map");
  }, [screen]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Haptics al cambio schermata ──────────────────────────────
  useEffect(() => {
    if (screen === "gameOver")  Haptics.gameOver();
    if (screen === "victory")   Haptics.victory();
    if (screen === "combat")    Haptics.tap();
    if (screen === "map")       Haptics.tap();
  }, [screen]);

  const minigame = useRef(null);
  const placeRef=useRef();
  const inMini=["labirinto","grattaCombina","mappaTesor0"].includes(screen);
  const openedTicket=inMini?minigame.current?.card:scratchingCard;
  useEffect(()=>{
    if(screen!=="title" && player && !labTicket)recordTickets(player.scratchCards,openedTicket);
  },[player?.scratchCards,openedTicket,screen,labTicket]);
  const activity=scratchingCard?.name || (inMini?minigame.current?.card?.name:null) || nodeTitle(currentNode);
  placeRef.current="Quartiere "+(currentBiome+1)+" · Tappa "+Math.max(1,currentRow)+" · "+activity;
  const updatePlayer = useCallback((updates) => {
    const place=placeRef.current;
    setPlayer(p => {
      const updated = typeof updates === "function" ? updates(p) : {...p, ...updates};
      let next = recordBalance(p, import.meta.env.VITE_GOD ? guardGod(p,updated) : updated, place);
      if(next.nails!==p.nails){
        const clean=clearLostNailCoatings(next.nails);
        if(clean!==next.nails)next={...next,nails:clean};
      }
      if(next.cappelloSbirroWorn && !next.items.includes("cappelloSbirro"))next={...next,cappelloSbirroWorn:false};
      // Ka-ching! quando il money aumenta
      if (next.money > p.money) AudioEngine.cash();
      return notePairs(next);
    });
  }, []);

  // ─── GAME INITIALIZATION ───────────────────────────────────
  const startGame = () => {
    AudioEngine.init(); // sblocca AudioContext durante gesto utente
    const newPlayer = {
      money: 0,
      nails: Array(5).fill(null).map(() => ({ state: "sana", scratchCount: 0, implant: null, implantUses: 0, stats: { fortuna: 0, potenza: 0, resilienza: 0 }, heldItem: null, cremaHP: 0 })),
      activeNail: 0,
      items: [],
      grattatori: [makeGrattatore("bottone")], // regalo di Carmelo, una volta per partita
      equippedGrattatore: null,
      scratchCards: generateIntroCards(3),
      fortune: 0,
      fortuneTurns: 0,
      smokesTotal: 0,
      tumore: false,
      // Sprint 2: tick counters per risk/reward sigarette
      sigarettaTicks: 0, // -> unghiaNera quando raggiunge 0
      erbaTicks: 0,      // -> polliceVerde quando raggiunge 0
      consecutiveWins: 0,
      grattaMania: false,
      grattaManiaTurns: 0,
      skills: [],
      anzianaVisits: 0,
      vecchioVisits: 0,
      monetaCineseActive: false,
      clipViraleActive: false,
      cappelloSbirroWorn: false, // true = indossato e attivo
      // Sprint 4: tensione psicologica
      streamerFollowers: 0, // aumenta con streamerLive → donazioni dinamiche in combat
      snitchedOn: false,    // true dopo Snitch al Poliziotto → spacciatore ostile
      bluffsBought: 0,      // quanti falsi-vincenti comprati dallo spacciatore (stat)
      // Sprint 5: Giornaletto Porno
      giornalettoRead: false, // true mentre il giornaletto è letto recentemente → Poliziotto ti becca
      giornalettoTicks: 0,    // grattate rimanenti prima che svanisca l'effetto
      grattedCards: [], // storico carte grattate: [{typeId, tier, isWinner, prize, name}]
      lastWonPrize: 0, // ultimo premio vinto (per Doppio o Nulla x2)
      extraTiles: [], // tile extra nel grattino corrente (es. monetaCinese)
      relics: enabledRelics.map(id => RELIC_DEFS[id] ? {id, ...RELIC_DEFS[id]} : null).filter(Boolean), // reliquie abilitate dalla meta
      tokens: createTokenState(), // G-01: pedina attiva + custodia gettoni (solo run)
    };
    if (labTicket) {
      newPlayer.money = 100;
      newPlayer.scratchCards = [{...generateCard(labTicket),owned:true}];
      if (labTicket === "jackpotMix") newPlayer.equippedGrattatore = {...newPlayer.grattatori[0], inventoryIdx:0};
    }
    discoverToken("ottone");
    // Applica cedola attiva se presente
    let finalPlayer = newPlayer;
    const cedolaId = activeCedola;
    if (cedolaId) {
      const cedolaDef = CEDOLE.find(c => c.id === cedolaId);
      if (cedolaDef) {
        // bonusStartCard (Tacchino) resta in sospeso fino alla fine dell'intro: vedi leaveIntro
        finalPlayer = cedolaDef.apply(newPlayer);
        addLog(`Cedola attiva: ${cedolaDef.name}.`, C.gold);
      }
    }
    if(import.meta.env.VITE_GOD)finalPlayer=stockGod(finalPlayer);
    else if(import.meta.env.VITE_SHOWCASE)finalPlayer=stockShowcase(finalPlayer);
    if(import.meta.env.VITE_SHOWCASE&&!import.meta.env.VITE_GOD)finalPlayer={...finalPlayer,viceOffers:drawVices(finalPlayer)};
    setPlayer(notePairs({...finalPlayer, knownPairs:getStored(STORAGE_KEYS.knownPairs,[]), knownRecipes:finalPlayer.knownRecipes??getStored(STORAGE_KEYS.recipes,[]), runLedger:openLedger(finalPlayer)}));
    setMinigameResult(null);
    minigame.current = null;
    setNailDeathFlash(false);
    setCurrentBiome(0);
    setMap(generateMap(0));
    setCurrentRow(0);
    setVisitedNodes([]);
    setLog([]);
    setCarmeloLog(["Tre grattini. Puoi fermarti alla prima vincita.\nIl Bottone te lo regalo io."]);
    setPreScratchCount(0);
    setIntroCardsLeft(3);
    setIntroPrizes([]);
    setGameStats({ nodesVisited:0, cardsScratched:0, scratchWins:0, scratchLosses:0, combatsWon:0, combatsLost:0, nailsLost:0, dreamsHad:0, slotPlays:0, bestPrize:0, combosFired:0, _chirurgoUses:0, _broke:false });
    setFirstScratchShown(false);
    setVictoryRevealed(false);
    setTutorialPage(0);
    setScreen(import.meta.env.VITE_SHOWCASE ? "map" : labTicket ? "ticketLab" : "introScratch");
    addLog(`Benvenuto a ${BIOMES[0].name}!`, C.cyan);
    addLog(import.meta.env.VITE_GOD?"God Mode · Unghie invincibili, danni ×3, Oro ×8. Torna sulla mappa per rifornirti.":import.meta.env.VITE_SHOWCASE?"Scenario · Apri soldi, biglietti e zaino. Ricarica per ricominciare.":labTicket?"Banco di prova · partita indipendente.":"Carmelo ti dà un Bottone. Selezionalo prima di grattare.", C.gold);
  };

  const previewStarted=useRef(false);
  useEffect(()=>{
    if(import.meta.env.VITE_SHOWCASE&&!previewStarted.current){
      previewStarted.current=true;
      startGame();
    }
  },[]);

  // Fine dell'intro di Nonno Carmelo. Il grattino del Tacchino di Natale arriva
  // qui: messo subito nel mazzo diventava un quarto biglietto dell'intro (di cui
  // si intasca un solo premio) e "Rifiuta" lo buttava via.
  const leaveIntro = () => {
    const inherited=VICES.find(v=>v.id===getStored(STORAGE_KEYS.nextVice,null));
    if(inherited){
      updatePlayer(p=>({...p,vices:[inherited]}));
      removeStored(STORAGE_KEYS.nextVice);
      addLog("Vizio ereditato · "+inherited.name+". "+inherited.desc,C.gold);
    }
    if (player.bonusStartCard) {
      const bonusCard = {...generateCard(player.bonusStartCard), owned: true};
      updatePlayer(p => ({...p, scratchCards: [...p.scratchCards, bonusCard], bonusStartCard: null}));
      addLog(`Tacchino di Natale: un "${bonusCard.name}" gratis.`, C.gold);
    }
    // Chiusura forte dell'intro: nessun overlay o ritorno alla grattata deve
    // poter coprire la mappa dopo RIFIUTA o dopo la scelta del premio.
    setScratchingCard(null);
    setReturnScreen(null);
    setCardSelectMode(false);
    setSelectedCardIdx(null);
    setCurrentNode(null);
    setScreen("map");
  };

  const sacrifice = useRef(false);
  const { globalPainFlash, nailDeathFlash, setNailDeathFlash, screenShake, moneyBling } = useNailEffects({ sacrifice, player, screen, gameStats, unlockAchievement, updateAllTimeStats, addLog });

  // ─── HOOK: useVictoryCanvas ───
  const { victoryRevealed, setVictoryRevealed, victoryCanvasRef, victoryInput, revealVictory } = useVictoryCanvas({ screen });

  // ─── HELPER: isAlive ────────────────────────────────────────
  const isAlive = (nails) => {
    const n = nails || player?.nails;
    if (!n) return true;
    return n.some(nail => nail.state !== "morta");
  };

  // ─── RETE DI SICUREZZA UNGHIE ─────────────────────────────
  // "Quando una muore, passi automaticamente alla prossima" (tutorial): eventi,
  // combattimento e sogni uccidevano un'unghia senza spostare quella attiva,
  // che restava morta e bloccava la grattata finché non la si cambiava a mano.
  useEffect(() => {
    if (!player || player.nails[player.activeNail]?.state !== "morta") return;
    updatePlayer(p => {
      if (p.nails[p.activeNail]?.state !== "morta") return p;
      const alive = p.nails.findIndex(n => n.state !== "morta");
      return alive >= 0 ? {...p, activeNail: alive} : p;
    });
  }, [player?.nails, player?.activeNail, updatePlayer]); // eslint-disable-line react-hooks/exhaustive-deps

  // Zero unghie fuori da grattini e combattimenti (eventi, sogni, minigiochi):
  // prima la run restava in piedi senza vita.
  useEffect(() => {
    if (!player || scratchingCard || !IDLE_SCREENS.has(screen)) return;
    if (!isAlive(player.nails)) setScreen("gameOver");
  }, [player?.nails, screen, scratchingCard]); // eslint-disable-line react-hooks/exhaustive-deps

  // Anche Banco 13 e gli altri tavoli possono esaurire la mano prima del risultato.
  useEffect(()=>{
    if(!player || isAlive(player.nails)) return;
    if(screen==="doppioONulla" || scratchingCard){
      setScratchingCard(null);
      setDoppioONulla(null);
      setScreen("gameOver");
    }
  },[player?.nails,screen,scratchingCard]);

  // Ultima unghia persa in combattimento: game over dopo un attimo, il tempo di
  // vedere il colpo (prima il timer partiva dentro l'updater di setPlayer).
  useEffect(() => {
    if (screen !== "combat" || !player || isAlive(player.nails)) return;
    const t = setTimeout(() => {
      if(tryRewindCombat())return;
      setGameStats(s => ({...s, combatsLost: (s.combatsLost || 0) + 1}));
      setScreen("gameOver");
    }, 800);
    return () => clearTimeout(t);
  }, [player?.nails, screen]); // eslint-disable-line react-hooks/exhaustive-deps

  // Avvisi che spariscono da soli (components/shell/GameToasts.jsx)
  const [toasts, setToasts] = useState([]);
  const showToast = useCallback(({ emoji = "🔔", title = "", text, assetId, ms = 3200 }) => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts(t => [...t.slice(-3), { id, emoji, title, text, assetId, ms }]);
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), ms);
  }, []);

  // ─── HOOK: useItemHandlers ─── (prima di useNailHandlers: gli passa il popup)
  const {
    itemFoundModal, setItemFoundModal,
    nailEquipModal, setNailEquipModal,
    nailEquipCallbackRef,
    nailEquipResult, setNailEquipResult,
    smokeChoiceModal, setSmokeChoiceModal,
    showSmokeEffect,
    showInventoryPanel, setShowInventoryPanel,
    showItemFound,
    handleCardItemFound,
    handleSmoke,
    handleSaveSmoke,
    handleUseItem,
  } = useItemHandlers({ player, updatePlayer, addLog, showToast });

  // ─── HOOK: useNailHandlers ───
  const { playerRelicEffects, effectiveFortune, getActiveNailState, handleCellScratch, handleNailDamage, markHit, handleCombatCellScratch, consumeGrattatore } = useNailHandlers({
    player, updatePlayer, triggerNpcComment, scratchingCard, addLog, showToast,
  });
  // Riferimento stabile per HUD (memoizzato) — un'arrow function inline nel JSX
  // sarebbe una nuova identità ad ogni render, vanificando il memo.
  const toggleInventoryPanel = useCallback(() => setShowInventoryPanel(v => {
    AudioEngine.bagToggle(!v);
    return !v;
  }), [setShowInventoryPanel]);

  // ─── HOOK: useShopHandlers ───
  const [purchase,setPurchase]=useState(null);
  useEffect(()=>{
    if(!purchase)return;
    if(screen!=="shop"){setPurchase(null);return;}
    const t=setTimeout(()=>setPurchase(null),2050);
    return ()=>clearTimeout(t);
  },[purchase,screen]);
  const { handleBuyCard, handleBuyItem, handleBuyGrattatore, handleSlotResult, handleShopScratch } = useShopHandlers({
    player, gameStats, updatePlayer, addLog, setGameStats, setCardSelectMode, setScreen, setReturnScreen, effectiveFortune, unlockAchievement,
    setItemFoundModal, onPurchased:setPurchase, currentBiome,
  });

  // ─── GETTONI DEL DESTINO (G-01) ───────────────────────────
  // Tutta la logica sta in utils/tokens.js: qui solo stato, log e modali.
  const [pendingToken, setPendingToken] = useState(null); // { id, biome } a custodia piena
  // Modalità debug dei gettoni (solo sviluppo o ?debug nell'URL): catalogo
  // grafico + prova degli effetti visivi sullo schermo.
  const tokenDebugEnabled = import.meta.env.DEV && new URLSearchParams(window.location.search).has("debug");
  const [tokenDebugOpen, setTokenDebugOpen] = useState(false);
  const [tokenPreview, setTokenPreview] = useState(null);
  const [confettiBurst, setConfettiBurst] = useState(false); // Tappo di Spumante
  const [pedinaroVisit, setPedinaroVisit] = useState(null);   // { sale, barter, gift, first, done }
  const [pedinaroLine, setPedinaroLine] = useState("");
  const [tokenChoice, setTokenChoice] = useState(null);       // scelta tra gettoni: { ids, title, sub, source }
  const [queuedTokenModal, setQueuedTokenModal] = useState(null); // popup del gettone in attesa del turno

  // Dà un gettone al giocatore. `withModal: false` quando il chiamante ha già
  // un popup suo (es. sblocco bioma) e vuole solo la riga da aggiungere.
  // Restituisce una riga di testo che descrive l'esito.
  // pay: { money, tickets } — prezzo del Pedinaro. Si paga solo quando il
  // gettone entra davvero in custodia (con la custodia piena, alla scelta).
  const payFor = (p, pay) => {
    if (!pay) return p;
    let scratchCards = p.scratchCards;
    if (pay.tickets) {
      // i biglietti meno cari: il Pedinaro si accontenta
      const idx = p.scratchCards.map((c, i) => [c.cost || 0, i]).sort((a, b) => a[0] - b[0]).slice(0, pay.tickets).map(x => x[1]);
      scratchCards = p.scratchCards.filter((_, i) => !idx.includes(i));
    }
    return {...p, money: roundMoney(p.money - (pay.money || 0)), scratchCards};
  };
  // defer: il popup del gettone aspetta che si chiuda quello già aperto
  // (regali degli NPC: prima la loro finestra, poi la pedina).
  const grantToken = useCallback((tokenId, { source = "Trovato", withModal = true, pay = null, defer = false, biome = currentBiome } = {}) => {
    const def = TOKENS[tokenId];
    if (!def || !player?.tokens) return null;
    discoverToken(tokenId);
    // Ogni riga dello scontrino dice DA DOVE arriva il gettone
    // (zaino, boss, Pedinaro, regalo di un NPC…): mai un gettone "dal nulla".
    const from = source.toUpperCase();
    const r = acquireToken(player.tokens, tokenId, { biome });
    if (r.outcome === "full") {
      setPendingToken({ id: tokenId, biome, pay });
      addLog(`${from}: ${def.name}. Hai già ${pouchCapacity(player.tokens)} pedine. Scegli cosa tenere.`, C.gold);
      return `🪙 ${from}: ${def.name} — custodia piena, scegli cosa tenere.`;
    }
    updatePlayer(p => {
      const rr = acquireToken(p.tokens, tokenId, { biome });
      if (rr.outcome === "added") return payFor({...p, tokens: rr.state}, pay);
      if (rr.outcome === "duplicate") return {...p, money: p.money + rr.money};
      return p;
    });
    AudioEngine.tokenInsert();
    const line = r.outcome === "duplicate"
      ? `${from}: ${def.name}. Ce l'hai già: vale €${r.money}.`
      : `${from}: ${def.name}. ${def.pro}.`;
    addLog(line, C.gold);
    if (defer && withModal && r.outcome === "duplicate") {
      setQueuedTokenModal({name:def.name, subtitle:source+" · Doppione",
        desc:"Hai già questa pedina. Al suo posto incassi €"+fmtMoney(r.money)+".",
        buttonLabel:"Incassati €"+fmtMoney(r.money)});
    }
    if (withModal && r.outcome === "added") {
      const foundAt = source;
      (defer ? setQueuedTokenModal : setItemFoundModal)({
        emoji: "🪙", tokenId, name: def.name,
        desc: "",
        subtitle: foundAt,
      });
    }
    return line;
  }, [player, currentBiome, updatePlayer, addLog, discoverToken]);

  const resolvePendingToken = (opts) => {
    if (!pendingToken) return;
    const { id, biome, pay } = pendingToken;
    const r = resolveFullPouch(player.tokens, id, { ...opts, biome });
    updatePlayer(p => {
      const next = {...p, tokens: r.state, money: p.money + (r.money || 0)};
      return opts.choice === "refuse" ? next : payFor(next, pay); // rifiutato = non paghi
    });
    setPendingToken(null);
    if (opts.choice === "refuse") {
      if(pay)setPedinaroLine("Ci ripensi? L’offerta resta sul banco.");
      addLog(`Lasci lì ${TOKENS[id].name}.`, C.dim);
      return;
    }
    if (pay) {
      pedinaroDone(id, pay.tickets ? PEDINARO_LINES.barter : PEDINARO_LINES.buy);
      addLog(pay.tickets ? `Dai ${pay.tickets} biglietti e prendi ${TOKENS[id].name}.`
        : `Comprato dal Pedinaro: ${TOKENS[id].name} (€${fmtMoney(pay.money)}).`, C.gold);
    }
    AudioEngine.tokenInsert();
    addLog(`Butti ${TOKENS[opts.discardId].name} e tieni ${TOKENS[id].name}.`, C.gold);
  };

  const handleEquipToken = (tokenId) => {
    if (!player?.tokens || !canSwapToken(player.tokens) || !player.tokens.pouch.includes(tokenId)) { AudioEngine.error(); return; }
    const r = equipToken(player.tokens, tokenId);
    updatePlayer(p => ({...p, tokens: r.state, money: p.money + r.money}));
    AudioEngine.tokenInsert();
    addLog(`Ora usi ${TOKENS[tokenId].name}. ${TOKENS[tokenId].pro}.`, C.gold);
  };

  const handleDiscardToken = (tokenId) => {
    if (!player?.tokens) return;
    try {
      updatePlayer(p => ({...p, tokens: discardToken(p.tokens, tokenId)}));
      addLog(`Butti ${TOKENS[tokenId].name}.`, C.dim);
    } catch { AudioEngine.error(); }
  };

  // Mappa di un nuovo bioma con gli effetti della pedina (Magnetica: più
  // Poliziotti · Nero: élite in più · Madreperla/Spumante: un Ladro in più).
  const makeMap = useCallback((biome) => {
    const ts = player?.tokens;
    return ts ? onMapGenerated(ts, generateMap(biome, mapGenParams(ts))) : generateMap(biome);
  }, [player?.tokens]);

  // Santino Plastificato: prova ad annullare una multa, un furto o una
  // maledizione. true = annullato (il chiamante salta l'effetto negativo).
  const NEGATIVE_LABEL = { multa: "multa annullata", furto: "furto annullato", maledizione: "maledizione annullata" };
  const tokenBlocksNegative = useCallback((kind) => {
    if (!player?.tokens) return false;
    const r = onNegativeEvent(player.tokens, kind, currentBiome);
    if (!r.cancelled) return false;
    updatePlayer(p => ({...p, tokens: onNegativeEvent(p.tokens, kind, currentBiome).state}));
    addLog(`Il Santino ti salva: ${NEGATIVE_LABEL[kind]}. −1 Fortuna per 3 tappe.`, C.gold);
    AudioEngine.tokenInsert();
    return true;
  }, [player?.tokens, currentBiome, updatePlayer, addLog]);
  const tokenTheftMult = player?.tokens ? theftMult(player.tokens) : 1;

  // Gettone VHS: su una sconfitta riavvolge il combattimento (1 per bioma, €10).
  const [combatRunId, setCombatRunId] = useState(0);
  const tryRewindCombat = () => {
    const restored=rewindPlayer(player,currentBiome);
    if(restored===player)return false;
    updatePlayer(p=>rewindPlayer(p,currentBiome));
    setNailDeathFlash(false);
    setItemFoundModal({name:"Riavvolgimento",subtitle:"Gettone VHS · −€10",
      desc:"Hai di nuovo un dito sano. Lo scontro ricomincia. Il nastro è finito per questo quartiere."});
    addLog("Gettone VHS · lo scontro ricomincia (−€10).", C.gold);
    setCombatRunId(n => n + 1);
    return true;
  };

  // Telefono: apre il segreto più vicino. Dado: apre un percorso in più.
  const handleCallTelefono = () => {
    if (!player?.tokens || !map) return;
    const target = telefonoTarget(player.tokens, map, currentRow);
    if (!target) { addLog("Non ci sono tappe segrete da aprire davanti a te.", C.dim); AudioEngine.error(); return; }
    if (player.money < 1) { addLog("Per telefonare serve almeno €1.", C.red); AudioEngine.error(); return; }
    try {
      const r = callTelefono(player.tokens, currentBiome, { targetId: target.id });
      updatePlayer(p => ({...p, tokens: r.state, money: p.money + r.money}));
      addLog(r.revealed ? "Pronto? Ti aprono la tappa segreta più vicina." : "Numero sbagliato: −€1.", r.revealed ? C.gold : C.red);
    } catch { AudioEngine.error(); }
  };
  const dadoFrom = map && currentRow > 0 ? map.rows[currentRow - 1]?.find(n => visitedNodes.includes(n.id)) : null;
  const dadoTargets = player?.tokens && dadoFrom && map ? dadoOptions(player.tokens, map, dadoFrom, currentBiome) : [];
  const handleRollDado = (targetId) => {
    try {
      const r = rollDado(player.tokens, map, dadoFrom, targetId, currentBiome);
      setMap(r.map);
      updatePlayer(p => ({...p, tokens: r.state}));
      addLog("Dado Scheggiato: si apre una strada verso una tappa élite.", C.orange);
    } catch { AudioEngine.error(); }
  };
  const tokenPowers = player?.tokens ? {
    telefono: player.tokens.equipped === "telefono" ? { left: chargesLeft(player.tokens, "telefono", currentBiome), onUse: handleCallTelefono } : null,
    dado: player.tokens.equipped === "dado" ? { left: chargesLeft(player.tokens, "dado", currentBiome), targets: dadoTargets, onPick: handleRollDado } : null,
  } : null;

  // ─── IL PEDINARO (fase 4) ───────────────────────────────
  const PEDINARO_LINES = {
    first: "Una faccia come la tua la vedo solo sulle monete false.",
    gift: " La prima te la regalo. Scegli.",
    back: [
      "Di nuovo tu. Le pedine non si consumano, la fortuna sì.",
      "Oggi ho roba buona. Almeno una delle due.",
      "Guarda pure. Toccare costa niente, girare sulla mappa costa tutto.",
    ],
    buy: "Affare fatto. Se ti porta sfortuna, non sono stato io.",
    barter: "Scambio onesto. Il tuo lo metto in vetrina, qualcuno ci casca.",
    gifted: "Tienilo. Il prossimo lo paghi, eh.",
    empty: "Hai già tutto quello che ho. Complimenti, o condoglianze.",
  };
  const openPedinaroVisit = () => {
    if (!player?.tokens) return;
    const r = openPedinaro(player.tokens, { pool: TOKEN_RELEASE });
    updatePlayer(p => ({...p, tokens: {...p.tokens, counters: {...p.tokens.counters, metPedinaro: true}}}));
    setPedinaroVisit(r.visit);
    [r.visit.sale, r.visit.barter].filter(Boolean).forEach(o => discoverToken(o.id)); // visto = in collezione
    setPedinaroLine(!r.visit.sale && !r.visit.barter ? PEDINARO_LINES.empty
      : r.visit.first ? PEDINARO_LINES.first + (r.visit.gift ? PEDINARO_LINES.gift : "")
      : PEDINARO_LINES.back[Math.floor(Math.random() * PEDINARO_LINES.back.length)]);
    AudioEngine.tokenInsert();
  };
  const pedinaroDone = (id, line) => {
    setPedinaroVisit(v => (v ? {...v, gift: false, done: {...v.done, [id]: true}} : v));
    setPedinaroLine(line);
  };
  const handlePedinaroBuy = (id) => {
    const price = TOKEN_RARITY[TOKENS[id].rarity].price;
    if (player.money < price) { AudioEngine.error(); return; }
    const full = player.tokens.pouch.length >= pouchCapacity(player.tokens);
    grantToken(id, { source: "Comprato dal Pedinaro", withModal: false, pay: { money: price } });
    if(!full) addLog(`Comprato dal Pedinaro: ${TOKENS[id].name} (€${price}).`, C.gold);
    if (!full) pedinaroDone(id, PEDINARO_LINES.buy);
    else setPedinaroLine("Custodia piena? Fai spazio, poi ne parliamo.");
  };
  const handlePedinaroGift = (id) => {
    grantToken(id, { source: "Regalo del Pedinaro", withModal: false });
    pedinaroDone(id, PEDINARO_LINES.gifted);
  };
  const handlePedinaroBarterToken = (giveId, wantId) => {
    try {
      barterToken(player.tokens, giveId, wantId, { biome: currentBiome }); // valida prima: lancia se non si può
      const change=barterChange(giveId);
      if(change) unlockAchievement("change");
      updatePlayer(p => ({...p, money:roundMoney(p.money+change), tokens: barterToken(p.tokens, giveId, wantId, { biome: currentBiome })}));
      discoverToken(wantId);
      AudioEngine.tokenInsert();
      addLog(`Dai ${TOKENS[giveId].name} e prendi ${TOKENS[wantId].name}${change?" + €"+change+" di resto":""}.`, C.gold);
      pedinaroDone(wantId, PEDINARO_LINES.barter);
    } catch { AudioEngine.error(); }
  };
  const handlePedinaroBarterTickets = (wantId) => {
    if (player.scratchCards.length < PEDINARO.barterTickets) { AudioEngine.error(); return; }
    const full = player.tokens.pouch.length >= pouchCapacity(player.tokens);
    grantToken(wantId, { source: "Barattato dal Pedinaro", withModal: false, pay: { tickets: PEDINARO.barterTickets } });
    if(!full) addLog(`Dai ${PEDINARO.barterTickets} biglietti e prendi ${TOKENS[wantId].name}.`, C.gold);
    if (!full) pedinaroDone(wantId, PEDINARO_LINES.barter);
    else setPedinaroLine("Custodia piena? Fai spazio, poi ne parliamo.");
  };

  // Compensazione del boss: nessun gettone preso nel bioma → scegline uno tra due comuni
  const offerCompensation = tokens => {
    const ids = compensationOffer(tokens, { pool: TOKEN_RELEASE });
    if (!ids.length) return false;
    ids.forEach(discoverToken);
    setTokenChoice({ ids, biome:currentBiome, source: "Lasciato dal boss" });
    return true;
  };

  // La valigetta del boss (30%): due gettoni non posseduti, di qualsiasi rarità.
  const offerBossBag = tokens => {
    const pool = TOKEN_RELEASE.filter(id => id !== "ottone" && !tokens.pouch.includes(id));
    const ids = drawDistinct(pool,2);
    if (!ids.length) return false;
    ids.forEach(discoverToken);
    setTokenChoice({ ids, biome:currentBiome, source: "Dalla valigetta del boss", title: "Nella valigetta del boss",
      sub: ids.length===1 ? "È l’ultima che ti manca." : "Tra le sue carte c'erano due pedine. Una è tua." });
    return true;
  };

  // Regali degli NPC (fase 5): una volta per personaggio e per quartiere.
  const NPC_GIFT_SOURCE = {
    sacerdote: "Regalo del Sacerdote", bambino: "Regalo del Bambino", spacciatore: "Dallo Spacciatore",
    poliziotto: "Prova sequestrata", vecchio: "Dalla busta rossa", streamer: "Regalo della chat",
    anziana: "Regalo dell'Anziana",
  };
  const giftFromNpc = useCallback((npc, { always = false } = {}) => {
    // Solo una diretta vinta, compresi i tavoli speciali, arriva qui.
    // La Fascia è garantita una volta per partita, il gettone resta casuale.
    if (npc === "streamer" && !player?.liveBandWon) {
      updatePlayer(winLiveBand);
      addLog("La chat ti regala la Fascia da Polso. Zona blu doppia per un duello.", C.cyan);
    }
    if (!player?.tokens) return null;
    if (!always && Math.random() >= NPC_GIFT_CHANCE) return null; // "non sempre"
    const r = claimNpcGift(player.tokens, npc, currentBiome);
    if (!r.tokenId) return null;
    updatePlayer(p => ({...p, tokens: claimNpcGift(p.tokens, npc, currentBiome).state}));
    return grantToken(r.tokenId, { source: NPC_GIFT_SOURCE[npc] || "Regalo", defer: true });
  }, [player?.tokens, player?.liveBandWon, currentBiome, updatePlayer, grantToken, addLog]); // eslint-disable-line react-hooks/exhaustive-deps

  // Il popup del gettone in coda parte appena si chiude quello aperto.
  useEffect(() => {
    if (!itemFoundModal && queuedTokenModal) { setItemFoundModal(queuedTokenModal); setQueuedTokenModal(null); }
  }, [itemFoundModal, queuedTokenModal]); // eslint-disable-line react-hooks/exhaustive-deps

  // Solo in sviluppo, per il playtest: window.__gettoni.grant("ficheBlu")
  useEffect(() => {
    if (!import.meta.env.DEV) return;
    window.__gettoni = {
      grant: (id) => grantToken(id, { source: "Prova sviluppatore" }), ids: Object.keys(TOKENS), catalog: () => setTokenDebugOpen(true),
      pedinaro: () => { openPedinaroVisit(); setScreen("pedinaro"); },
      gift: (npc) => giftFromNpc(npc, { always: true }),
      vip: () => updatePlayer(p => ({...p, hasVIP: !p.hasVIP})), // tessera VIP sì/no
      toast: (text = "La Fascia da Polso si è consumata.") => showToast({ assetId:"item-fasciaPolso", title: "Grattatore finito", text }),
    };
  }, [grantToken, giftFromNpc]); // eslint-disable-line react-hooks/exhaustive-deps

  // Ritorno sulla mappa: chiude il nodo (effetti di fine nodo) e scongela la pedina.
  useEffect(() => {
    if (screen !== "map" || !player?.tokens?.snapshot) return;
    const r = onNodeResolved(player.tokens, currentNode || { type: "start", row: 0 }, { biome: currentBiome, watch:hasRelic(player,"quietHours") });
    updatePlayer(p => {
      if (!p.tokens?.snapshot) return p;
      let nails = r.resetWear ? p.nails.map(n=>n.state!=="morta"?{...n,scratchCount:0}:n) : p.nails;
      // Goccia di Mercurio: un'unghia viva peggiora di uno stato
      if (r.nailDamage) {
        nails = [...nails];
        const i = nails.findIndex(n => n.state !== "morta");
        if (i >= 0) nails[i] = degradeNailObj(nails[i], 1);
      }
      const next={...p, nails, money: Math.max(0, p.money + r.money), tokens: returnToMap(r.state)};
      return currentNode?.type==="start" ? next : finishFortuneNode(next);
    });
    r.log.forEach(line => addLog(`🪙 ${line}`, C.gold));
    if (r.confetti) { setConfettiBurst(true); setTimeout(() => setConfettiBurst(false), 3500); }
  }, [screen, player?.tokens?.snapshot]); // eslint-disable-line react-hooks/exhaustive-deps

  // ─── HOOK: useScratchHandlers ─── (dopo i gettoni: riceve makeMap)
  const { doppioONulla, setDoppioONulla, recordScratch, handleScratchDone, handleDoppioDecline, handleDoppioResult } = useScratchHandlers({
    player, scratchingCard, returnScreen, currentNode, currentRow, currentBiome, markHit,
    updatePlayer, addLog, triggerNpcComment, consumeGrattatore, unlockAchievement,
    setGameStats, setScratchingCard, setReturnScreen, setCardSelectMode, setSelectedCardIdx,
    setScreen, setIntroCardsLeft, setIntroPrizes, setItemFoundModal,
    setMap, setCurrentRow, setVisitedNodes, setCurrentNode, setCurrentBiome,
    setPlayer, isAlive, makeMap, giftFromNpc,
  });

  const [minigameResult, setMinigameResult] = useState(null);

  const toolLocked = (screen==="combat" && duelLocked) || inMini || !canChangeScratchTool(toolChoice,scratchingCard,player);
  const toolAllowed = g=>screen!=="combat" || combatToolAllowed(g,combatEnemy?.isBoss);
  const visibleTool=screen==="cella" || !toolAllowed(player?.equippedGrattatore) ? null : player?.equippedGrattatore;
  const beginMinigame = card => {
    const tool=player.equippedGrattatore;
    minigame.current = {card, settled:false, tool:["bonusChance","healAll","doublePrize","quadPrize"].includes(tool?.effect)?tool:null};
    setMinigameResult(null);
  };

  // ─── HOOK: useNodeHandlers ───
  const { dreamModal, setDreamModal, selectNode, enterNode, handlePreScratch, handleSelectCard, handleRest, handleCombatEnd } = useNodeHandlers({
    player, currentNode, currentBiome,
    updatePlayer, addLog, unlockAchievement,
    consumeGrattatore,
    setScreen, setCurrentNode, setVisitedNodes, setCurrentRow, setPreScratchCount,
    setGameStats, setCardSelectMode, setReturnScreen, setScratchingCard, setSelectedCardIdx,
    setCombatEnemy, setCurrentBiome, setMap, setPlayer,
    setItemFoundModal, discoverRelic, activeCedola, setPendingCedoleOffer,
    beginMinigame, setLabirintoState, setCombinaState, setTesoroState,
    effectiveFortune, isAlive, grantToken,
    map, makeMap, tokenBlocksNegative, tokenTheftMult, tryRewindCombat,
    openPedinaroVisit, offerCompensation, offerBossBag,
  });

  // ─── HOOK: useEventHandlers ───
  const { handleEventChoice } = useEventHandlers({
    player, currentNode, currentBiome, effectiveFortune,
    updatePlayer, addLog, unlockAchievement, showItemFound, discoverRelic,
    setScreen, setCombatEnemy, setGameStats, setCellaProgress,
    setItemFoundModal, sacrifice, showToast,
    handleSelectCard, grantToken,
    tokenBlocksNegative, tokenTheftMult, giftFromNpc,
  });

  // ─── HOOK: useSpacebarShortcut ───
  const labStarted = useRef(false);
  useEffect(() => {
    if (!labTicket) return;
    if (!labStarted.current) {
      labStarted.current = true;
      startGame();
    } else if (screen === "ticketLab" && player) {
      setReturnScreen("shop");
      handleSelectCard(0);
    } else if (["shop","map","gameOver","doppioONulla"].includes(screen)) backToLab();
  }, [screen, labTicket]);

  useSpacebarShortcut({ screen, victoryRevealed, revealVictory, startGame, handlePreScratch, enterNode, preScratchCount, player, setScreen });

  // ─── GRATTATORE EQUIP/UNEQUIP ─────────────────────────────
  // useCallback: riferimento stabile finché `player` non cambia davvero, altrimenti
  // il memo su NailSidebar (che riceve questa funzione come prop) non serve a nulla.
  const equipGrattatore = useCallback((idx) => {
    updatePlayer(p => {
      const g = p.grattatori[idx];
      return {...p, equippedGrattatore: {...g, inventoryIdx: idx}};
    });
    addLog(`In mano: ${player.grattatori[idx]?.name}.`, C.cyan);
  }, [player, updatePlayer, addLog]);

  const unequipGrattatore = () => {
    updatePlayer(p => ({...p, equippedGrattatore: null}));
  };

  // Toggle equip/unequip per la fiancata del banco (RunStatsRail): un click
  // sul grattatore già attivo lo toglie, altrimenti lo equipaggia — stesso
  // comportamento dello zaino a schermo intero, in versione compatta.
  const handleRailEquipGrattatore = (idx) => {
    if (toolLocked) return;
    if (player.equippedGrattatore?.inventoryIdx === idx) unequipGrattatore();
    else if(!toolAllowed(player.grattatori[idx])) addLog("Questo attrezzo non si usa in questo duello.",C.orange);
    else equipGrattatore(idx);
  };

  // ─── NAIL SELECT ──────────────────────────────────────────
  const handleSelectNail = useCallback((i) => {
    if (scratchingCard) return; // locked during scratch
    updatePlayer(p => ({...p, activeNail: i}));
    addLog(`Ora gratti con l'unghia ${i+1}.`, C.cyan);
  }, [scratchingCard, updatePlayer, addLog]);

  // ─── MINIGIOCHI (labirinto / combina / tesoro): chiusura ────
  // Si torna da dove si era partiti: prima una carta comprata e giocata nel
  // Tabaccaio rimandava all'anteprima del nodo invece che al negozio.
  // Esito dei minigiochi su desktop: invece di chiudere subito (si tornava al
  // tabaccaio senza capire cosa fosse successo) il biglietto resta aperto,
  // tutto scoperto, con il cartello dell'esito e CONTINUA.
  // Incasso, storico e statistiche passano tutti dallo stesso punto.
  // La guardia copre anche due pressioni prima del render del cartello.
  const settleMinigame = (amount,abandoned=false) => {
    const active = minigame.current;
    if (!active || active.settled) return false;
    active.settled = true;
    const local=miniPrize(amount,active.tool,playerRelicEffects.includes("globalWinBoost"));
    const boosted=local.prize;
    const {total, steps, nextWins} = ticketSettlement(boosted, active.card.id, {player, currentBiome, returnScreen, paid:active.card.paid});
    const live = returnScreen === "streamerMap";
    const extra=ticketExtras(player,active.card,total,{abandoned});

    active.beats=winSequence(local,{steps});
    active.extra=extra;
    active.prize = total;
    active.adjustments = active.beats.map(({label,from,to})=>label+" "+(to>from?"+":"−")+"€"+fmtMoney(Math.abs(to-from)));
    active.adjustments.push(...extra.lines);
    if(smokeNote(player))active.adjustments.push(smokeNote(player));
    if(active.tool?.effect==="healAll")active.adjustments.push("Autolavaggio · unghie vive curate");
    if (live) {
      const outcome=liveOutcome(player,amount);
      active.adjustments.push(outcome.text+" · +"+outcome.followers+" follower");
      if (total && !player.liveBandWon) active.adjustments.push("Fascia da Polso tra i grattatori");
    }
    updatePlayer(p => {
      const paid = creditMinigame({...p,consecutiveWins:nextWins}, active.card, total);
      const next = total && p.clipViraleActive ? {...paid,clipViraleActive:false} : paid;
      const credited=tickSmoke(live ? creditLiveMinigame(next, amount) : next);
      const wash=active.tool?.effect==="healAll";
      const settled=finishMania(credited,{profit:total>(active.card.paid||0),abandoned,wash,target:player.activeNail,receipt:{name:active.card.name,prize:total}},degradeNailObj);
      return wash?washAfterTicket(settled):settled;
    });
    if(extra.lines.length) updatePlayer(p=>creditExtras(p,extra));
    if(active.tool)consumeGrattatore();
    if (active.adjustments.length) addLog(active.adjustments.join(" · ") + (total?". Incasso €"+total+".":"."), total||extra.refund ? C.gold : C.red);
    if (live && total) {
      giftFromNpc?.("streamer");
    }
    recordScratch(total > 0, total);
    return true;
  };
  const endMinigame = (result, revealAll) => {
    if (!settleMinigame(result.amount || 0)) return;
    revealAll?.();
    const {prize,adjustments,extra,beats} = minigame.current;
    setMinigameResult({...result,extra,amount:prize,beats:[...(result.beats||[]),...beats],
      detail:[result.detail,...(prize?adjustments.slice(beats.length):adjustments.filter(a=>!extra.lines.includes(a)))].filter(Boolean).join(" · ")});
  };
  const closeMinigame = () => {
    if (!minigame.current) return;
    // Anche lasciare un biglietto da €0 consuma la carta già tolta dalla mano.
    if (!minigame.current.settled) settleMinigame(0,true);
    const prize = minigame.current.prize;
    minigame.current = null;
    setMinigameResult(null);
    setLabirintoState(null); setCombinaState(null); setTesoroState(null);
    setCardSelectMode(false); setSelectedCardIdx(null);
    if (!isAlive(player.nails)) setScreen("gameOver");
    else if (returnScreen === "streamerMap") setScreen("map");
    else if (prize >= 2 && Math.random() < 0.3) {
      setDoppioONulla({prize, returnTo:returnScreen});
      setScreen("doppioONulla");
    } else setScreen(returnScreen === "shop" ? "shop" : currentNode ? "preScratch" : "map");
    setReturnScreen(null);
  };

  // ─── GET REACHABLE NODES ───────────────────────────────────
  const getReachableNodes = () => {
    if (!map) return [];
    if (currentRow === 0) return map.rows[0].map(n => n.id);
    const reachable = new Set();
    map.rows[currentRow - 1]?.forEach(node => {
      if (node && visitedNodes.includes(node.id)) {
        (map.connections[node.id] || []).forEach(id => reachable.add(id));
      }
    });
    if (reachable.size === 0 && currentRow <= 1) {
      map.rows[currentRow]?.forEach(n => n && reachable.add(n.id));
    }
    return [...reachable];
  };

  // ─── RENDER ─────────────────────────────────────────────────
  // Un unico puntatore per tutte le scene, compresi menu e inventario.
  const cursorTool = ["title","gameOver","victory","cedole"].includes(screen) ? null : visibleTool;
  const cursorNail = screen==="gameOver" ? {state:"morta"} : player?.nails?.[player?.activeNail];

  // Neon dimming: glow effects fade when few nails alive
  const aliveCount = player?.nails?.filter(n => n.state !== "morta").length ?? 5;
  const neonDim = !player || ["title","gameOver","victory","cedole"].includes(screen) ? 1 : aliveCount <= 1 ? 0.3 : aliveCount <= 2 ? 0.5 : aliveCount <= 3 ? 0.7 : 1.0;

  const bioPal = BIOME_PALETTE[currentBiome] || BIOME_PALETTE[0];

  // ─── SFONDO DELLO STAGE 16:9 — scena per schermata ───────────
  // Un unico background sullo stage (CSS multi-layer: gradiente scuro + immagine,
  // entrambi dietro al contenuto → nessun problema di z-index).
  const stageScene =
      screen === "title"   ? assetUrl("scene-title")
    : screen === "shop"    ? assetUrl("scene-shop")
    : screen === "locanda" ? assetUrl("inn-0")
    : screen === "combat"  ? assetUrl("scene-combat")
    : screen === "cella"   ? assetUrl("scene-cella")
    : screen === "gameOver"? assetUrl("scene-gameover")
    : screen === "victory" ? assetUrl("scene-victory")
    : (screen === "map" || screen === "event" || screen === "node")
                           ? assetUrl(`scene-biome-${currentBiome}`)
    : null;
  const stageBg = stageScene
    ? `linear-gradient(rgba(4,4,12,0.72), rgba(3,3,10,0.82)), url(${stageScene}) center / cover no-repeat`
    : bioPal.bg;

  const { vw, vh: stageH, scale: stageScale } = useIsMobile();
  const reducedMotion = useReducedMotion();
  // Effetto visivo attivo: quello in prova nella modalità debug, altrimenti
  // quello della pedina equipaggiata (solo durante la run).
  const activeTokenVisual = visualOf(tokenPreview || (screen !== "title" ? playingToken : null));

  // Lente liquida (per tutto il gioco): onda breve su impatti e power-up,
  // che arrivano dai suoni semantici via utils/fx.js. La Goccia di Mercurio
  // la fa partire anche a ogni cambio di schermata. Il filtro resta attivo
  // solo mentre l'onda corre, per non pesare quando è ferma.
  const [liquidOn, setLiquidOn] = useState(false);
  const liquidTimer = useRef(0);
  const pulseLiquid = useCallback((strength) => {
    if (reducedMotion) return;
    setLiquidOn(true);
    requestAnimationFrame(() => playLiquidPulse(strength));
    clearTimeout(liquidTimer.current);
    liquidTimer.current = setTimeout(() => setLiquidOn(false), 650);
  }, [reducedMotion]);
  useEffect(() => onFx(({ strength }) => pulseLiquid(strength)), [pulseLiquid]);
  useEffect(() => { if (activeTokenVisual?.liquid) pulseLiquid(0.9); }, [screen]); // eslint-disable-line react-hooks/exhaustive-deps

  // Stato per la palette dell'Umore: soldi e quota di unghie sofferenti.
  const tokenVisualCtx = {
    money: player?.money || 0,
    pain: player?.nails ? player.nails.filter(n => !["sana", "kawaii"].includes(n.state)).length / player.nails.length : 0,
    liquid: liquidOn,
  };
  const inRun = !!player && !["title","tutorialNails","gameOver","cedole","victory"].includes(screen);
  // Scontrino a fianco anche sulla soglia del nodo (preScratch): si legge
  // cosa è appena successo mentre si decide se entrare. Nei dialoghi (event)
  // no: la scena del personaggio prende tutto lo spazio (proprietario, 2026-09-19).
  const shellLog = inRun && ["map","node","preScratch"].includes(screen);

  // DEV: comandi per aprire una schermata precisa dai test visivi (scripts/shots.mjs).
  if (import.meta.env.DEV) {
    window.__grattini = {
      screen, player, gameStats, map, startGame, updatePlayer, setScreen, setCurrentNode, setCurrentBiome, setMap, setCombatEnemy,
      setLabirintoState, setCombinaState, setTesoroState, setScratchingCard, setReturnScreen, setPendingCedoleOffer,
      setDoppioONulla, setTutorialPage, setItemFoundModal, setShowInventoryPanel, setShowTrophies, setShowReliquie,
      setShowPedine, setShowAllTimeStats, setShowResetProgress, selectNode, enterNode, handleSelectCard, openPedinaroVisit,
      setNailEquipModal, setSmokeChoiceModal, setTokenChoice, setDreamModal, setCurrentRow, setVisitedNodes,
      generateCard, generateMap, CEDOLE,
    };
  }

  // DEV: galleria biglietti — dopo tutti gli hook, così l'ordine resta stabile.
  if (devTicket) {
    return (
      <Suspense fallback={<LazyFallback />}>
        <TicketGallery initialId={devTicket} />
      </Suspense>
    );
  }

  return (
    /* position:fixed inset:0 — l'unico modo 100% affidabile su iOS Safari:
       non usa vh (sballato con URL bar), non usa height:100% in un flex-row
       (non risolve il % quando alignItems≠stretch), non usa absolute (può
       avere il containing block sbagliato se un ancestor ha transform).
       Il wrapper è un semplice blocco: niente flex, niente centering — così
       S.container con height:100% risolve senza ambiguità. */
    <div
      // overflow:hidden NON impedisce lo scroll programmatico: quando un
      // pulsante prende il focus (OK di un popup) il browser faceva scorrere
      // questo contenitore per mostrarlo, e lo stage restava spostato a
      // sinistra con una fascia nera a destra. "clip" lo vieta; il reset
      // sull'evento copre i browser che non lo supportano.
      onScroll={e => { e.currentTarget.scrollLeft = 0; e.currentTarget.scrollTop = 0; }}
      style={{
      position:"fixed", inset:0,
      background: "#000",
      overflow:"clip",
      display:"flex", alignItems:"center", justifyContent:"center",
      // Effetto visivo della pedina (G-01): qui e non sullo stage, che usa già
      // filter/animation per neon e scossa.
      ...visualWrapperStyle(activeTokenVisual, reducedMotion, tokenVisualCtx),
    }}>
    {/* I coriandoli dello Spumante sono una raffica al primo nodo del bioma, non uno sfondo fisso */}
    <FingerCursor tool={cursorTool} nail={cursorNail} side={handSide(cursorNail,player?.activeNail??0)} calm={reducedMotion}/>
    <TokenVisualLayer reducedMotion={reducedMotion} money={player?.money || 0}
      overlay={activeTokenVisual?.overlay === "confetti" && !tokenPreview && !confettiBurst ? null : activeTokenVisual?.overlay} />
    {/* ── STAGE — sempre grafica desktop: almeno 1280×720 virtuali, scalati
         per stare nella finestra (hooks/useIsMobile.js). A scala 1 riempie
         esattamente il viewport come prima. ── */}
    <div className={screen==="map"?"stage-map":undefined} style={{...S.container,
      width: `${vw}px`,
      height: `${stageH}px`,
      flexShrink: 0,
      // `scale` (non transform): la scossa dello schermo usa transform e
      // non deve azzerare la scala.
      scale: stageScale !== 1 ? String(stageScale) : undefined,
      transformOrigin: "center center",
      position:"relative", overflow:"hidden",
      background: stageBg,
      boxShadow:"0 0 0 1px #000, 0 0 40px rgba(0,0,0,0.8)",
      paddingTop: "env(safe-area-inset-top, 0px)",
      /* paddingBottom rimosso: gestito dal DESK così il background riempie
         fino al bordo fisico dello schermo (PWA standalone mode). */
      animation: screenShake ? "screenShake 0.3s ease-in-out" : "none",
      filter: neonDim < 1 ? `saturate(${neonDim}) brightness(${0.6 + neonDim * 0.4})` : "none",
      transition: "filter 1.5s ease, background 0.8s ease",
      display:"flex", flexDirection:"column",
    }}>
      <style>{`
        ${KEYFRAMES}
        ${EFFECTS_CSS}
        ${TOKEN_VISUAL_CSS}
        html, body { margin: 0; padding: 0; overflow: hidden; background: #000; }
        * { box-sizing: border-box; }
        ::-webkit-scrollbar { width: 4px; height: 0px; }
        ::-webkit-scrollbar-track { background: #000; }
        ::-webkit-scrollbar-thumb { background: ${C.dim}88; border-radius: ${R.sm}; }
        ::-webkit-scrollbar-thumb:hover { background: ${C.dim}; }
        /* ── MOBILE / iPhone: tap target Apple HIG (min 44px) ── */
        @media (max-width: 768px) {
          button { min-height: 44px; }
          /* slider volume: pollice più grande */
          input[type="range"] { height: 28px; }
          input[type="range"]::-webkit-slider-thumb { width: 22px; height: 22px; }
          /* niente hover-stick su touch: i :hover restano attaccati dopo il tap */
          * { -webkit-touch-callout: none; }
        }
      `}</style>

      {/* Grana pellicola e vignettatura rimosse: effetti morbidi vietati dal
          redesign (docs/redesign/00-MASTER-PLAN.md, regola 5). */}

      {/* ═══ FLASH ROSSO — UNGHIA SANGUINANTE (estetico, sparisce da solo) ═══ */}
      {globalPainFlash > 0 && (
        <div style={{
          position:"fixed", inset:0,
          background:`rgba(220,0,0,${globalPainFlash})`,
          boxShadow:"none",
          zIndex:99998, pointerEvents:"none",
        }} />
      )}

      {nailDeathFlash && aliveCount > 0 && screen !== "gameOver" && <NailLostModal onClose={() => setNailDeathFlash(false)} />}

      {/* ═══ FULL-SCREEN SCRATCH OVERLAY ═══
           Appare ogni volta che l'utente apre un grattino — copre tutta la schermata
           con z-index:500 così sia il DESK che l'intro risultano invisibili sotto. */}
      {scratchingCard && player && (
        <div style={{ position:"fixed", inset:0, zIndex:9000, background:C.bg, display:"flex", flexDirection:"column", overflow:"hidden" }}>
          <TableTopBar goldPlayer={returnScreen==="introScratch"?null:player} onPurse={()=>openPurse(true)} title={scratchingCard.name} nails={player.nails} activeNail={player.activeNail} money={player.money} />
          <div className="st-table">
            <RuleRail intro={returnScreen==="introScratch"} setHuntHost={setHuntHost} card={scratchingCard} player={player} />
            <div className="st-center">
              <Suspense fallback={<LazyFallback />}>
              <ScratchCardView
                card={scratchingCard}
                lanePaused={purseOpen || nailDeathFlash || !!itemFoundModal}
                settlement={{player,currentBiome,returnScreen,paid:scratchingCard.paid}}
                finalIntroTicket={returnScreen === "introScratch" && player.scratchCards.length === 1}
                gameHost={scratchGameHost} huntHost={huntHost}
                nailState={getActiveNailState()}
                nailImplant={player.nails[player.activeNail]?.implant || null}
                grattaMania={player.grattaMania}
                equippedGrattatore={player.equippedGrattatore}
                relicEffects={playerRelicEffects}
                ambidestri={player.skills?.includes("ambidestri")}
                onCellScratch={handleCellScratch}
                onNailDamage={handleNailDamage}
                onItemFound={handleCardItemFound}
                onDone={(r) => { setFirstScratchShown(true); handleScratchDone(r); }}
                showFirstWarning={!firstScratchShown}
                lastWonPrize={player.lastWonPrize || 0}
                extraTiles={player.extraTiles || []}
                onExtraTileUsed={(tileId, tileIdx) => {
                  if (tileId === "monetaCinese") {
                    updatePlayer(p => {
                      const tiles = [...(p.extraTiles||[])];
                      tiles.splice(tileIdx, 1);
                      return {...p, extraTiles: tiles, monetaCineseActive: true};
                    });
                    addLog("Moneta Cinese: se il prossimo biglietto vince, paga ×5.", C.gold);
                  }
                }}
                onCardActivate={(event, value) => {
                  if(event==="started" || event==="settled" || event==="banked") {
                    setToolChoice({ card:scratchingCard, nail:player.activeNail, usedTool:!!player.equippedGrattatore, settled:event!=="started", banked:event==="banked", prize:event==="settled"?value:null });
                  }
                  if(event==="goldTooth") {
                    updatePlayer(p=>p.relics.some(r=>r.effect==="goldTooth")?p:{...p,relics:[...p.relics,toothRelic]});
                    addLog("Dente d’oro! "+toothRelic.desc,C.gold);
                  }
                  if(event==="pact" && value.length) {
                    const cost=value;
                    sacrifice.current=true;
                    updatePlayer(p=>({...p,nails:p.nails.map((n,i)=>cost.includes(i)&&i!==p.activeNail?{...n,state:"morta",scratchCount:0}:n)}));
                    addLog("Patto firmato. Moltiplicatore ×"+(cost.length+1),C.red);
                  }
                }}
              />
              </Suspense>
            </div>
            <RightRail locked={toolLocked} player={player} onEquipGrattatore={handleRailEquipGrattatore} setGameHost={setScratchGameHost} />
          </div>
        </div>
      )}

      {/* ── HUD PERSISTENTE (tutte le screen tranne title e tutorial) ── */}
      {inRun && (
        <RunBar biome={currentBiome} onCast={()=>openCast(true)} onDemoCell={()=>{setCellaProgress(0);setScreen("cella")}}
          onDemoLetter={import.meta.env.VITE_SHOWCASE?()=>{
            updatePlayer(p=>({...p,vecchioVisits:0}));
            setCurrentNode({type:"evento",_sealedLetter:true,id:"prova-lettera",row:0});
            setScreen("event");
          }:null}
          onDemoEvent={import.meta.env.VITE_GOD?type=>{
            if(type==="vizi"){
              const offers=drawVices(player);
              if(!offers.length){addLog("Hai già tutti i Vizi.",C.cyan);return;}
              updatePlayer(p=>({...p,viceOffers:offers}));
              setScreen("map");
              return;
            }
            if(type==="locanda"){setScreen("locanda");return;}
            if(type==="pedinaro"){openPedinaroVisit();setScreen("pedinaro");return;}
            const node={type,id:"god-"+type,row:currentRow};
            setCurrentNode(node);
            updatePlayer(p=>({...p,npcVisits:{...p.npcVisits,[type]:(p.npcVisits?.[type]||0)+1}}));
            setScreen("event");
          }:null}
          onRefill={import.meta.env.VITE_GOD?()=>{updatePlayer(refillGod);addLog("God Mode · Scorte ripristinate.",C.cyan)}:null}
          onDemoLast={import.meta.env.VITE_SHOWCASE&&!import.meta.env.VITE_GOD?win=>{
            updatePlayer(readyTill);
            setReturnScreen("map");
            setScratchingCard(lastTicket(win));
          }:null}
          onDemoNails={import.meta.env.VITE_SHOWCASE?()=>updatePlayer(showManicure):null}
          onDemoPact={import.meta.env.VITE_SHOWCASE ? ()=>{
            updatePlayer(p=>p.prizeSeal?p:{...p,maniaOffer:0,fever:6,feverProfit:true});
          }:null}
          onDemoBoss={import.meta.env.VITE_SHOWCASE ? zone=>{
            const name=BIOMES[zone].boss;
            setCurrentBiome(zone);
            setMap(makeMap(zone));
            setCurrentRow(0);
            setVisitedNodes([]);
            setCurrentNode({type:"boss",bossName:name,id:"prova-boss",row:0});
            updatePlayer(p=>enterBoss({...p,money:Math.max(p.money,BOSS_MIN_MONEY[name])}));
            setCombatEnemy({name,isBoss:true});
            setScreen("combat");
          }:null}
          onDemoFight={()=>{setCurrentNode({type:"ladro",id:"demo",row:0});setCombatEnemy({name:"Ladro"});setScreen("combat")}}
          onDemoShop={import.meta.env.VITE_SHOWCASE && screen==="map"?()=>setScreen("shop"):null} onTickets={()=>setTicketPocket(true)} onSlip={screen==="map"?()=>openSlip(true):null} onPurse={()=>openPurse(true)} player={player} onOpenInventory={toggleInventoryPanel} inventoryOpen={showInventoryPanel} moneyBling={moneyBling} />
      )}
      {inRun && screen === "map" && <TickerRow currentBiome={currentBiome} />}

      <div style={{flex:1, width:"100%", display:"flex", overflow:"hidden", minHeight:0}}>

      {inRun && (
        <NailRail tools={player.grattatori} onEquip={screen==="preScratch" ? undefined : handleRailEquipGrattatore} toolLocked={toolLocked} mania={player.grattaMania} fast={player.fastNailDegradeMeta} wearMode={screen === "combat" || screen === "cella" ? screen : null} nails={player.nails} activeNail={player.activeNail} onSelectNail={handleSelectNail} locked={!!scratchingCard} equippedGrattatore={visibleTool} />
      )}

      {/* ── DESK — area di gioco centrale, scrollabile ── */}
      {/* paddingBottom: safe-area bottom qui (non su S.container) così il background
          del DESK riempie fino al bordo fisico, evitando il buco nero in PWA mode. */}
      <div style={{flex:1, minHeight:0,
        overflowY:"auto",
        overflowX:"hidden",
        WebkitOverflowScrolling:"touch", /* momentum scroll iOS */
        display:"flex", flexDirection:"column", alignItems:"center",
        paddingBottom: "env(safe-area-inset-bottom, 0px)",
        position: "relative",
      }}>

      {screen === "title" && (
        <TitleScreen onPractice={onPractice} ticketCount={readTicketCollection().length}
          onStart={startGame}
          activeCedola={activeCedola}
          onRemoveCedola={() => {
            removeStored(STORAGE_KEYS.cedola);
            setActiveCedola(null);
          }}
          achievements={achievements}
          discoveredRelics={discoveredRelics}
          discoveredTokens={discoveredTokens}
          allTimeStats={getStored(STORAGE_KEYS.alltime, {})}
          onOpenTrophies={() => setShowTrophies(true)}
          onOpenReliquie={() => setShowReliquie(true)}
          onOpenStats={() => setShowAllTimeStats(true)}
          onOpenPedine={() => setShowPedine(true)}
          onOpenSettings={() => setShowResetProgress(true)}
        />
      )}

      {/* ═══ TUTORIAL — Il quaderno di Nonno Carmelo, 5 capitoli (components/intro/TutorialDesk.jsx) ═══ */}
      {screen === "tutorialNails" && (
        <div style={{ flex:1, minHeight:0, width:"100%", display:"flex" }}>
          <TutorialDesk page={tutorialPage}
            onPage={setTutorialPage}
            onDone={() => setScreen("introScratch")} />
        </div>
      )}

      {/* ═══ IL PEDINARO — bottega dei gettoni (G-01 fase 4) ═══ */}
      {screen === "pedinaro" && player?.tokens && pedinaroVisit && (
        <div style={{ flex:1, minHeight:0, width:"100%", display:"flex" }}>
          <PedinaroDesk onEquip={handleEquipToken} visit={pedinaroVisit} line={pedinaroLine} tokens={player.tokens}
            money={player.money} tickets={player.scratchCards.length}
            onBuy={handlePedinaroBuy} onGift={handlePedinaroGift}
            onBarterToken={handlePedinaroBarterToken} onBarterTickets={handlePedinaroBarterTickets}
            onLeave={() => { setPedinaroVisit(null); setScreen("map"); }} />
        </div>
      )}

      {/* ═══ INTRO SCRATCH (3 biglietti, 1 premio) ═══ */}
      {screen === "introScratch" && player && !scratchingCard && (
        // Desktop: Nonno Carmelo al bancone, chiaro (components/intro/IntroDesk.jsx)
        <div style={{ flex:1, minHeight:0, width:"100%", display:"flex" }}>
          <IntroDesk
            messages={carmeloLog}
            onGuide={()=>{setTutorialPage(0);setScreen("tutorialNails")}}
            buttonIndex={player.grattatori.findIndex(t=>t.id==="bottone")}
            equipped={visibleTool?.id==="bottone"} onEquip={handleRailEquipGrattatore}
            calm={reducedMotion}
            cards={scratchingCard ? [] : player.scratchCards}
            prizes={introPrizes}
            onScratch={(card) => {
              // Desktop: l'avvertimento sulle unghie è già nell'intro (IntroDesk)
              setScratchingCard(card);
              setReturnScreen("introScratch");
            }}
            onEmpty={(voucher) => {
              updatePlayer(p=>leaveCounter(p,0,voucher));
              addLog(voucher ? "Carmelo · €5 di buono per i grattini del Nord." : "Da Carmelo senza premio.", C.dim);
              if(voucher) addLog("Cinquino · prima vincita sui tre grattini economici del Nord +€5, fino a +€8.", C.gold);
              leaveIntro();
            }}
            onRefuse={() => {
              addLog("Dici di no a Nonno Carmelo e te ne vai.", C.dim);
              updatePlayer(p => ({...p, scratchCards: []}));
              setIntroPrizes([{prize:0, cardName:"(rifiutato)"}]);
              leaveIntro();
            }}
            onPocket={(ip) => {
              updatePlayer(p => leaveCounter(p,ip.prize));
              if(leaveCounter(player,ip.prize).cinquino) addLog("Cinquino · prima vincita sui tre grattini economici del Nord +€5, fino a +€8.", C.gold);
              setGameStats(s => ({...s, bestPrize: Math.max(s.bestPrize || 0, ip.prize)}));
              addLog(`Tieni €${fmtMoney(ip.prize)} da "${ip.cardName}".`, C.green, "win");
              leaveIntro();
            }}
          />
        </div>
      )}
      {/* ═══ SCRATCH CARD — ora gestita dal full-screen overlay in cima (zIndex:500) ═══ */}

      {/* ═══ DOPPIO O NULLA ═══ */}
      {screen === "doppioONulla" && player && doppioONulla && (
        <div style={{ flex:1, minHeight:0, width:"100%", display:"flex" }}>
          <Suspense fallback={<LazyFallback />}>
          <DoppioONullaView
            prize={doppioONulla.prize}
            onHit={handleNailDamage} paused={nailDeathFlash || !!itemFoundModal}
            winChance={playerRelicEffects.includes("riggedDice") ? 0.65 : 0.5}
            onDecline={handleDoppioDecline}
            onResult={handleDoppioResult}
          />
          </Suspense>
        </div>
      )}

      {/* ═══ SELECT CARD TO SCRATCH ═══ */}
      {screen === "selectCard" && player && (() => {
        const backFromSelect = () => {
          setCardSelectMode(false);
          setReturnScreen(null);
          if (returnScreen === "shop") setScreen("shop");
          else if (currentNode) setScreen("preScratch");
          else setScreen("map");
        };
        return (
          <div style={{ flex:1, minHeight:0, width:"100%", display:"flex" }}>
            <SelectCardDesk cards={player.scratchCards} onSelect={handleSelectCard} onBack={backFromSelect}
              hasGrattatore={!!player.equippedGrattatore} />
          </div>
        );
      })()}

      {/* ═══ PRE-SCRATCH (before entering node) ═══ */}
      {screen === "preScratch" && player && currentNode && (() => {
        const minMoney = currentNode.type === "boss" ? BOSS_MIN_MONEY[currentNode.bossName || "Il Broker"] : undefined;
        return (
          <div style={{ flex:1, minHeight:0, width:"100%", display:"flex" }}>
            <NodeThreshold
              node={currentNode} player={player} preScratchCount={preScratchCount}
              onPreScratch={handlePreScratch} onEnter={enterNode}
              onRedeem={()=>updatePlayer(p=>recoverAtGate(p,minMoney))}
              bossGate={minMoney !== undefined ? { minMoney, canEnter: player.money >= minMoney } : null}
              onEquipGrattatore={handleRailEquipGrattatore} onUseItem={handleUseItem} maxItems={MAX_ITEMS}
            />
          </div>
        );
      })()}

      {/* ═══ MAP ═══ */}
      {screen === "map" && player && map && (
        <div style={{
          flex:1, minHeight:0, width:"100%", maxWidth:W.content,
          display:"flex", flexDirection:"column", overflow:"hidden",
          position:"relative",
        }}>
          {/* Mappa — occupa tutto lo spazio disponibile */}
          <Suspense fallback={<LazyFallback />}>
          <MapBoard
            player={player}
            playerMoney={player.money}
            map={map}
            currentRow={currentRow}
            visitedNodes={visitedNodes}
            reachableNodes={getReachableNodes()}
            onSelectNode={selectNode}
            currentBiome={currentBiome}
            playerFortuna={effectiveFortune ?? player.fortune ?? 0}
            tokens={player.tokens}
            onEquipToken={handleEquipToken}
            onDiscardToken={handleDiscardToken}
            mirror={activeTokenVisual?.map === "mirror"}
            tokenPowers={tokenPowers}
          />
          </Suspense>


          <Pocket player={player} onUse={idx=>player.items[idx]==="erba"?setShowInventoryPanel(true):handleUseItem(idx)} />
        </div>
      )}

      {/* ═══ TABACCAIO ═══ */}
      {screen === "shop" && player && (
        <div style={{ flex:1, minHeight:0, width:"100%", display:"flex" }}>
          <Suspense fallback={<LazyFallback />}>
          <ShopView purchase={purchase} updatePlayer={updatePlayer} addLog={addLog} shopVisit={gameStats.nodesVisited}
            player={player}
            currentRow={currentRow}
            currentBiome={currentBiome}
            onBuyCard={handleBuyCard}
            onBuyItem={handleBuyItem}
            onBuyGrattatore={handleBuyGrattatore}
            onLeave={() => setScreen("map")}
            onScratch={handleShopScratch}
            onScratchCard={(idx) => { setReturnScreen("shop"); handleSelectCard(idx); }}
            onSlotResult={handleSlotResult}
          />
          </Suspense>
        </div>
      )}

      {/* ═══ LOCANDA ═══ */}
      {screen === "locanda" && player && (
        <div style={{ flex:1, minHeight:0, width:"100%", display:"flex" }}>
          <Suspense fallback={<LazyFallback />}>
          <LocandaView
            player={player}
            onRest={handleRest}
            onLeave={() => setScreen("map")}
          />
          </Suspense>
        </div>
      )}

      {/* ═══ PERSONAGGI ED EVENTI ═══ */}
      {screen === "event" && player && currentNode && (
        <div style={{width:"100%", flex:"1 1 0", minHeight:0, display:"flex", justifyContent:"center"}}>
          <Suspense fallback={<LazyFallback />}>
          <EventView
            node={currentNode}
            player={player}
            onChoice={handleEventChoice}
          />
          {/* Niente fiancata ZAINO qui: duplicava il bottone ZAINO della barra
              in alto (richiesto dall'utente). Lo stage resta centrato. */}
          </Suspense>
        </div>
      )}

      {/* ═══ TAPPA SENZA SCHERMATA PROPRIA ═══ */}
      {screen === "node" && player && currentNode && (
        <div style={{ flex:1, minHeight:0, width:"100%", display:"flex" }}>
          <KScreen width={560}>
            <section className="k-paper k-drop" style={{ textAlign: "center", padding: "34px 44px 38px" }}>
              <h2 className="k-title" style={{ marginBottom: 22 }}>Qui non c'è nessuno</h2>
              <KBtn onClick={() => setScreen("map")}>Torna alla mappa</KBtn>
            </section>
          </KScreen>
        </div>
      )}

      {/* ═══ COMBATTIMENTO ═══ */}
      {screen === "combat" && player && combatEnemy && (
        <div style={{flex:1, minHeight:0, width:"100%", display:"flex", flexDirection:"column", overflow:"hidden"}}>
          <Suspense fallback={<LazyFallback />}>
          <CombatView onRecord={addLog} onToolLockChange={setDuelLocked}
            key={combatRunId /* Gettone VHS: riavvolgere rimonta il combattimento da capo */}
            tokenCombat={player.tokens ? { firstHitShield: firstHitShield(player.tokens), stealMult: tokenTheftMult } : undefined}
            onEquipGrattatore={handleRailEquipGrattatore}
            enemy={combatEnemy} node={currentNode} biome={currentBiome}
            onChangeCard={()=>{
              updatePlayer(p=>({...p,changedInNaples:true,money:roundMoney(p.money-CHANGE_COST)}));
              addLog("Cambio dal Napoletano · −€"+CHANGE_COST+".", C.gold);
            }}
            onCut={()=>updatePlayer({bossCut:false})}
            onTear={()=>updatePlayer({bossTear:0})}
            player={player}
            onEnd={handleCombatEnd}
            onCellScratch={handleCombatCellScratch}
            onGrattatoreConsumed={consumeGrattatore}
            onDoubleShield={()=>unlockAchievement("double_shield")}
            onCombo={() => { unlockAchievement("combo_master"); setGameStats(s => ({...s, combosFired: (s.combosFired || 0) + 1})); }}
            onNailHeal={(count) => updatePlayer(p => ({ ...p, nails: healDamagedNails(p.nails, count) }))}
            onNailDamage={(count) => {
              if(player.godMode)return;
              updatePlayer(p => {
                // Guanto da BOSS (bossShield/guantoBossActive): protegge TUTTE le
                // dita per l'intera boss-fight, come promette la descrizione.
                // Attivo SOLO contro il boss (si sgretola a fine fight in handleCombatEnd).
                if (combatEnemy?.isBoss && (p.equippedGrattatore?.effect === "bossShield" || p.guantoBossActive)) return p;
                const nails = [...p.nails];
                // noCombatDegradeMeta (Unghia d'Acciaio): non più immunità totale
                // (rendeva il duello a HP impossibile da perdere) — assorbe 1 step
                // per colpo. I colpi leggeri (1) vengono annullati, i pesanti/FURIA passano ridotti.
                const effCount = p.noCombatDegradeMeta ? Math.max(0, count - 1) : count;
                for (let d = 0; d < effCount; d++) {
                  const alive = nails.findIndex(n => n.state !== "morta");
                  if (alive >= 0) nails[alive] = duelDamage(nails[alive], 1);
                }
                return {...p, nails};
              });
            }}
          />
          </Suspense>
        </div>
      )}

      {/* ═══ CELLA ═══ */}
      {screen === "cella" && player && (() => {
        const WALL_NEEDED = 8;
        const aliveCount = player.nails.filter(n=>n.state!=="morta").length;
        const canEscape=aliveCount>0;
        const handleGrattaMuro = () => {
          if(!canEscape || cellaProgress>=WALL_NEEDED)return;
          AudioEngine.scratch();
          const progress=cellaProgress+1;
          setCellaProgress(progress);
          const nails=player.nails.slice();
          const i=player.activeNail;
          nails[i]=scratchNail(nails[i],FIXED_WEAR);
          const next=nails[i].state==="morta"?nails.findIndex(n=>n.state!=="morta"):i;
          updatePlayer(p=>({...p,nails,activeNail:next<0?i:next}));
          addLog(`Un mattone in meno. ${progress} su ${WALL_NEEDED}.`,C.green);
          if(next<0)setTimeout(()=>setScreen("gameOver"),800);
          else if(progress===WALL_NEEDED){
            addLog("Il muro cede. Sei fuori!", C.gold);
            setTimeout(()=>{setCellaProgress(0);setScreen("map")},1200);
          }
        };
        return (
          <div style={{ flex:1, minHeight:0, width:"100%", display:"flex" }}>
            <CellDesk active={player.activeNail} nail={player.nails[player.activeNail]} biome={currentBiome} progress={cellaProgress} needed={WALL_NEEDED} canEscape={canEscape} alive={aliveCount} onScratch={handleGrattaMuro} />
          </div>
        );
      })()}

      {/* ═══ LABIRINTO ═══ */}
      {screen === "labirinto" && player && labirintoState && (() => {
        const ls = labirintoState;
        const [row, col] = ls.pos;
        const CELL_PRIZE = LABIRINTO_CELL_PRIZE;
        const JACKPOT_PRIZE = LABIRINTO_JACKPOT;

        const routeIndex = ls.route?.indexOf(ls.pos.join(",")) ?? -1;
        const jump = !ls.done && !ls.jumped && routeIndex >= 0 ? ls.route[routeIndex + 2] : null;
        const handleMove = (shortcut = false) => {
          if (ls.done) return;
          const DELTA = {"→":[0,1],"↓":[1,0],"←":[0,-1],"↑":[-1,0]};
          const [dr, dc] = DELTA[ls.grid[row][col]] || [0, 0];
          const [nr,nc] = shortcut === true && jump ? jump.split(",").map(Number) : [row + dr,col + dc];
          if (nr<0||nr>3||nc<0||nc>3) {
            addLog("La freccia porta fuori: incassa.", C.red);
            return;
          }
          // Il rischio si decide ENTRANDO nella cella. Prima teschio e trofeo
          // scattavano solo ripartendo da lì, mentre "Cella attuale" mostrava già
          // il teschio: bastava incassare per non rischiare mai (RTP ~196%).
          const target = ls.grid[nr][nc];
          if (target === "💀") {
            handleNailDamage();
            addLog("Labirinto · teschio. Bottino perso.", C.red);
            endMinigame({ kind: "lose", title: "TRAPPOLA!", detail: `Hai trovato un teschio. Bottino perso · €${fmtMoney(ls.prize)}.` }, () => setLabirintoState(st => st && ({...st, done: true, pos: [nr, nc], revealed: new Set(Array.from({length:16}, (_, i) => `${Math.floor(i/4)},${i%4}`))})));
            return;
          }
          // Il premio si paga SOLO per celle nuove: se la traiettoria entra in un
          // ciclo (due frecce che si rimbalzano) il giocatore poteva cliccare
          // all'infinito a +€8 a click. Ora un ciclo non frutta nulla e il totale
          // è comunque limitato a 16 celle.
          const alreadySeen = ls.revealed.has(`${nr},${nc}`);
          const newPrize = alreadySeen ? ls.prize : ls.prize + CELL_PRIZE;
          if (target === "🏆") {
            const totalPrize = newPrize + JACKPOT_PRIZE;
            addLog(`Labirinto: sei uscito! +€${totalPrize}.`, C.gold);
            endMinigame({ kind: "win", amount: totalPrize, title: `€${totalPrize}`, detail: `Sei uscito dal labirinto: €${newPrize} di strada + €${JACKPOT_PRIZE} di jackpot.` }, () => setLabirintoState(st => st && ({...st, done: true, pos: [nr, nc], revealed: new Set(Array.from({length:16}, (_, i) => `${Math.floor(i/4)},${i%4}`))})));
            return;
          }
          const newRevealed = new Set(ls.revealed);
          newRevealed.add(`${row},${col}`);
          setLabirintoState({...ls, jumped:ls.jumped || shortcut === true, pos:[nr,nc], revealed:newRevealed, prize:newPrize});
          if (alreadySeen) addLog("Casella già vista: niente soldi.", C.orange);
          else addLog(`Un passo: +€${CELL_PRIZE}. Bottino €${newPrize}.`, C.green);
        };

        const handleIncassa = () => {
          if (ls.prize > 0) {
            addLog(`Labirinto: incassi €${ls.prize}.`, C.gold);
            endMinigame({ kind: "win", amount: ls.prize, title: `€${ls.prize}`, detail: "Sei scappato prima della trappola. Ecco dove portavano le frecce." },
              () => setLabirintoState(st => st && ({...st, done: true, revealed: new Set(Array.from({length:16}, (_, i) => `${Math.floor(i/4)},${i%4}`))})));
            return;
          }
          closeMinigame();
        };

        // Desktop: grattino sul tavolo (components/minigame/MinigameTable.jsx)
        return (
          <div style={{ flex:1, minHeight:0, width:"100%", display:"flex" }}>
            {(() => {
              // Dove porta la freccia: quella casella si gratta per muoversi.
              const [dr, dc] = {"→":[0,1],"↓":[1,0],"←":[0,-1],"↑":[-1,0]}[ls.grid[row][col]] || [0, 0];
              const tr = row + dr, tc = col + dc;
              const inGrid = tr >= 0 && tr < 4 && tc >= 0 && tc < 4;
              const targetSeen = inGrid && ls.revealed.has(`${tr},${tc}`);
              return (
            <MinigameTable result={minigameResult} onContinue={closeMinigame} ticketId="labirinto" maze={ls} onScout={minigame.current?.tool?null:consumeGrattatore} accent="#1b3a7e"
              frame={{ player, toolLocked, onPurse:()=>openPurse(true), gameStats, biome: BIOMES[currentBiome], log, onEquipGrattatore: handleRailEquipGrattatore }}
              status={[["BOTTINO", `€${ls.prize}`], ["A CASELLA", `€${CELL_PRIZE}`]]}
              hint={!inGrid ? "La freccia porta fuori: incassa." : targetSeen ? "Torni su una casella già vista: non paga." : jump ? "Segui la freccia o salta una casella senza riscuotere i suoi €8." : "Gratta la casella indicata dalla freccia"}
              actions={[
                targetSeen && { label: "Muoviti", onClick: handleMove, kind: "primary" },
                ls.prize > 0 && { label: `Incassa €${ls.prize}`, kind: "primary", onClick: handleIncassa },
                ls.prize === 0 && { label: "Lascia il biglietto", onClick: closeMinigame },
              ]}>
              <div style={{ display: "grid", flex: 1, gridTemplateColumns: "repeat(4, minmax(0,1fr))", gridTemplateRows: "repeat(4, minmax(0,1fr))", gap: "2cqh 1.2cqw" }}>
                {ls.grid.map((rowData, r) => rowData.map((cell, c) => {
                  const isPos = r === row && c === col;
                  const seen = ls.revealed.has(`${r},${c}`);
                  const shortcut = jump === [r,c].join(",");
                  const isTarget = !ls.done && inGrid && r === tr && c === tc && !seen;
                  return (
                    <CoverCell key={`${r},${c}`} revealed={isPos || seen} mark={isPos ? "#1b3a7e" : null}
                      shortcut={shortcut} onClick={shortcut ? () => handleMove(true) : isTarget ? () => handleMove() : undefined} hot={isTarget}
                      label={shortcut ? "Salta una casella" : isPos ? `Sei qui: ${cell}` : seen ? cell : isTarget ? "casella da grattare" : "casella coperta"}>
                      {isPos || seen ? <span style={{ display: "flex", color: isPos ? "#1b3a7e" : "#86929e" }}><MazeGlyph ch={cell} color={isPos ? "#1b3a7e" : "#86929e"} /></span> : undefined}
                    </CoverCell>
                  );
                }))}
              </div>
            </MinigameTable>
              );
            })()}
          </div>
        );

      })()}

      {/* ═══ GRATTA & COMBINA ═══ */}
      {screen === "grattaCombina" && player && combinaState && (() => {
        const cs = combinaState;
        const COMBO_PRIZE = COMBINA_COMBO_PRIZE;
        const MEGA_MULT = COMBINA_MEGA_MULT;

        const handleReveal = (grid, idx) => {
          if (cs.done) return;
          if (grid === "A" && cs.revealedA[idx]) return;
          if (grid === "B" && cs.revealedB[idx]) return;

          let newState = {...cs};
          if (grid === "A") {
            const newRev = [...cs.revealedA]; newRev[idx] = true;
            newState = {...newState, revealedA: newRev, lastRevealedA: cs.gridA[idx]};
          } else {
            const newRev = [...cs.revealedB]; newRev[idx] = true;
            newState = {...newState, revealedB: newRev, lastRevealedB: cs.gridB[idx]};
          }

          // Check combo: se entrambi i lastRevealed sono uguali e non-null
          const lastA = newState.lastRevealedA;
          const lastB = newState.lastRevealedB;
          if (lastA && lastB && lastA === lastB) {
            const newCombos = newState.combos + 1;
            const newPrize = newState.prize + COMBO_PRIZE;
            addLog(`Combo ${newCombos} di 3: +€${COMBO_PRIZE}.`, C.gold);
            if (newCombos >= 3) {
              // MEGA COMBO!
              const megaPrize = newPrize * MEGA_MULT;
              addLog(`Tre combo: +€${megaPrize}!`, C.gold);
              endMinigame({ kind: "win", amount: megaPrize, beats:[{label:"Tre combo",rate:MEGA_MULT,from:newPrize,to:megaPrize}], title: `€${megaPrize}`, detail: `Tre combo: €${newPrize} moltiplicati ×${MEGA_MULT}.` }, () => setCombinaState(st => st && ({...st, done: true, revealedA: Array(6).fill(true), revealedB: Array(6).fill(true)})));
              return;
            }
            newState = {...newState, combos: newCombos, prize: newPrize, lastRevealedA: null, lastRevealedB: null};
          }

          // Check se tutte le celle sono rivelate
          const allRevA = newState.revealedA.every(Boolean);
          const allRevB = newState.revealedB.every(Boolean);
          if (allRevA && allRevB) {
            if (newState.prize > 0) {
              addLog(`Gratta & Combina: +€${newState.prize}.`, C.gold);
            } else {
              addLog("Gratta & Combina: nessuna combo.", C.dim);
            }
            endMinigame(newState.prize > 0
              ? { kind: "win", amount: newState.prize, title: `€${newState.prize}`, detail: `${newState.combos} ${newState.combos === 1 ? "combo" : "combo"} da €${COMBO_PRIZE}. Per la MEGA ne servivano 3.` }
              : { kind: "lose", title: "Nessuna combo", detail: "Hai scoperto tutte le caselle senza mai due simboli uguali di fila." }, () => setCombinaState(st => st && ({...st, done: true, revealedA: Array(6).fill(true), revealedB: Array(6).fill(true)})));
            return;
          }
          setCombinaState(newState);
        };

          const deskGrid = (which) => {
            const grid = which === "A" ? cs.gridA : cs.gridB;
            const revealed = which === "A" ? cs.revealedA : cs.revealedB;
            const last = which === "A" ? cs.lastRevealedA : cs.lastRevealedB;
            return (
              <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", alignItems: "stretch", gap: "1.5cqh" }}>
                <span style={{ fontSize: "19px", letterSpacing: "2px", color: "#ffcf38", textAlign: "center" }}>GRIGLIA {which}</span>
                <div style={{ flex: 1, minHeight: 0, display: "grid", gridTemplateColumns: "repeat(3, minmax(0,1fr))", gridTemplateRows: "repeat(2, minmax(0,1fr))", gap: "2cqh 1cqw" }}>
                  {grid.map((sym, i) => (
                    <CoverCell key={i} revealed={revealed[i]} onClick={() => handleReveal(which, i)}
                      mark={revealed[i] && sym && sym === last ? "#9a2a66" : null}
                      label={revealed[i] ? (sym || "vuota") : `griglia ${which}, casella coperta`}>
                      {revealed[i] ? (sym ? <PrintMark symbol={sym}/> : <span style={{ color: "#b8a878" }}>—</span>) : undefined}
                    </CoverCell>
                  ))}
                </div>
              </div>
            );
          };
          const pair = (v) => (
            <span style={{ width: "26cqh", height: "26cqh", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "13cqh",
              background: "#f2e4bb", color: "#161d38", boxShadow: "0 3px 0 #b69d68" }}><PrintMark symbol={v || "?"}/></span>
          );
          return (
            <div style={{ flex:1, minHeight:0, width:"100%", display:"flex" }}>
              <MinigameTable result={minigameResult} onContinue={closeMinigame} ticketId="grattaCombina" accent="#9a2a66"
                frame={{ player, toolLocked, onPurse:()=>openPurse(true), gameStats, biome: BIOMES[currentBiome], log, onEquipGrattatore: handleRailEquipGrattatore }}
                status={[["BOTTINO", `€${cs.prize}`], ["COMBO", `${cs.combos}/3`]]}
                hint="Le ultime due scoperte, A e B, devono essere uguali"
                actions={[
                  { label: cs.prize > 0 ? `Incassa €${cs.prize}` : "Lascia il biglietto", kind: cs.prize > 0 ? "primary" : "secondary", onClick: () => {
                    if (cs.prize > 0) {
                      addLog(`Gratta & Combina: incassi €${cs.prize}.`, C.dim);
                      endMinigame({ kind: "win", amount: cs.prize, title: `€${cs.prize}`, detail: `${cs.combos} combo prima di lasciare. Ecco cosa c'era sotto.` }, () => setCombinaState(st => st && ({...st, done: true, revealedA: Array(6).fill(true), revealedB: Array(6).fill(true)})));
                    } else closeMinigame();
                  } },
                ]}>
                <div style={{ flex: 1, minWidth: 0, display: "flex", alignItems: "stretch", gap: "2.5cqw" }}>
                  {deskGrid("A")}
                  <div aria-label="Ultime due scoperte" style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "6px" }}>
                    {pair(cs.lastRevealedA)}
                    <span style={{ fontSize: "34px", lineHeight: 1, color: cs.lastRevealedA && cs.lastRevealedA === cs.lastRevealedB ? "#ffe14a" : "#fff3c4" }}>=</span>
                    {pair(cs.lastRevealedB)}
                  </div>
                  {deskGrid("B")}
                </div>
              </MinigameTable>
            </div>
          );
      })()}

      {/* ═══ MAPPA DEL TESORO ═══ */}
      {screen === "mappaTesor0" && player && tesoroState && (() => {
        const ts = tesoroState;
        const X_PRIZE = TESORO_X_PRIZE;
        const JACKPOT_PRIZE = TESORO_JACKPOT;

        const getManhattanDist = (idx) => {
          const r = Math.floor(idx/4), c = idx%4;
          let minDist = 99;
          ts.treasures.forEach(ti => {
            const tr = Math.floor(ti/4), tc = ti%4;
            minDist = Math.min(minDist, Math.abs(r-tr)+Math.abs(c-tc));
          });
          return minDist;
        };

        const handleReveal = (idx) => {
          if (ts.done || ts.revealed[idx]) return;
          const newRevealed = [...ts.revealed]; newRevealed[idx] = true;

          if (ts.bombs.has(idx)) {
            // Bomba!
            handleNailDamage();
            addLog("Mappa · bomba. Bottino perso.", C.red);
            endMinigame({ kind: "lose", title: "BOOM!", detail: `Hai scoperto una bomba. Bottino perso · €${fmtMoney(ts.prize)}.` }, () => setTesoroState(st => st && ({...st, done: true, revealed: Array(16).fill(true)})));
            return;
          }

          let newPrize = ts.prize;
          let newFoundTreasures = ts.foundTreasures;
          if (ts.treasures.has(idx)) {
            newFoundTreasures++;
            newPrize += X_PRIZE;
            addLog(`Diamante: +€${X_PRIZE}.`, C.gold);
            if (newFoundTreasures >= 2) {
              // JACKPOT — trovati tutti i tesori: paga il cumulato + jackpot bonus
              const total = newPrize + JACKPOT_PRIZE;
              addLog(`Mappa: tutti e due i diamanti! +€${total}.`, C.gold);
              endMinigame({ kind: "win", amount: total, title: `€${total}`, detail: `Due diamanti! €${newPrize} + €${JACKPOT_PRIZE} di bonus.` }, () => setTesoroState(st => st && ({...st, done: true, revealed: Array(16).fill(true)})));
              return;
            }
          }

          setTesoroState({...ts, revealed:newRevealed, prize:newPrize, foundTreasures:newFoundTreasures});
        };

          const DIST_INK = { 1: "#a3161d", 2: "#b0661a", 3: "#8a6a22" };
          return (
            <div style={{ flex:1, minHeight:0, width:"100%", display:"flex" }}>
              <MinigameTable result={minigameResult} onContinue={closeMinigame} ticketId="mappaTesor0" accent="#8a5a12"
                frame={{ player, toolLocked, onPurse:()=>openPurse(true), gameStats, biome: BIOMES[currentBiome], log, onEquipGrattatore: handleRailEquipGrattatore }}
                status={[["BOTTINO", `€${ts.prize}`], ["DIAMANTI", `${ts.foundTreasures}/2`]]}
                hint="Il numero dice a quanti passi è il diamante più vicino"
                actions={[
                  ts.prize > 0 && { label: `Incassa €${ts.prize}`, kind: "primary", onClick: () => {
                    addLog(`Mappa: incassi €${ts.prize}.`, C.gold);
                    endMinigame({ kind: "win", amount: ts.prize, title: `€${ts.prize}`, detail: `${ts.foundTreasures} diamante trovato. Ecco dov'erano l'altro e le bombe.` }, () => setTesoroState(st => st && ({...st, done: true, revealed: Array(16).fill(true)})));
                  } },
                  ts.prize === 0 && { label: "Lascia il biglietto", onClick: closeMinigame },
                ]}>
                <div style={{ display: "grid", flex: 1, gridTemplateColumns: "repeat(4, minmax(0,1fr))", gridTemplateRows: "repeat(4, minmax(0,1fr))", gap: "2cqh 1.2cqw" }}>
                  {Array.from({length:16}, (_, idx) => {
                    const rev = ts.revealed[idx];
                    const isTreasure = ts.treasures.has(idx), isBomb = ts.bombs.has(idx);
                    const dist = rev && !isTreasure && !isBomb ? getManhattanDist(idx) : null;
                    return (
                      <CoverCell key={idx} revealed={rev} onClick={() => handleReveal(idx)}
                        mark={rev && isTreasure ? "#8a5a12" : null}
                        label={rev ? (isTreasure ? "tesoro" : isBomb ? "bomba" : `distanza ${dist}`) : "casella coperta"}>
                        {rev ? (isTreasure || isBomb ? <PrintMark symbol={isTreasure ? "💎" : "💣"}/> : <span style={{ color: DIST_INK[dist] || "#596173" }}>{dist}</span>) : undefined}
                      </CoverCell>
                    );
                  })}
                </div>
              </MinigameTable>
            </div>
          );
      })()}

      {/* ═══ GAME OVER ═══ */}
      {screen === "gameOver" && (
        <div style={{ flex:1, minHeight:0, width:"100%", display:"flex" }}>
          <GameOverDesk gameStats={gameStats} player={player} district={BIOMES[currentBiome].name} boss={currentNode?.type==="boss"?BIOMES[currentBiome].boss:null} onRetry={() => setScreen("title")} onTrophies={() => setShowTrophies(true)} />
        </div>
      )}
      {/* ═══ VICTORY ═══ */}
      {/* ═══ CEDOLE DEL BROKER — meta-progressione post-vittoria ═══ */}
      {screen === "cedole" && pendingCedoleOffer && !player?.viceOffers && (
        <div style={{ flex:1, minHeight:0, width:"100%", display:"flex" }}>
          <CedoleDesk offer={pendingCedoleOffer} active={CEDOLE.find(c => c.id === activeCedola)}
            onPick={(cedola) => {
              setStored(STORAGE_KEYS.cedola, cedola.id);
              setActiveCedola(cedola.id);
              setPendingCedoleOffer(null);
              setScreen("victory");
            }}
            onRefuse={() => { setPendingCedoleOffer(null); setScreen("victory"); }} />
        </div>
      )}
      {screen === "victory" && player && (
        <div style={{ flex:1, minHeight:0, width:"100%", display:"flex" }}>
          <VictoryDesk balance={player.money} revealed={victoryRevealed}
            bossName={BIOMES[BIOMES.length-1].boss} biomeCount={BIOMES.length}
            onNewRun={() => setScreen("title")} onTrophies={() => setShowTrophies(true)}
            stats={[
              ["UNGHIE VIVE", `${player.nails.filter(n=>n.state!=="morta").length}/${player.nails.length}`, C.green],
              ["BIGLIETTI GRATTATI", gameStats.cardsScratched],
              ["VINCENTI", gameStats.scratchWins||0, C.green],
              ["PERDENTI", gameStats.scratchLosses||0, C.red],
              ["GUADAGNATO", `€${fmtMoney(gameStats.moneyEarned)}`, C.gold],
              ["NODI", gameStats.nodesVisited],
              ["MIGLIOR PREMIO", `€${gameStats.bestPrize||0}`, C.gold],
              ["DUELLI VINTI", gameStats.combatsWon||0, C.green],
              ["COMBO", gameStats.combosFired||0],
              ["SALDO INIZIALE", `€${fmtMoney(gameStats.openingMoney)}`],
              ["PICCO", "€"+fmtMoney(player.peakMoney||player.money), C.gold],
              ["SPESE", `€${fmtMoney(gameStats.moneySpent)}`],
              ["PRESTITI", `€${fmtMoney(gameStats.borrowed)}`],
              ["RIMBORSI E RISCATTI", `€${fmtMoney(gameStats.repaid)}`],
              ["DUELLI PERSI", gameStats.combatsLost||0],
            ]}
            canvas={
              <canvas className="victory-foil" ref={victoryCanvasRef} width={520} height={140}
                style={{ position:"absolute", inset:0, width:"100%", height:"100%", cursor:"crosshair", touchAction:"none" }}
                {...victoryInput} />
            } />
        </div>
      )}
      {/* ═══ FINESTRE (components/modals/GameModals.jsx) ═══ */}
      {(screen==="map"||screen==="cedole") && player?.viceOffers && (screen==="cedole"||player.maniaOffer==null) && !nailDeathFlash && !itemFoundModal && !queuedTokenModal && !pendingToken && !tokenChoice && !showInventoryPanel && !purseOpen &&
        <Vizi player={player} legacy={screen==="cedole"} offers={player.viceOffers} second={!!player.vices?.length} onPick={id=>{
          const v=player.viceOffers.find(s=>s.id===id);
          if(screen==="cedole"){
            if(v)setStored(STORAGE_KEYS.nextVice,id);
            else removeStored(STORAGE_KEYS.nextVice);
            updatePlayer(p=>({...p,viceOffers:null}));
            return;
          }
          updatePlayer(p=>pickVice(p,id));
          addLog(v?v.name+" · "+v.desc:"Lasci i vizi sul banco.",v?C.gold:C.dim);
        }}/>}
      {player?.maniaOffer!=null && !nailDeathFlash && !itemFoundModal && !queuedTokenModal && !showInventoryPanel && !purseOpen &&
        ["map","shop","preScratch","selectCard"].includes(screen) && !scratchingCard &&
        <Mania player={player} onResolve={(result,message)=>{
          updatePlayer(p=>resolveSeal(p,result));
          addLog("GrattaMania · "+message,result==="hit"?C.orange:C.cyan);
        }}/>}
      {itemFoundModal && <FoundModal found={itemFoundModal} onClose={() => setItemFoundModal(null)} />}
      {nailEquipModal && player && (
        <NailPickModal full={player.items.length>=MAX_ITEMS} item={nailEquipModal} result={nailEquipResult} nails={player.nails} activeNail={player.activeNail}
          canPick={n => !!nailEquipCallbackRef.current?.nailFilter(n)}
          onPick={(i, n) => {
            const cb = nailEquipCallbackRef.current;
            setNailEquipResult({ index:i, before:n, text: cb.resultText(i, n) });
            cb.onNailSelect(i);
            nailEquipCallbackRef.current = null;
          }}
          onDone={() => { setNailEquipResult(null); setNailEquipModal(null); }}
          onCancel={() => { nailEquipCallbackRef.current = null; setNailEquipModal(null); }}
          onLeave={() => {
            addLog("Zaino pieno · lasci qui "+nailEquipModal.name+".",C.orange);
            nailEquipCallbackRef.current=null;
            setNailEquipModal(null);
          }}
          onStore={() => {
            if (player.items.length >= MAX_ITEMS) return;
            updatePlayer(p => ({...p, items: [...p.items, nailEquipModal.itemId]}));
            addLog(nailEquipModal.name+" · nello zaino.",C.dim);
            nailEquipCallbackRef.current = null;
            setNailEquipModal(null);
          }} />
      )}
      {smokeChoiceModal && (
        <SmokeModal type={smokeChoiceModal.itemType} fromBag={smokeChoiceModal.fromBag} player={player}
          onSmoke={() => handleSmoke(smokeChoiceModal.itemType)} onKeep={() => smokeChoiceModal.fromBag ? setSmokeChoiceModal(null) : handleSaveSmoke(smokeChoiceModal.itemType)} />
      )}
      {showSmokeEffect && inRun && <SmokeCloud key={showSmokeEffect.count} effect={showSmokeEffect} />}
      {dreamModal && <DreamModal dream={dreamModal} onWake={() => { dreamModal.onConfirm?.(); setDreamModal(null); setScreen("map"); }} />}

      {/* ═══ INVENTARIO SLIDE-IN — usabile in qualsiasi momento ═══ */}
      {ticketPocket && inRun && <TicketPocket player={player} onClose={()=>setTicketPocket(false)}
        onPlay={screen==="shop" || (screen==="preScratch" && preScratchCount<3) || (import.meta.env.VITE_SHOWCASE && screen==="map") ? idx=>{
          setTicketPocket(false);
          if(screen==="map")setCurrentNode(null);
          setReturnScreen(screen);
          handleSelectCard(idx);
        }:null}/>}
      {purseOpen && inRun && <Purse player={player} onClose={()=>openPurse(false)}/>}
      {showInventoryPanel && inRun && (
        <Backpack toolLocked={toolLocked} toolAllowed={toolAllowed}
          onPrepare={["map","shop","preScratch","selectCard","node"].includes(screen)&&!scratchingCard&&!toolLocked?
            r=>{
              const next=preparePair(player,r.id);
              if(next===player)return;
              setStored(STORAGE_KEYS.recipes,next.knownRecipes);
              updatePlayer(p=>preparePair(p,r.id));
              addLog(r.name+" nello zaino. "+r.desc,C.gold);AudioEngine.purchase();}:null}
          player={player} maxItems={MAX_ITEMS}
          onUseItem={(idx, itemId) => { if(handleUseItem(idx)!==false && itemId !== "cappelloSbirro") setShowInventoryPanel(false); }}
          onToggleTool={handleRailEquipGrattatore}
          onClose={() => setShowInventoryPanel(false)}
        />
      )}

      {/* ═══ DEBUG GETTONI — catalogo grafico (solo in sviluppo con ?debug) ═══ */}
      {tokenDebugEnabled && !tokenDebugOpen && !tokenPreview && (
        <button type="button" data-dev="" onClick={() => setTokenDebugOpen(true)} style={{
          position:"fixed", left:8, bottom:8, zIndex:99996, fontFamily:FONT, fontSize:"10px", letterSpacing:"1px",
          padding:"4px 8px", border:"none", cursor:"pointer", background:"#e07aff", color:"#1e0830", boxShadow:"2px 2px 0 #000",
        }}>DEBUG GETTONI</button>
      )}
      {tokenDebugOpen && (
        <TokenDebug reducedMotion={reducedMotion}
          onClose={() => setTokenDebugOpen(false)}
          onPreview={(id) => { setTokenPreview(id); setTokenDebugOpen(false); }}
          canGive={!!player?.tokens && screen !== "title"}
          onGive={(id) => grantToken(id, { source: "Prova sviluppatore" })} />
      )}
      {tokenPreview && (
        <TokenPreviewBar id={tokenPreview} onStop={() => setTokenPreview(null)}
          onCatalog={() => { setTokenPreview(null); setTokenDebugOpen(true); }} />
      )}

      {/* ═══ COMPENSAZIONE DEL BOSS — scegli un gettone tra due (G-01) ═══ */}
      {tokenChoice && !pendingToken && !itemFoundModal && (
        <TokenChoiceModal ids={tokenChoice.ids} tokens={player.tokens}
          {...(tokenChoice.title ? { title: tokenChoice.title, sub: tokenChoice.sub } : {})}
          onPick={(id) => { const {source,biome} = tokenChoice; setTokenChoice(null); grantToken(id, {source,biome,withModal:false}); }} />
      )}

      {/* ═══ CUSTODIA GETTONI PIENA — scelta obbligatoria (G-01) ═══ */}
      {pendingToken && !itemFoundModal && !queuedTokenModal && player?.tokens && (
        <TokenPouchModal tokens={player.tokens} newId={pendingToken.id} pay={pendingToken.pay}
          canEquip={canSwapToken(player.tokens)} onResolve={resolvePendingToken} />
      )}

      {showReliquie && (
        <RelicsModal discovered={discoveredRelics} enabled={enabledRelics} onClose={() => setShowReliquie(false)}
          overflow={relicOverflow} onToggle={toggleRelic} />
      )}

      {/* ═══ COLLEZIONE PEDINE (G-01) — sostituisce i Vintage nella home ═══ */}
      {showPedine && <TokenCollection discovered={discoveredTokens} onClose={() => setShowPedine(false)} />}
      {castOpen&&<PrintSettings onClose={()=>openCast(false)}/>}
      {showResetProgress && (
        <ResetProgress onReset={resetMeta} onClose={() => setShowResetProgress(false)} counts={{
          trophies: Object.keys(achievements).length,
          relics: discoveredRelics.length,
          tokens: discoveredTokens.length,
          tickets: readTicketCollection().length,
          stats: getStored(STORAGE_KEYS.alltime, {}).totalRuns || 0,
        }} />
      )}

      <GameToasts toasts={toasts} />

      {achievementToast && <TrophyToast trophy={achievementToast} />}
      {showTrophies && <TrophiesModal unlocked={achievements} onClose={() => setShowTrophies(false)} />}
      {showAllTimeStats && <StatsModal stats={getStored(STORAGE_KEYS.alltime, {})} onClose={() => setShowAllTimeStats(false)} />}

      </div>{/* fine DESK */}

      {shellLog && screen!=="map" && <LogColumn log={log} />}
      {showSlip && screen==="map" && <KWindow bare title="Scontrino" z={99000} onClose={()=>openSlip(false)}>
        <ReceiptPaper log={log} balance={player.money} zone={currentBiome+1} step={Math.min(currentRow+1,map.rows.length)} onClose={()=>openSlip(false)}/>
      </KWindow>}

      </div>{/* fine 3-column */}

    </div>
    </div>
  );
}

// HMR cleanup — evita che la musica si sovrapponga quando Vite ricarica il modulo
if (import.meta.hot) {
  import.meta.hot.dispose(() => { AudioEngine.stopMusic(); });
}
