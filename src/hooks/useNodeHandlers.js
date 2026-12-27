import {brokerOffer} from "../utils/bossRules.js";
import {enterBoss} from "../utils/counter.js";
import {drawVices} from "../utils/vices.js";
import { addFortune, loseFortunePoint } from "../utils/fortune.js";
import {combatFloor,gainStamps,stampLine} from "../utils/gold.js";
import {resetSeries} from "../utils/cut.js";
import { useState } from "react";
import { C } from "../data/theme.js";
import { NAIL_ORDER } from "../data/nails.js";
import { ITEM_DEFS } from "../data/items.js";
import { BIOMES, BIOME_MODIFIERS, BOSS_MIN_MONEY, CEDOLE } from "../data/biomes.js";
import { CARD_TYPES } from "../data/cards.js";
import { degradeNailObj, healNail, healDamagedNails, isDamagedNail } from "../utils/nail.js";
import { roundMoney, fmtMoney } from "../utils/money.js";
import { roll, pick, shuffle } from "../utils/random.js";
import { generateCard } from "../utils/card.js";
import { combatOnlyScratchBlock, grattatoreSpentAtFightEnd, spendCommittedDuelGear, grattatoreGoneText } from "../utils/grattatore.js";
import { generateMap, generateLabirintoGrid, generateCombinaState, generateTesoroState } from "../utils/map.js";
import { AudioEngine } from "../audio.js";
import { pickNewRelic } from "../utils/hasRelic.js";
import {
  selectNode as tokenSelectNode, markNodeOutcome, rewardMultiplier, needsCompensation,
  onEnterShop, onPoliziotto, ladroMissed, claimBigliaTicket, onBossDefeated, onEnterBiome,
} from "../utils/tokens.js";
import { TOKENS } from "../data/tokens.js";

// Carte con una schermata dedicata al posto del grattino (meccanica → schermata)
const MINIGAMES = { labirinto: "labirinto", combina: "grattaCombina", tesoro: "mappaTesor0" };

// Nomi delle tappe per lo scontrino
const NODE_WORD = {
  tabaccaio: "tabaccaio", locanda: "locanda", spacciatore: "spacciatore", chirurgo: "chirurgo", ladro: "ladro",
  mendicante: "mendicante", zaino: "zaino abbandonato", miniboss: "mini boss", boss: "il boss", evento: "evento",
  stregone: "stregone", poliziotto: "poliziotto", anziana: "anziana", sacerdote: "sacerdote", bambino: "bambino",
  streamer: "streamer", macellaio: "macellaio", maestroTe: "maestro del tè", guantaio: "guantaia", pedinaro: "Pedinaro",
};

export function useNodeHandlers({
  player, currentNode, currentBiome,
  updatePlayer, addLog, unlockAchievement,
  consumeGrattatore,
  setScreen, setCurrentNode, setVisitedNodes, setCurrentRow, setPreScratchCount,
  setGameStats, setCardSelectMode, setReturnScreen, setScratchingCard, setSelectedCardIdx,
  setCombatEnemy, setCurrentBiome, setMap, setPlayer,
  setItemFoundModal, discoverRelic, activeCedola, setPendingCedoleOffer,
  beginMinigame, setLabirintoState, setCombinaState, setTesoroState,
  effectiveFortune, isAlive, grantToken,
  map, makeMap = generateMap, tokenBlocksNegative, tokenTheftMult = 1, tryRewindCombat,
  openPedinaroVisit, offerCompensation, offerBossBag,
}) {
  const [dreamModal, setDreamModal] = useState(null);

  const selectNode = (picked, rowIdx) => {
    // G-01: fotografia della pedina — da qui al ritorno sulla mappa gli effetti
    // leggono questo gettone, e il cambio è bloccato. I tiri casuali (Autoscontro,
    // Testa o Croce…) si fanno qui una volta sola, fuori dall'updater.
    let node = picked;
    if (player.tokens) {
      const snap = tokenSelectNode(player.tokens, picked, { map });
      if (snap.targetId !== picked.id) {
        node = map.rows[picked.row].find(n => n.id === snap.targetId) || picked;
        addLog(`Autoscontro: finisci da un'altra parte (${NODE_WORD[node.type] || node.type}).`, C.orange);
      }
      updatePlayer(p => ({...p, tokens: snap.state}));
    }
    setCurrentNode(node);
    setVisitedNodes(v => [...v, node.id]);
    setCurrentRow(rowIdx + 1);
    setPreScratchCount(0);
    setGameStats(s => ({...s, nodesVisited: s.nodesVisited + 1}));

    // La Fortuna scala al ritorno sulla mappa, dopo aver giocato la tappa.
    updatePlayer(p => {
      return {...p, boughtHere:{}};
    });

    // Start nodes just advance to the next row
    if (node.type === "start") {
      addLog("Si parte.", C.cyan);
      setScreen("map");
      return;
    }

    // Cappello Sbirro attira ladri/spacciatori: 30% chance di intercettazione
    // Plettro (silent) annulla l'intercettazione
    const interceptable = !node.secret && !["ladro","spacciatore","poliziotto","boss","miniboss"].includes(node.type);
    if (player.cappelloSbirroWorn && !player.equippedGrattatore?.silent && interceptable && roll(0.3)) {
      const interceptor = roll(0.5) ? "ladro" : "spacciatore";
      addLog(`Il cappello attira guai: ti ferma ${interceptor === "ladro" ? "un ladro" : "uno spacciatore"}.`, C.red);
      node._originalType = node._originalType || node.type;
      node.type = interceptor;
    }
    if (player.cappelloSbirroWorn && player.equippedGrattatore?.silent && interceptable && roll(0.3)) {
      addLog("Col Plettro in mano nessuno ti sente.", C.cyan);
    }

    // L'acquisto e la locanda sono già scelte reversibili. Evita la soglia
    // solo se non c'è alcun biglietto da giocare o oggetto da usare prima.
    const empty=!player.scratchCards.length && !player.items.length && !player.grattatori.length;
    const direct=!node.secret && (node.type==="tabaccaio" || (empty&&node.type==="locanda"));
    setScreen(direct ? (node.type==="tabaccaio"?"shop":"locanda") : "preScratch");
    addLog(`Tappa: ${node.secret ? "il retrobottega" : NODE_WORD[node.type] || node.type}${node.elite ? ", élite" : ""}.`, node.elite ? C.orange : C.cyan);
  };

  const enterNode = (mode) => {
    if (!currentNode) return;
    const type = currentNode.type;
    const ts = player.tokens;

    // ── Gettoni (G-01) all'ingresso del nodo ──
    if (ts) {
      // Pedina Invisibile: il Ladro non ti vede, nodo superato senza combattere
      if (type === "ladro" && ladroMissed(ts)) {
        addLog("Pedina Invisibile: il ladro non ti vede.", C.cyan);
        setScreen("map");
        return;
      }
      // Gettone Contraffatto: il Poliziotto lo sequestra
      if (type === "poliziotto") {
        const r = onPoliziotto(ts);
        if (r.seized) {
          updatePlayer(p => ({...p, tokens: r.state, money: Math.max(0, p.money - r.fine)}));
          addLog(`Il poliziotto ti sequestra il Gettone Contraffatto. Multa: −€${r.fine}.`, C.red);
        }
      }
      // Lira del '99 al tabaccaio
      if (type === "tabaccaio") {
        const r = onEnterShop(ts, currentBiome);
        if (r.money || r.fortune) {
          updatePlayer(p => addFortune({...p, tokens: r.state, money: p.money + r.money}, r.fortune, 3, "Lira"));
          addLog(r.money ? `💶 Il tabaccaio accetta la Lira del '99 come €${r.money}!` : "💶 \"Le lire? Nel '99?\" Il tabaccaio ride. −1 Fortuna per l'umiliazione.", r.money ? C.gold : C.red);
        } else if (r.state !== ts) updatePlayer(p => ({...p, tokens: r.state}));
      }
      // Biglia del Bambino: primo evento del bioma → grattino base in regalo
      if (type === "evento") {
        const r = claimBigliaTicket(ts, currentBiome);
        if (r.give) {
          const card = {...generateCard("fortunaFlash", effectiveFortune), owned: true};
          updatePlayer(p => ({...p, tokens: r.state, scratchCards: [...p.scratchCards, card]}));
          addLog("Biglia del Bambino: un biglietto in regalo.", C.cyan);
        }
      }
    }

    if (type === "pedinaro") { openPedinaroVisit?.(); setScreen("pedinaro"); }
    else if (type === "tabaccaio") setScreen("shop");
    else if (type === "locanda") setScreen("locanda");
    else if (type === "boss") {
      const bossName = currentNode.bossName || "Il Broker";
      const min = BOSS_MIN_MONEY[bossName];
      const money = fmtMoney(player.money);
      const BOSS_QUOTES = {
        "Il Broker":      "«Torna quando avrai qualcosa da perdere.»",
        "Il Romanaccio":  `«Aho, co' meno de €${min} manco te risponno.»`,
        "Il Napoletano":  `«Guagliò, cu' meno 'e €${min} nun te parlo proprio.»`,
        "Il Drago d'Oro": "«Il Drago non riceve i poveri.»",
      };
      const entry = min !== undefined && { min, quote: BOSS_QUOTES[bossName] };
      const extraHp = mode === "scoperto" ? brokerOffer(bossName, player.money) : 0;
      if (entry && player.money < entry.min && !extraHp) {
        addLog(`👑 ${bossName}: ${entry.quote}`, C.red);
        addLog(`Il boss ti rimanda all'inizio della mappa: servono €${entry.min}.`, C.orange);
        unlockAchievement("broke");
        const shortfall = fmtMoney(entry.min - player.money);
        // Modal esplicativo — prima di sbattere il giocatore a inizio mappa
        if (setItemFoundModal) {
          setItemFoundModal({
            emoji: "🚫",
            name: `${bossName} ti caccia via`,
            desc: `${entry.quote}\nHai €${money}, ne servono €${entry.min}: ti mancano €${shortfall}.\nTorni all'inizio della mappa. Soldi e biglietti li tieni.`,
            subtitle: "Non si entra",
            buttonLabel: "Torno più ricco",
          });
        }
        setCurrentRow(0);
        setVisitedNodes([]);
        setCurrentNode(null);
        setScreen("map");
        return;
      }
      if(player.pledge)addLog(player.pledge.relic.name+" resta in vetrina. Hai perso il pegno.",C.orange);
      updatePlayer(enterBoss);
      // bossDebt (cedola Prestito del Broker): penale al Bioma 0 boss
      if (player.bossDebt && currentBiome === 0) {
        const debt = player.bossDebt;
        updatePlayer(p => ({...p, money: Math.max(0, p.money - debt), bossDebt: 0}));
        addLog(`Il Broker si riprende il prestito: −€${debt}.`, C.red);
      }
      // Riscossione prestito Broker
      if (player.brokerLoan) {
        const loan = player.brokerLoan;
        if (player.money >= loan) {
          updatePlayer(p => ({...p, money: p.money - loan, brokerLoan: 0}));
          addLog(`Il Broker si riprende il prestito: −€${loan}.`, C.red);
        } else {
          // Non hai abbastanza — ti prende un'unghia
          updatePlayer(p => {
            const nails = [...p.nails];
            const alive = nails.findIndex(n => n.state !== "morta");
            if (alive >= 0) nails[alive] = {...nails[alive], state: "morta"};
            return {...p, money: 0, brokerLoan: 0, nails};
          });
          addLog("Non hai i soldi del prestito: il Broker prende tutto e un'unghia.", C.red);
        }
      }
      AudioEngine.bossEntrance();
      if (extraHp) addLog(`Ingresso in scoperto. Il Broker parte con ${extraHp} vita in più.`, C.orange);
      setCombatEnemy({ name: bossName, isBoss: true, extraHp });
      setScreen("combat");
    }
    else {
      if (!currentNode.secret && ["mendicante","guantaio","sacerdote","streamer"].includes(type)) {
        updatePlayer(p => ({...p, npcVisits:{...p.npcVisits, [type]:(p.npcVisits?.[type] || 0)+1}}));
      }
      setScreen("event");
    }
  };

  // ─── PRE-SCRATCH (gratta prima del nodo) ───────────────────
  const handlePreScratch = () => {
    if (player.scratchCards.length === 0) {
      addLog("Non hai biglietti da grattare.", C.red);
      return;
    }
    setCardSelectMode(true);
    setReturnScreen("preScratch");
    setScreen("selectCard");
  };

  const handleSelectCard = (idx, source, sponsored = false) => {
    const gift = sponsored && source === "streamerMap" && currentNode?.type === "streamer"
      && idx === 0 && !player.scratchCards.length;
    let card = gift ? {...generateCard("portaFortuna", effectiveFortune), owned:true, paid:0} : player.scratchCards[idx];
    if (!card) return;
    // ── SPRINT 3: alcune carte richiedono un grattatore per essere grattate ──
    // (es. Lavoro — cartone industriale, ci vuole l'attrezzo)
    if (card?.requiresGrattatore && !player.equippedGrattatore) {
      addLog(`${card.name}: serve un grattatore in mano.`, C.red);
      return;
    }
    // Grattatori da combattimento (Fascia da Polso, Coltello, Guanti): sul
    // grattino non grattano, la grattata non parte e non si spende nessun uso.
    // I tavoli speciali applicano solo gli attrezzi compatibili.
    const blocked = !MINIGAMES[card?.mechanic] && combatOnlyScratchBlock(player.equippedGrattatore);
    if (blocked) {
      addLog(`${blocked}: funziona solo in combattimento.`, C.red);
      setItemFoundModal({
        emoji: "🚫", name: blocked,
        desc: "Funziona solo in combattimento.\nMettilo via o prendine un altro per grattare il biglietto.",
        subtitle: "Non qui",
      });
      AudioEngine.error?.();
      return;
    }
    // Nessun biglietto gratuito in tasca se il grattatore impedisce di iniziare.
    if (gift) {
      const offered = card;
      updatePlayer(p => ({...p, scratchCards:[offered]}));
    }
    setSelectedCardIdx(idx);
    if (source === "streamerMap") {
      setReturnScreen(source);
      addLog(`In diretta: gratti "${card.name}" davanti a tutti.`, C.magenta);
    } else setPreScratchCount(c => c + 1);
    // returnScreen è già stato impostato dal chiamante (handlePreScratch → "preScratch",
    // handleShopScratch → "shop"). Non sovrascriverlo qui.

    // Labirinto, Gratta & Combina e Mappa del Tesoro hanno una schermata loro e
    // NON passano da scratchingCard: quello apre il grattino a tutto schermo, che
    // copriva il minigioco e, con matchNeeded 0, vinceva alla prima cella.
    const minigame = MINIGAMES[card.mechanic];
    if (minigame) {
      beginMinigame(card);
      if (card.mechanic === "labirinto") setLabirintoState({ pos: [0, 0], revealed: new Set(), prize: 0, ...generateLabirintoGrid(true), done: false });
      else if (card.mechanic === "combina") setCombinaState(generateCombinaState());
      else setTesoroState(generateTesoroState());
      updatePlayer(p => {
        const nc = [...p.scratchCards]; nc.splice(idx, 1); return {...p, scratchCards: nc};
      });
      setScreen(minigame);
      return;
    }

    // Impianti a vincita garantita (Anziana: sacra | Macellaio: neonato/marcione/baddie)
    // Se attivi, rigenera la carta come vincente — il moltiplicatore del premio verrà
    // applicato in ScratchCardView (IMPLANT_PRIZE_MULT).
    const activeNail = player.nails[player.activeNail];
    const guaranteedImplants = ["sacra", "neonato", "marcione", "baddie"];
    if (activeNail && guaranteedImplants.includes(activeNail.implant) && (activeNail.implantUses || 0) > 0 && !card.isWinner && !card.bluffCard && !card.isContrabbando) {
      const rebuilt = { ...generateCard(card.id, effectiveFortune, 0, true), owned: card.owned, paid:card.paid };
      updatePlayer(p => {
        const nc = [...p.scratchCards]; nc[idx] = rebuilt; return { ...p, scratchCards: nc };
      });
      card = rebuilt;
      addLog("Quest'unghia fa vincere il biglietto di sicuro.", C.gold);
    }
    setScratchingCard(card);
    setScreen("scratch");
  };

  const handleRest = (room) => {
    if (player.money < room.cost) return;
    // Floor option: half-heal nails, 50% thief fight
    if (room.isFloor) {
      const sanaIdx = NAIL_ORDER.indexOf("sana");
      updatePlayer(p => {
        const nails = p.nails.map(n => {
          const idx = NAIL_ORDER.indexOf(n.state);
          // Le morte restano morte; Sana, Kawaii e gli stati fuori catena restano
          // com'erano (prima una Kawaii dormendo per terra tornava Sana).
          if (n.state === "morta" || idx < 0 || idx >= sanaIdx) return n;
          // A metà strada verso Sana
          const steps = Math.max(1, Math.floor((sanaIdx - idx) / 2));
          return {...n, state: NAIL_ORDER[Math.min(idx + steps, sanaIdx)], scratchCount: Math.floor(n.scratchCount / 2)};
        });
        return {...p, nails, grattaMania: false, grattaManiaTurns: 0, fever:0, feverProfit:false, maniaOffer:null, counterSign:null};
      });
      addLog("Hai dormito per terra. Le unghie rovinate salgono di 1 stato.", C.dim);
      if (roll(0.5)) {
        addLog("Un ladro ti sveglia: si combatte.", C.red);
        // "Ladro" (non "Ladro Notturno"): deve matchare ENEMY_STATS/ENEMY_COMBAT_POOLS
        // per avere HP e mosse reali invece del fallback generico.
        const thief = { name:"Ladro", isBoss:false, isMiniboss:false, isElite:false };
        setCombatEnemy(thief);
        setScreen("combat");
      } else {
        addLog("Nessuno ti ha disturbato. Un miracolo.", C.green);
        setScreen("map");
      }
      return;
    }
    updatePlayer(p => {
      let nails;
      if (room.kawaii) {
        // Manicure: tutte (anche le morte) almeno Kawaii — Piede e Pollice Verde valgono di più e restano
        nails = p.nails.map(n => ({...n, state: n.state === "morta" ? "kawaii" : healNail(n.state, "kawaii"), scratchCount: 0}));
      } else {
        // Prima le danneggiate, poi con gli slot rimasti le morte
        const damaged = p.nails.filter(isDamagedNail).length;
        let revives = Math.max(0, room.heals - damaged);
        nails = healDamagedNails(p.nails, room.heals).map(n => {
          if (n.state !== "morta") return {...n, scratchCount: 0}; // appena riposate: niente degrado immediato
          if (revives <= 0) return n;
          revives--;
          return {...n, state: "sana", scratchCount: 0};
        });
      }
      return {...p, money: roundMoney(p.money - room.cost), nails, grattaMania: false, grattaManiaTurns: 0, fever:0, feverProfit:false, maniaOffer:null, counterSign:null};
    });

    addLog(`${room.name}: unghie curate.`, C.green);
    if (room.kawaii) addLog("Tutte le unghie sono Kawaii.", C.pink);

    // Bettola thief risk
    if (room.risk === "ladri" && roll(0.25)) {
      addLog("Di notte entra un ladro.", C.red);
      // Santino annulla il furto · Sassolino: 50% di salvare l'oggetto
      if (tokenBlocksNegative?.("furto")) { /* annullato */ }
      else if (tokenTheftMult < 1 && roll(1 - tokenTheftMult)) addLog("Il Sassolino pesa: il ladro scappa a mani vuote.", C.green);
      else if (player.items.length > 0) {
        const stolen = pick(player.items);
        updatePlayer(p => {
          const items = [...p.items];
          const idx = items.indexOf(stolen);
          if (idx >= 0) items.splice(idx, 1);
          return {...p, items};
        });
        addLog(`Ti ha rubato: ${ITEM_DEFS[stolen]?.name || "un oggetto"}.`, C.red);
      }
    }

    // ─── SOGNI ALLA LOCANDA (20% chance) ─────────────────────────
    if (roll(0.2)) {
      setGameStats(s => {
        const newCount = (s.dreamsHad || 0) + 1;
        if (newCount >= 3) unlockAchievement("dreamer");
        return {...s, dreamsHad: newCount};
      });
      const RARE_DREAM_POOL = ["boccaDrago","miliardario","tredici","ruota"];
      const dreams = [
        {
          emoji: "🌙",
          text: "Gratti un biglietto infinito. Sotto ogni casella c'è un'altra casella.",
          effect: "+2 Fortuna per 3 tappe",
          effectColor: C.green,
          onConfirm: () => {
            updatePlayer(p => addFortune(p, 2, 3, "Sogno"));
            addLog("Sogno: +2 Fortuna per 3 tappe.", C.green);
          },
        },
        {
          emoji: "💀",
          text: "Un vecchio ti porge un biglietto già grattato. Sorride, senza denti.",
          effect: "L'unghia in uso scende di 1 stato",
          effectColor: C.red,
          onConfirm: () => {
            updatePlayer(p => {
              const nails = [...p.nails];
              const active = p.activeNail;
              if (nails[active] && nails[active].state !== "morta") {
                nails[active] = degradeNailObj(nails[active], 1);
              }
              return {...p, nails};
            });
            addLog("Sogno: l'unghia in uso scende di 1 stato.", C.red);
          },
        },
        {
          emoji: "👑",
          text: "Il Napoletano ti sussurra il numero vincente. Ti svegli un attimo prima di sentirlo.",
          effect: null,
          onConfirm: () => {
            addLog("Sogno: il Napoletano sapeva il numero. Tu no.", C.magenta);
          },
        },
        {
          emoji: "💰",
          text: "Sogni €50 sotto il materasso. Al risveglio guardi sotto il cuscino.",
          effect: "+€15",
          effectColor: C.gold,
          onConfirm: () => {
            updatePlayer(p => ({...p, money: p.money + 15}));
            addLog("Sogno: €15 sotto il cuscino.", C.gold);
          },
        },
        {
          emoji: "🔮",
          text: "Una strega ti lima le unghie mentre dormi. Ti svegli con le mani calde.",
          effect: "L'unghia in uso sale di 1 stato",
          effectColor: C.cyan,
          onConfirm: () => {
            updatePlayer(p => {
              const nails = [...p.nails];
              const active = p.activeNail;
              if (nails[active] && nails[active].state !== "kawaii") {
                const idx = NAIL_ORDER.indexOf(nails[active].state);
                if (idx >= 0 && idx < NAIL_ORDER.length - 1) {
                  nails[active] = {...nails[active], state: NAIL_ORDER[idx + 1]};
                }
              }
              return {...p, nails};
            });
            addLog("Sogno: l'unghia in uso sale di 1 stato.", C.cyan);
          },
        },
        {
          emoji: "🃏",
          text: "Due ciliegie e un limone. Due ciliegie e un limone. Due ciliegie e un limone.",
          effect: "−1 Fortuna",
          effectColor: C.red,
          onConfirm: () => {
            updatePlayer(loseFortunePoint);
            addLog("Sogno: −1 Fortuna.", C.red);
          },
        },
        {
          emoji: "🌊",
          text: "Un tabaccaio del futuro ti mostra biglietti che non esistono ancora. Uno ti resta in tasca.",
          effect: "+1 biglietto raro",
          effectColor: C.magenta,
          onConfirm: () => {
            const rareType = pick(RARE_DREAM_POOL);
            const rareCard = {...generateCard(rareType, 2), owned: true};
            updatePlayer(p => ({...p, scratchCards: [...p.scratchCards, rareCard]}));
            const typeDef = CARD_TYPES.find(t => t.id === rareType);
            addLog(`Sogno: in tasca c'è "${typeDef?.name || rareType}".`, C.magenta);
          },
        },
        {
          emoji: "⚡",
          text: "Gratti alla velocità della luce. Le dita sanno già dove andare.",
          effect: "+2 Fortuna per 1 tappa",
          effectColor: C.gold,
          onConfirm: () => {
            updatePlayer(p => addFortune(p, 2, 1, "Sogno"));
            addLog("Sogno: +2 Fortuna per 1 tappa.", C.gold);
          },
        },
      ];
      const dream = pick(dreams);
      setDreamModal(dream);
    } else {
      setScreen("map");
    }
  };

  // ─── COMBAT HANDLERS ───────────────────────────────────────
  const handleCombatEnd = (result) => {
    if (!result.won && tryRewindCombat?.()) return;
    setCombatEnemy(null);
    // Guanto da BOSS: si sgretola SOLO dopo un boss fight (non dopo miniboss/ladri).
    // Altrimenti resta in inventario/equipaggiato per il vero boss.
    const wasBossFight = currentNode?.type === "boss";
    // Fine fight vera (non riavvolta dal Gettone VHS): la Fascia da Polso si
    // consuma sempre, il Guanto da BOSS dopo il boss. L'avviso (registro +
    // popup) lo dà consumeGrattatore.
    const endFightGrattatori = () => {
      if (wasBossFight && player.guantoBossActive) {
        updatePlayer(p => ({...p, guantoBossActive: false}));
        addLog("Il Guanto da BOSS si rompe. Ha retto fino in fondo.", C.gold);
      }
      const used=result.duelGear;
      if (!used || !grattatoreSpentAtFightEnd({equippedGrattatore:used},{isBoss:wasBossFight}))return;
      if(player.equippedGrattatore?.inventoryIdx===used.inventoryIdx && player.equippedGrattatore.id===used.id){
        consumeGrattatore({ notifyUses: true });
      }else if(player.grattatori[used.inventoryIdx]?.id===used.id){
        updatePlayer(p=>spendCommittedDuelGear(p,used,wasBossFight));
        addLog(grattatoreGoneText(used,player.grattatori[used.inventoryIdx].usesLeft-1),C.orange);
      }
    };
    if (result.won) {
      endFightGrattatori();
      const baseLoot = roundMoney(Math.max(combatFloor(currentNode?.type,currentBiome),result.playerMoney||0));
      setGameStats(s => ({...s, combatsWon: (s.combatsWon || 0) + 1}));
      updatePlayer(p => {
        const nails = healDamagedNails(p.nails, result.nailHeals || 0);
        // WIN: guadagna un'unghia dal nemico (ripristina la prima morta)
        if (result.winNail) {
          const deadIdx = nails.findIndex(n => n.state === "morta");
          if (deadIdx >= 0) {
            nails[deadIdx] = {...nails[deadIdx], state: "sana", scratchCount: 0};
          }
        }
        const eliteMulti = currentNode?.elite ? 2 : 1;
        // Gettone (Fiche Blu −10%, Pellicola +20%…): sopra l'×2 élite, tetti in utils/tokens.js
        const tokenMult = p.tokens ? rewardMultiplier(p.tokens, { elite: !!currentNode?.elite }) : 1;
        const tokens = p.tokens ? markNodeOutcome(p.tokens, true) : p.tokens;
        return {...p, goldStamps:gainStamps(p,currentNode), money: p.money + roundMoney(baseLoot * eliteMulti * tokenMult), nails, tokens};
      });
      addLog(stampLine(player,currentNode),C.gold);
      const eliteLoot = roundMoney(baseLoot * (currentNode?.elite ? 2 : 1));
      const tokenMult = player.tokens ? rewardMultiplier(player.tokens, { elite: !!currentNode?.elite }) : 1;
      const tokenTag = tokenMult !== 1 ? ` [pedina ${tokenMult > 1 ? "+" : "−"}${Math.round(Math.abs(tokenMult - 1) * 100)}%]` : "";
      const finalLoot = roundMoney(eliteLoot * tokenMult);
      if (currentNode?.elite) {
        addLog(`Élite: il bottino vale il doppio, €${fmtMoney(eliteLoot)}.`, C.orange);
      }
      addLog(finalLoot > 0 ? `Hai vinto lo scontro: +€${fmtMoney(finalLoot)}.${tokenTag}` : "Hai vinto lo scontro, ma senza bottino.", C.green);
      if (result.winNail && player.nails.some(n => n.state === "morta")) addLog("Un'unghia morta torna Sana.", C.green);
      if (result.nailHeals > 0) addLog(`Unghie curate nello scontro: ${result.nailHeals}.`, C.green);
      // Boss defeated? Drop reliquia casuale.
      // foundRelic resta accessibile più sotto: prima il popup della reliquia
      // partiva con 500ms di ritardo (setTimeout) mentre quello di "bioma
      // sbloccato" scattava subito, nello stesso identico slot di popup —
      // quello della reliquia arrivava dopo e lo sovrascriveva prima che si
      // riuscisse a leggerlo. Ora, quando capitano insieme (boss + reliquia +
      // nuovo bioma), li uniamo in un solo popup invece di farli gareggiare.
      let foundRelic = null;
      if (currentNode?.type === "boss" || (currentNode?.type === "miniboss" && roll(0.25))) {
        const relicDef = pickNewRelic(player);
        if (relicDef) {
          updatePlayer(p => ({...p, relics: [...(p.relics || []), relicDef]}));
          discoverRelic(relicDef.id);  // collezione meta
          foundRelic = relicDef;
          addLog(`Reliquia: ${relicDef.name}. ${relicDef.desc}`, C.gold);
          // Miniboss: nessun bioma da sbloccare dopo, quindi il popup della
          // reliquia resta da solo — lo mostriamo subito, non c'è più nulla
          // che possa sovrascriverlo.
          if (currentNode?.type !== "boss") {
            setItemFoundModal({ emoji: relicDef.emoji, name: relicDef.name, assetId: `item-${relicDef.id}`, desc: `${relicDef.desc}\nVale per tutta la partita.`, subtitle: "Reliquia", rarity: relicDef.rarity });
          }
        }
      }
      // Boss defeated? Advance biome or victory
      if (currentNode?.type === "boss") {
        const reward = player.tokens && onBossDefeated(player.tokens, { biome:currentBiome });
        const tokenLines = [];
        if (reward) {
          const { state, opened, upgrade } = reward;
          // Conserva l'esito dello scontro già registrato negli altri aggiornamenti.
          updatePlayer(p => ({...p, tokens:{...p.tokens, pouchSize:state.pouchSize, pouch:state.pouch, equipped:state.equipped}}));
          if (upgrade) addLog(`Portapedine trovato! Da ${upgrade.from} a ${upgrade.to} posti.`, C.gold);
          if (opened) {
            addLog(`La Sorpresina si apre: dentro c'è ${TOKENS[opened].name}.`, C.gold);
            tokenLines.push(`La Sorpresina si apre: ${TOKENS[opened].name}.`);
          }
          if (currentBiome < BIOMES.length - 1) {
            if (needsCompensation(state, currentBiome) && offerCompensation?.(state)) {
              tokenLines.push("Scegli una delle due pedine lasciate dal boss.");
            } else if (roll(0.3) && offerBossBag?.(state)) {
              tokenLines.push("Scegli una delle due pedine nella valigetta del boss.");
            }
          }
        }
        const nextBiome = currentBiome + 1;
        // Il Vizio del boss finale si sceglie per la prossima partita.
        const viceOffers=drawVices(nextBiome < BIOMES.length ? player : {});
        updatePlayer(p=>resetSeries({...p,viceOffers}));
        if (nextBiome < BIOMES.length) {
          // Advance to next biome
          setCurrentBiome(nextBiome);
          setMap(makeMap(nextBiome));
          // Biglia del Bambino: con 5+ biglietti ne perdi uno entrando nel bioma
          if (player.tokens && onEnterBiome(player.tokens, { ticketCount: player.scratchCards.length }).loseRandomTicket) {
            updatePlayer(p => {
              const nc = [...p.scratchCards]; nc.splice(Math.floor(Math.random() * nc.length), 1);
              return {...p, scratchCards: nc};
            });
            addLog("Biglia del Bambino: perdi un biglietto.", C.red);
          }
          setCurrentRow(0);
          setVisitedNodes([]);
          addLog(`Benvenuto a ${BIOMES[nextBiome].name}.`, BIOMES[nextBiome].color);
          // Applica modificatore globale del bioma (BIOME_MODIFIERS)
          const mod = BIOME_MODIFIERS[nextBiome];
          if (mod) {
            addLog(mod.desc, BIOMES[nextBiome].color);
            if (mod.startFortune) {
              updatePlayer(p => addFortune(p, mod.startFortune, mod.startFortuneTurns || 3, "Quartiere"));
            }
          }
          if (nextBiome === 3) {
            AudioEngine.china();
              }
          setItemFoundModal({
            emoji: foundRelic ? foundRelic.emoji : "🌍",
            name: BIOMES[nextBiome].name,
            pouchReward: reward?.upgrade,
            // Un solo avviso: quartiere nuovo, reliquia e pedine insieme.
            desc: [
              BIOMES[nextBiome].desc,
              BIOME_MODIFIERS[nextBiome]?.desc,
              `Boss: ${BIOMES[nextBiome].boss}. Vuole vedere almeno €${BOSS_MIN_MONEY[BIOMES[nextBiome].boss]}.`,
              foundRelic && `Reliquia trovata: ${foundRelic.name}. ${foundRelic.desc}`,
              ...tokenLines,
            ].filter(Boolean).join("\n"),
            subtitle: `Quartiere ${nextBiome + 1} di ${BIOMES.length}`,
            buttonLabel: reward?.upgrade ? "Prendi il portapedine" : "Entra",
          });
          setScreen("map");
        } else {
          // Vittoria finale: se una reliquia è appena stata trovata sull'ultimo
          // boss, mostrala prima della schermata di vittoria — prima veniva
          // messa in coda con 500ms di ritardo e rischiava di sparire dietro
          // il cambio schermo, ora è sincrona e precede la transizione.
          if (foundRelic) {
            setItemFoundModal({ emoji: foundRelic.emoji, name: foundRelic.name, assetId: `item-${foundRelic.id}`, desc: "Aggiunta alla collezione. Il suo effetto vale solo nelle partite in cui la trovi prima del finale.", subtitle: "Ultima reliquia", rarity: foundRelic.rarity });
          }
          // Victory! unlock achievements
          unlockAchievement("first_win");
          // Intoccabile: nessuna unghia morta a fine run
          if (player.nails.every(n => n.state !== "morta")) unlockAchievement("untouchable");
          // Il Broker offre 3 cedole per la prossima run (la schermata esisteva
          // ma non veniva mai aperta: la meta-progressione era irraggiungibile)
          setPendingCedoleOffer(shuffle(CEDOLE.filter(c => c.id !== activeCedola)).slice(0, 3));
          setScreen("cedole");
        }
        return;
      }
    } else {
      endFightGrattatori();
      // Apply damage and money loss in one update to avoid stale state
      updatePlayer(p => {
        if (p.tokens) p = {...p, tokens: markNodeOutcome(p.tokens, false)};
        const nails = [...p.nails];
        if (result.nailDamage > 0) {
          for (let d = 0; d < result.nailDamage; d++) {
            const alive = nails.findIndex(n => n.state !== "morta");
            if (alive >= 0) nails[alive] = degradeNailObj(nails[alive], 2);
          }
        }
        // LOSE: perdi un'unghia aggiuntiva (la migliore → morta)
        if (result.loseNail) {
          const aliveIdx = nails.findIndex(n => n.state !== "morta");
          if (aliveIdx >= 0) nails[aliveIdx] = {...nails[aliveIdx], state: "morta", scratchCount: 0};
        }

        // Boss kills you
        if (currentNode?.type === "boss") {
          return {...p, nails};
        }

        // Se hai meno di €10, il nemico prende un'unghia extra come "interessi"
        if (p.money < 10) {
          const poorIdx = nails.findIndex(n => n.state !== "morta");
          if (poorIdx >= 0) nails[poorIdx] = {...nails[poorIdx], state: "morta", scratchCount: 0};
        }
        // Lose some money
        const moneyLost = Math.min(p.money, Math.abs(result.moneyGained || 10));
        return {...p, nails, money: Math.max(0, p.money - moneyLost)};
      });

      setGameStats(s => ({...s, combatsLost: (s.combatsLost || 0) + 1}));
      // screenShake is set through setScreenShake passed as dep
      if (result.nailDamage > 0) addLog("Lo scontro ti ha rovinato le unghie.", C.red);
      addLog("Hai perso lo scontro: un'unghia muore.", C.red);
      if (player.money < 10) addLog("Avevi meno di €10: muore un'altra unghia.", C.red);

      if (currentNode?.type === "boss") {
        setScreen("gameOver");
        return;
      }

      addLog("E ti prendono anche un po' di soldi.", C.red);
    }

    // Check alive from fresh state
    setPlayer(p => {
      if (!isAlive(p.nails)) {
        setScreen("gameOver");
      } else {
        setScreen("map");
      }
      return p;
    });
  };

  return {
    dreamModal, setDreamModal,
    selectNode, enterNode, handlePreScratch, handleSelectCard, handleRest, handleCombatEnd,
  };
}
