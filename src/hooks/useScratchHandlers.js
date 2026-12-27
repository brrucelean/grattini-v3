import {finishMania,resetFever,maniaHits} from "../utils/mania.js";
import {ticketExtras,creditExtras,tickSmoke,smokeNote} from "../utils/ticketExtras.js";
import {redeemGold} from "../utils/gold.js";
import { useState } from "react";
import { C, MAX_ITEMS } from "../data/theme.js";
import { CARD_BALANCE } from "../data/cards.js";
import { ticketSettlement } from "../utils/ticketPlay.js";
import { fmtMoney, roundMoney } from "../utils/money.js";
import { degradeNailObj, healAliveNails } from "../utils/nail.js";
import { rng, roll } from "../utils/random.js";
import { AudioEngine } from "../audio.js";
import { generateMap } from "../utils/map.js";
import { onScratchWin } from "../utils/tokens.js";
import { COMBAT_ONLY_EFFECTS } from "../utils/grattatore.js";
import { recordTicket, ticketHistory } from "../utils/runLedger.js";
import { STORAGE_KEYS, getStoredNumber, setStoredNumber } from "../utils/storage.js";

// Impianti a usi limitati: stato dell'unghia quando gli usi finiscono.
// Anziana (sacra) torna Sana; Macellaio e Chirurgo (slot fissi) muoiono.
const IMPLANT_ON_EXHAUST = {
  sacra: "sana",
  neonato: "morta", marcione: "morta", baddie: "morta",
  plastica: "morta", ferro: "morta", oro: "morta",
};

// Funzioni semplici e non useCallback: con le dipendenze incomplete di prima
// handleScratchDone leggeva il `player` di inizio grattata (grattatore cambiato
// dalla fiancata, unghia attiva morta nel frattempo...). Nessun consumatore è
// memoizzato, quindi ricrearle a ogni render non costa nulla.
export function useScratchHandlers({
  player, scratchingCard, returnScreen, currentNode, currentRow, currentBiome,
  updatePlayer, addLog, triggerNpcComment, consumeGrattatore, unlockAchievement,
  setGameStats, setScratchingCard, setReturnScreen, setCardSelectMode, setSelectedCardIdx,
  setScreen, setIntroCardsLeft, setIntroPrizes, setItemFoundModal,
  setMap, setCurrentRow, setVisitedNodes, setCurrentNode, setCurrentBiome,
  setPlayer, isAlive, makeMap = generateMap, giftFromNpc,
}) {
  // { prize, returnTo }: returnTo è la schermata da cui si stava grattando.
  // Prima il Doppio o Nulla azzerava returnScreen e, rifiutando o giocando,
  // da una grattata nel Tabaccaio si finiva sull'anteprima del nodo.
  const [doppioONulla, setDoppioONulla] = useState(null);

  const goBack = (returnTo) => {
    setCardSelectMode(false);
    setSelectedCardIdx(null);
    if (returnTo === "shop") setScreen("shop");               // grattata dentro al Tabaccaio
    else if (returnTo === "streamerMap") setScreen("map");    // nodo streamer consumato
    else if (currentNode) setScreen("preScratch");
    else setScreen("map");
  };

  const recordScratch = (won, amount = 0) => {
    setGameStats(s => recordTicket(s, won, amount));
    const total = getStoredNumber(STORAGE_KEYS.totalScratches, 0) + 1;
    setStoredNumber(STORAGE_KEYS.totalScratches, total);
    if (total >= 50) unlockAchievement("scratcher");
  };

  const handleScratchDone = (result) => {
    const card = scratchingCard;
    const grattatore = player?.equippedGrattatore;
    const isIntro = returnScreen === "introScratch";
    const isStreamerLive = returnScreen === "streamerMap";

    // ─── SPRINT 4: BLUFF DEL SPACCIATORE ─────────────────────────
    // Il "vincente garantito" venduto dallo spacciatore ha 40% di chance
    // di rivelarsi una fregatura: premio azzerato + danno unghia.
    if (card?.bluffCard && result.win && result.prize > 0 && (result.bluffFailed ?? roll(0.40))) {
      result = { ...result, win: false, prize: 0, applyNailMalus: true, malusAmount: 1 };
      addLog("Il «vincente garantito» era taroccato: niente premio.", C.red);
      setItemFoundModal({
        portrait: "spacciatore", name: "Era taroccato",
        desc: "I simboli si cancellano sotto le dita.\nNiente premio, e l'unghia peggiora di 1 stato.",
        subtitle: "Truffato",
        buttonLabel: "Bastardo",
      });
    }
    const won = result.win && result.prize > 0;
    const settlement = ticketSettlement(won ? result.prize : 0, card?.id, {player, currentBiome, returnScreen, paid:card?.paid});
    const creditedPrize = settlement.total;
    recordScratch(won);

    if(smokeNote(player)) addLog(smokeNote(player),C.orange);
    updatePlayer(tickSmoke);

    // ─── IMPIANTI A USI LIMITATI ─────────────────────────────────
    // Si consuma l'impianto dell'unghia attiva, la stessa il cui moltiplicatore
    // ha pagato il premio. Se l'unghia è morta, l'impianto è andato con lei:
    // consumarlo avrebbe fatto risorgere "sana" un'unghia morta con la Sacra.
    const usedNail = player?.nails?.[player.activeNail ?? 0];
    if (usedNail && usedNail.state !== "morta" && IMPLANT_ON_EXHAUST[usedNail.implant] && usedNail.implantUses > 0) {
      const implant = usedNail.implant;
      if (usedNail.implantUses <= 1) {
        addLog(
          implant === "sacra" ? "L'Unghia Sacra si è consumata e torna Sana."
            : "L'unghia finta ha finito gli usi: è morta.",
          implant === "sacra" ? C.gold : C.red
        );
      }
      updatePlayer(p => {
        const active = p.activeNail ?? 0;
        const nail = p.nails[active];
        if (!nail || nail.state === "morta" || nail.implant !== implant || !(nail.implantUses > 0)) return p;
        const nails = [...p.nails];
        const uses = nail.implantUses - 1;
        nails[active] = uses > 0
          ? {...nail, implantUses: uses}
          : {...nail, implant: null, implantUses: 0, state: IMPLANT_ON_EXHAUST[implant], scratchCount: 0};
        let activeNail = active;
        if (nails[active].state === "morta") {
          const next = nails.findIndex((x, i) => i !== active && x.state !== "morta");
          if (next >= 0) activeNail = next;
        }
        return {...p, nails, activeNail};
      });
    }

    // ─── ESITO ───────────────────────────────────────────────────
    // Moneta Cinese: vincita x5 (in ScratchCardView) + teletrasporto in Cina
    const teleport = won && grattatore?.effect === "x5teleport" && currentBiome !== 3;
    let credited = false;
    if (isIntro) {
      // Biglietti di Nonno Carmelo: il premio si sceglie alla fine, non si incassa ora
      const prizeAmt = won ? result.prize : 0;
      setIntroPrizes(prev => {
        // Defensive: if this exact card object was already recorded, skip (double-fire of onDone).
        if (prev.some(p => p._cardRef === card)) return prev;
        return [...prev, { prize: prizeAmt, cardName: card?.name || "Biglietto", toolName:grattatore?.name, _cardRef: card }];
      });
      const nm = card?.name || "Il biglietto";
      const stamp = grattatore ? nm+" · "+grattatore.name : nm+" · Unghia";
      if (prizeAmt > 0) { addLog(`${stamp} · Premio €${fmtMoney(prizeAmt)}.`, C.gold); triggerNpcComment(prizeAmt >= 5 ? "win_big" : "win_small", `${nm}: €${fmtMoney(prizeAmt)}!`); }
      else { addLog(stamp+" · Nessun premio.", C.dim); triggerNpcComment("lose", `${nm}: niente.`); }
    } else if (card?.isContrabbando) {
      // Contrabbando: "vince" sempre ma il premio è... schiaffi!
      const schiaffi = Math.round(100 + rng() * 900); // 100-1000 schiaffi
      setItemFoundModal({
        emoji: "👋", name: `Hai vinto ${schiaffi} schiaffi`,
        desc: "In euro fa €0. E l'unghia peggiora di 1 stato.\nDa qualche parte lo spacciatore sta ridendo.",
        subtitle: "Truffato"
      });
      addLog(`Contrabbando: hai vinto ${schiaffi} schiaffi e €0.`, C.red);
      // Danno unghia per lo shock
      updatePlayer(p => {
        const nails = [...p.nails];
        nails[p.activeNail] = degradeNailObj(nails[p.activeNail]);
        return {...p, nails, consecutiveWins: 0};
      });
    } else if (won) {
      credited = true;
      // Stessa sequenza del biglietto: separa unghia, impianto e Maneki.
      for (const {label,from,to} of result.localSteps || []) {
        const gain=to>from;
        addLog(label+" "+(gain?"+":"−")+"€"+fmtMoney(Math.abs(to-from))+".",gain?C.gold:C.orange);
      }
      const hasClipVirale = player?.clipViraleActive;
      const {streamerMultiplied, streakBonus, steps} = settlement;
      for (const {label,delta} of steps) {
        if (label === "Diretta" || label === "Clip Virale" || label === "Serie") continue;
        addLog(`${label} ${delta>0 ? "+" : "−"}€${fmtMoney(Math.abs(delta))}.`, delta>0 ? C.gold : C.orange);
      }
      if (isStreamerLive) {
        addLog(`In diretta vale di più: da €${fmtMoney(result.prize)} a €${fmtMoney(streamerMultiplied)}.`, C.gold);
        // Aggiungi clipVirale item (moltiplicatore x2 prossima vincita) se c'è spazio
        updatePlayer(p => p.items.length >= MAX_ITEMS ? p : ({...p, items: [...p.items, "clipVirale"]}));
        // Sprint 4: followers aumentano su vincita live → donazioni dinamiche in combat
        const newFollowers = result.prize >= 20 ? 2 : 1;
        updatePlayer(p => ({...p, streamerFollowers: (p.streamerFollowers || 0) + newFollowers}));
        addLog(`${newFollowers === 1 ? "Un nuovo follower" : "2 nuovi follower"} per te.`, C.cyan);
        // Streamer: la chat ti regala un gettone VHS (una volta per quartiere)
        if (giftFromNpc?.("streamer")) addLog("La chat ti regala il Gettone VHS.", C.magenta);
        setItemFoundModal({ emoji:"🎬", name:"Clip Virale", desc:"La trovi nello zaino, se c'è posto. Usala: la vincita dopo vale il doppio.", subtitle:"Sei virale" });
      }
      if (hasClipVirale) {
        updatePlayer(p => ({...p, clipViraleActive: false}));
        addLog(`Clip Virale: da €${fmtMoney(streamerMultiplied)} a €${streamerMultiplied * 2}.`, C.gold);
        setItemFoundModal({ emoji:"🎬", name:`€${fmtMoney(creditedPrize)}!`, desc:`La clip raddoppia la vincita: era €${fmtMoney(streamerMultiplied)}.`, subtitle:"Clip Virale" });
      }
      updatePlayer(p => {
        const newConsec = settlement.nextWins;
        p = redeemGold(p,creditedPrize);
        const finalPrize = creditedPrize;
        const newMoney = roundMoney(p.money + finalPrize);
        // Gettone Aura: una bella vincita accende l'aura (+1 Fortuna per 2 nodi)
        if (p.tokens) p = {...p, tokens: onScratchWin(p.tokens, finalPrize)};
        if (newMoney >= 500) unlockAchievement("rico");
        if (newMoney >= 1000) unlockAchievement("paperone");
        if (streakBonus > 0) addLog(`${newConsec} vincite di fila: premio +${Math.round(streakBonus*100)}%.`, C.gold);
        // lastWonPrize: premio da raddoppiare col Doppio o Nulla
        return {...p, money: newMoney, consecutiveWins: newConsec, lastWonPrize: finalPrize};
      });
      if (teleport) {
        addLog("Moneta Cinese: premio ×5.", C.gold);
        AudioEngine.china();
        setTimeout(() => {
          setMap(makeMap(3));
          setCurrentRow(0);
          setVisitedNodes([]);
          setCurrentNode(null);
          setCurrentBiome(3);
          addLog("Ti ritrovi nel Quartiere Cinese.", "#ff3333");
          setItemFoundModal({ emoji: "🀄", name: "Quartiere Cinese", desc: "La Moneta Cinese ti ha portato fin qui.", subtitle: "Teletrasporto", buttonLabel: "Entra" });
          setScreen("map");
        }, 500);
      }
      // Registra lo stesso importo che entra nel saldo.
      setGameStats(s => ({...s, bestPrize: Math.max(s.bestPrize || 0, creditedPrize)}));
      addLog(`Hai vinto €${fmtMoney(creditedPrize)}.`, C.green);
      triggerNpcComment(creditedPrize >= 10 ? "win_big" : "win_small");
    } else {
      // Penalità streamer: cringe in diretta → -€10 di donazioni perse dalla chat
      const streamerPenalty = isStreamerLive ? 10 : 0;
      updatePlayer(p => ({
        ...p,
        money: roundMoney(Math.max(0, p.money + (result.prize || 0) - streamerPenalty)),
        consecutiveWins: 0,
      }));
      // Il motivo della sconfitta (sballo, STOP, malus, Bullone...) arriva da
      // ScratchCardView: prima veniva scritto e mai mostrato.
      if (result.message) addLog(result.message, C.red);
      if (isStreamerLive) {
        addLog("Figuraccia in diretta: −€10.", C.red);
        // Sprint 4: anche gli hater fanno follower → più donazioni-negative in combat
        updatePlayer(p => ({...p, streamerFollowers: (p.streamerFollowers || 0) + 1}));
        addLog("Un follower in più, ma ti segue per ridere.", C.orange);
      }
      triggerNpcComment("lose");
    }

    // Apply card malus (nail damage type) — scaled by map row
    if (result.applyNailMalus) {
      updatePlayer(p => {
        const nails = [...p.nails];
        // Scale malus by progression: row 0-3: -1, row 4-6: -2, row 7+: -3
        const baseMalus = result.malusAmount || 1;
        const scaledMalus = currentRow <= 3 ? Math.min(baseMalus, 1) : currentRow <= 6 ? Math.min(baseMalus, 2) : baseMalus;
        nails[p.activeNail] = degradeNailObj(nails[p.activeNail], scaledMalus);
        return {...p, nails};
      });
      addLog("Biglietto perso: l'unghia in uso peggiora.", C.red);
    }

    if(!isIntro){
      const wash=grattatore?.effect==="healAll";
      const abandoned=result.abandoned||card?.isContrabbando||card?.bluffCard;
      if(player.grattaMania)addLog("GrattaMania · dito "+(player.activeNail+1)+" · "+maniaHits(player)+(maniaHits(player)===1?" danno":" danni")+" prima delle protezioni.",C.orange);
      updatePlayer(p=>finishMania(p,{profit:creditedPrize>(card?.paid||0),abandoned,wash,target:player.activeNail,receipt:{name:card?.name,prize:credited?creditedPrize:0}},degradeNailObj));
    }

    // Per ultimo, dopo i danni del biglietto. Le unghie morte non ricrescono.
    if (grattatore?.effect === "healAll") {
      updatePlayer(washAfterTicket);
      addLog("Autolavaggio. Unghie vive curate e usura azzerata.", C.cyan);
    }

    // Porta-Chiavi SCRATCH-LITE: si rompe dopo 3 perdite consecutive
    if (grattatore?.effect === "portaChiavi") {
      const losses = won ? 0 : (grattatore.consecutiveLosses || 0) + 1;
      if (losses >= 3) {
        addLog("Il Porta-Chiavi si è rotto: 3 sconfitte di fila.", C.red);
        setItemFoundModal({ emoji: "💥", name: "Porta-Chiavi rotto", desc: "Tre biglietti persi di fila: si è spezzato.", subtitle: "Addio", buttonLabel: "Merda" });
      } else if (losses > 0) {
        addLog(`Porta-Chiavi: ${losses} ${losses === 1 ? "sconfitta" : "sconfitte"} di fila. Alla terza si rompe.`, C.orange);
      }
      updatePlayer(p => {
        if (!p.equippedGrattatore) return p;
        const idx = p.equippedGrattatore.inventoryIdx;
        const grattatori = [...p.grattatori];
        if (losses >= 3) {
          grattatori.splice(idx, 1);
          return {...p, grattatori, equippedGrattatore: null};
        }
        grattatori[idx] = {...grattatori[idx], consecutiveLosses: losses};
        return {...p, grattatori, equippedGrattatore: {...p.equippedGrattatore, consecutiveLosses: losses}};
      });
    }

    // Consume grattatore use (skip for portaChiavi which has its own logic,
    // e i grattatori da combattimento — Guanto da BOSS, Fascia, Coltello, Guanto
    // di Ferro — che sui grattini non grattano: si spendono solo in fight)
    const gEff = grattatore?.effect;
    if (gEff && gEff !== "portaChiavi" && !COMBAT_ONLY_EFFECTS.has(gEff)) consumeGrattatore();

    // Traccia la carta grattata per il Bambino Collezionista (storico)
    if (card && !isIntro) {
      updatePlayer(p => ({...p, grattedCards: [
        ...(p.grattedCards || []), ticketHistory(card, credited ? p.lastWonPrize : 0),
      ]}));
    }

    setScratchingCard(null);

    // Remove card from hand
    updatePlayer(p => {
      const idx = p.scratchCards.findIndex(c => c === card);
      if (idx < 0) return p;
      const newCards = [...p.scratchCards];
      newCards.splice(idx, 1);
      return {...p, scratchCards: newCards};
    });

    const extra=ticketExtras(player,card,creditedPrize,{intro:isIntro,abandoned:result.abandoned,base:result.base});

    if(extra.lines.length){
      updatePlayer(p=>creditExtras(p,extra));
      addLog(extra.lines.join(" · "),extra.refund||extra.stamp?C.gold:C.cyan);
    }

    // Doppio o Nulla dopo una vincita (30%): solo se QUESTA grattata ha
    // accreditato un premio — contrabbando e vincite a €0 rimettevano in gioco
    // un lastWonPrize vecchio — e mai durante il teletrasporto in Cina.
    // Il tiro sta fuori dall'updater: in StrictMode gli updater girano due volte.
    const offerDoppio = credited && !teleport && !isStreamerLive
      && card?.mechanic !== "doppioOnulla" && Math.random() < 0.3;

    // Check alive from fresh state and navigate back
    setTimeout(() => {
      setPlayer(p => {
        if (!isAlive(p.nails)) {
          setScreen("gameOver");
          return p;
        }
        // Si rischia il premio EFFETTIVAMENTE accreditato (p.lastWonPrize, che include
        // clip virale, bonus bioma, streak e cedola), non `result.prize` grezzo.
        if (offerDoppio && (p.lastWonPrize || 0) >= 2) {
          setDoppioONulla({ prize: p.lastWonPrize, returnTo: returnScreen });
          setScreen("doppioONulla");
        } else if (isIntro) {
          setIntroCardsLeft(l => {
            const next = l - 1;
            if (next === 0) setTimeout(() => triggerNpcComment("intro_done"), 400);
            return next;
          });
          setScreen("introScratch");
        } else if (!teleport) {
          goBack(returnScreen);
        }
        setReturnScreen(null);
        return p;
      });
    }, 100);
  };

  // ─── DOPPIO O NULLA ──────────────────────────────────────────
  const handleDoppioDecline = () => {
    addLog("Hai intascato la vincita. Scelta saggia!", C.green);
    const returnTo = doppioONulla?.returnTo;
    setDoppioONulla(null);
    goBack(returnTo);
  };

  // La vista mostra l'esito per 1,4s prima di chiamare onResult: si torna subito
  // indietro (prima c'era un'altra attesa di 1,5s su una schermata vuota).
  const handleDoppioResult = (wonDoppio) => {
    if (!doppioONulla) return;
    const { prize, returnTo } = doppioONulla;
    if (wonDoppio) {
      updatePlayer(p => ({...p, money: roundMoney(p.money + prize)}));
      addLog(`🎰 DOPPIO O NULLA: HAI VINTO! +€${prize}! (totale vincita: €${prize * 2})`, C.gold);
    } else {
      updatePlayer(p => ({...p, money: roundMoney(Math.max(0, p.money - prize))}));
      addLog(`🎰 DOPPIO O NULLA: Hai perso tutto! -€${prize}`, C.red);
    }
    setDoppioONulla(null);
    goBack(returnTo);
  };

  return { doppioONulla, setDoppioONulla, recordScratch, handleScratchDone, handleDoppioDecline, handleDoppioResult };
}


// Su grattini e minigiochi la cura arriva dopo eventuali danni del biglietto.
// Anche se il malus uccide proprio il dito in uso, la prossima presa è valida.
export function washAfterTicket(player){
  const nails=healAliveNails(player.nails);
  const old=player.activeNail;
  const next=nails[old]?.state==="morta"?nails.findIndex(n=>n.state!=="morta"):old;
  return {...resetFever(player),nails,activeNail:next>=0?next:old,
    grattaMania:false,grattaManiaTurns:0,consecutiveWins:0,_grattaManiaOffered:false};
}
