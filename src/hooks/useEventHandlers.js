import { C, MAX_ITEMS } from "../data/theme.js";
import { ITEM_DEFS, MACELLAIO_IMPLANTS, CHIRURGO_OSCURO_IMPLANTS, GRATTATORE_DEFS, makeGrattatore } from "../data/items.js";
import { CARD_TYPES } from "../data/cards.js";
import { degradeNailObj, healNail, healAliveNails, healDamagedNails, isDamagedNail, findWorstNailIdx, findWorstAliveIdx } from "../utils/nail.js";
import { rng, roll, pick } from "../utils/random.js";
import { generateCard } from "../utils/card.js";
import { pickNewRelic } from "../utils/hasRelic.js";
import { AudioEngine } from "../audio.js";
import { TOKEN_RELEASE } from "../data/tokens.js";
import { randomDrop } from "../utils/tokens.js";
import { surgeonPrice } from "../utils/shop.js";

// Toglie UNA copia dell'oggetto: il Cappello si consuma uno alla volta
const withoutOne = (items, itemId) => {
  const idx = items.indexOf(itemId);
  return idx < 0 ? items : [...items.slice(0, idx), ...items.slice(idx + 1)];
};

// Premi del nodo segreto: grattini tier 3 a combinazione, gli unici dove
// "vincente" si vede davvero (il Miliardario ad accumulo può sempre prendere
// uno STOP), e i grattatori più forti del tabaccaio
const SECRET_CARD_IDS = ["puzzle", "boccaDrago", "mahjong"];
const SECRET_GRATTATORI = ["moneta_oro", "plettro", "moneta_argento"];

// Specchio e Zia Carmela riportano a Graffiata le unghie messe peggio
const unghie = (n) => n === 1 ? "1 unghia" : `${n} unghie`;
const isBelowGraffiata = (n) => n.state === "sanguinante" || n.state === "marcia";

export function useEventHandlers({
  player, currentNode, currentBiome = 0, effectiveFortune = 0,
  updatePlayer, addLog, unlockAchievement, showItemFound, discoverRelic,
  setScreen, setCombatEnemy, setGameStats, setCellaProgress,
  setItemFoundModal, setSmokeChoiceModal,
  setScratchingCard, setReturnScreen, grantToken,
  tokenBlocksNegative, tokenTheftMult = 1, giftFromNpc,
}) {
  const handleEventChoice = (action) => {
    // Handle streamer live card selection (action = "streamerLive_N")
    // Apre la vista scratch reale — il bonus "in diretta" (x1.5 + clipVirale / -€10 in cringe)
    // viene applicato in useScratchHandlers quando returnScreen === "streamerMap".
    if (action.startsWith("streamerLive_")) {
      const cardIdx = parseInt(action.replace("streamerLive_", ""), 10);
      const card = player.scratchCards[cardIdx];
      if (!card) { setScreen("map"); return; }
      addLog(`In diretta: gratti "${card.name}" davanti a tutti.`, C.magenta);
      if (setScratchingCard && setReturnScreen) {
        setReturnScreen("streamerMap");
        setScratchingCard(card);
        setScreen("scratch");
      } else {
        // Fallback di sicurezza se i setter non sono collegati
        setScreen("map");
      }
      return;
    }
    switch (action) {
      case "fight": {
        const type = currentNode.type;
        const isMiniboss = type === "miniboss";
        const MINIBOSS_NAMES = ["Enzo il Tabaccaio Rinnegato","Carmela la Grattona","Don Pasquale del Gratta","Mamma Rosaria","Franco il Cinquina"];
        const SFIDANTE_NAMES = ["Gennaro del Bar Sport","Tonino Tre Gratta","Peppe il Fortunello","Salvatore con la Sigaretta","Concetta la Scaltra","Mimmo Sfidante","Il Cognato di Tutti"];
        const LADRO_NAMES = ["il Borseggiatore di Porta Nuova","il Ladro dei Gratta","il Finto Turista","lo Scippatore del Lungomare"];
        // SPECIE = chiave reale per ENEMY_STATS/pool. Ogni tipo di nodo MANTIENE la
        // propria identità: uno spacciatore resta uno Spacciatore, un poliziotto un
        // Poliziotto — niente più trasformazione random in "Sfidante" (es. Mimmo).
        // Il nome-flavor random (displayName) si usa SOLO dove ha senso (ladro/
        // miniboss/sfidante generico), non per spacciatore/poliziotto.
        let species, displayName;
        if (isMiniboss)            { species = "Mini Boss";   displayName = pick(MINIBOSS_NAMES); }
        else if (type === "ladro")       { species = "Ladro";        displayName = pick(LADRO_NAMES); }
        else if (type === "spacciatore") { species = "Spacciatore";  displayName = "Lo Spacciatore"; }
        else if (type === "poliziotto")  { species = "Poliziotto";   displayName = "Il Poliziotto"; }
        else                             { species = "Sfidante";     displayName = pick(SFIDANTE_NAMES); }
        setCombatEnemy({ name: species, displayName, isBoss: false, isMiniboss, isElite: !!currentNode.elite });
        setScreen("combat");
        break;
      }
      case "flee": {
        // Impianto "baddie" (Macellaio): i ladri se ne innamorano, non ti rubano nulla
        const hasBaddie = player.nails?.some(n => n.implant === "baddie" && (n.implantUses || 0) > 0);
        if (hasBaddie) {
          addLog("Il ladro vede l'unghia da Baddie, si innamora e ti lascia passare.", C.magenta);
          setScreen("map");
          break;
        }
        if (roll(0.5)) {
          addLog("Sei scappato dal ladro.", C.green);
          setScreen("map");
        } else if (tokenBlocksNegative?.("furto")) {
          addLog("Il ladro ti prende, ma il Santino ti protegge.", C.green);
          setScreen("map");
        } else if (tokenTheftMult < 1 && roll(1 - tokenTheftMult)) {
          addLog("Il ladro ti prende, ma il Sassolino pesa troppo: molla tutto.", C.green);
          setScreen("map");
        } else {
          addLog("Il ladro ti prende e ti ruba un oggetto.", C.red);
          updatePlayer(p => {
            const items = [...p.items];
            if (items.length > 0) items.splice(Math.floor(rng()*items.length), 1);
            return {...p, items};
          });
          setScreen("map");
        }
        break;
      }
      case "payLadro": {
        updatePlayer(p => ({...p, money: Math.max(0, p.money - 10)}));
        addLog("Paghi €10 al ladro.", C.red);
        setScreen("map");
        break;
      }
      // ── NPC VOLATILI: bribe/fuga per spacciatore e poliziotto arrabbiati ──
      case "bribeSpacciatore": {
        updatePlayer(p => ({...p, money: Math.max(0, p.money - 15)}));
        addLog("Dai €15 allo spacciatore. Si calma.", C.green);
        setScreen("map");
        break;
      }
      case "bribePoliziotto": {
        updatePlayer(p => ({...p, money: Math.max(0, p.money - 25)}));
        addLog("Dai €25 al poliziotto. Chiude un occhio.", C.green);
        setScreen("map");
        break;
      }
      case "fleeAngry": {
        if (roll(0.6)) {
          addLog("Sei scappato dallo spacciatore.", C.green);
          setScreen("map");
        } else {
          addLog("Lo spacciatore ti prende: si combatte.", C.red);
          setCombatEnemy({ name: "Spacciatore", isBoss: false, isMiniboss: false, isElite: false });
          setScreen("combat");
        }
        break;
      }
      case "defyPoliziotto": {
        // Sfida scriptata: rifiuti di pagare/scusarti — 45% il poliziotto lascia
        // perdere (non vuole grane), 55% attacca per davvero.
        if (roll(0.45)) {
          addLog("Il poliziotto non ha voglia di grane e se ne va.", C.green);
          if (giftFromNpc?.("poliziotto")) addLog("Al poliziotto cade una Fiche Blu. Ora è tua.", C.cyan);
          setScreen("map");
        } else {
          addLog("Il poliziotto perde la pazienza: si combatte.", C.red);
          setCombatEnemy({ name: "Poliziotto", isBoss: false, isMiniboss: false, isElite: false });
          setScreen("combat");
        }
        break;
      }
      case "giveItem": {
        updatePlayer(p => {
          const items = [...p.items];
          const removed = items.splice(Math.floor(rng()*items.length), 1);
          addLog(`Hai ceduto: ${ITEM_DEFS[removed[0]]?.name || "un oggetto"}`, C.orange);
          return {...p, items};
        });
        setScreen("map");
        break;
      }
      case "buyHerb": {
        updatePlayer(p => ({...p, money: p.money - 8}));
        setSmokeChoiceModal({ itemType: "sigarettaErba" });
        setScreen("map");
        break;
      }
      case "buyContra": {
        const card = generateCard("portaFortuna", 3);
        card.name = "Contrabbando";
        card.isWinner = true;
        card.maxPrize = 0;
        card.prize = 0;
        card.isContrabbando = true;
        card.owned = true;
        updatePlayer(p => ({...p, money: p.money - 25, scratchCards: [...p.scratchCards, card]}));
        addLog("Hai comprato un biglietto di contrabbando.", C.orange);
        setScreen("map");
        break;
      }
      case "buyFalsoVincente": {
        // Sprint 4 — Bluff: lo spacciatore lo vende come "vincita garantita".
        // Carta generata come vincente (forceWin) ma col flag bluffCard.
        // In handleScratchDone il bluff ha 40% chance di nullificare il premio + danno unghia.
        const card = { ...generateCard("fintoMilionario", 2, 0, true), owned: true, bluffCard: true, name: "\"VINCENTE\" (Contrabbando)" };
        updatePlayer(p => ({
          ...p,
          money: p.money - 15,
          scratchCards: [...p.scratchCards, card],
          bluffsBought: (p.bluffsBought || 0) + 1,
        }));
        addLog("Hai comprato un biglietto «vincente garantito».", C.orange);
        if (giftFromNpc?.("spacciatore")) addLog("Lo spacciatore ti infila in tasca una pedina nera.", C.orange);
        setScreen("map");
        break;
      }
      case "snitchSpacciatore": {
        // Sprint 4 — Snitch: +€30 subito, ma lo spacciatore lo scopre.
        updatePlayer(p => ({...p, money: p.money + 30, snitchedOn: true}));
        addLog("Hai fatto la spia: +€30. Lo spacciatore se la lega al dito.", C.gold);
        setItemFoundModal({
          emoji: "🕵️",
          name: "Hai fatto la spia",
          desc: "Il poliziotto ti dà €30 e niente multa.\nD'ora in poi, se incontri lo spacciatore, ti attacca.",
          subtitle: "+€30",
        });
        setScreen("map");
        break;
      }
      case "implant_plastica":
      case "implant_ferro":
      case "implant_oro": {
        // Costo e slot da CHIRURGO_OSCURO_IMPLANTS (prima scritti a mano: la
        // Plastica costava ancora €10 per 2 slot invece di €6 per 3)
        const impl = CHIRURGO_OSCURO_IMPLANTS.find(x => x.id === action.replace("implant_", ""));
        const implCost = impl ? surgeonPrice(player, impl.cost) : 0; // Dente d'Oro −20%
        if (!impl || player.money < implCost) { setScreen("map"); break; }
        updatePlayer(p => {
          const nails = [...p.nails];
          const worst = findWorstNailIdx(nails);
          nails[worst] = {...nails[worst], state:"sana", implant: impl.id, implantUses: impl.uses, scratchCount:0};
          return {...p, money: p.money - implCost, nails};
        });
        setGameStats(s => { const n = (s._chirurgoUses || 0) + 1; if (n >= 3) unlockAchievement("surgeon"); return {...s, _chirurgoUses: n}; });
        addLog(`${impl.name} al posto dell'unghia peggiore.`, impl.id === "oro" ? C.gold : C.cyan);
        setScreen("map");
        break;
      }
      case "barattoGrat_bottone": {
        updatePlayer(p => {
          const nails = [...p.nails];
          const idx = nails.findIndex(n => n.state !== "morta");
          if (idx >= 0) nails[idx] = {...nails[idx], state: "morta", scratchCount: 0};
          return {...p, nails, grattatori:[...p.grattatori, makeGrattatore("bottone")]};
        });
        addLog("Dai un'unghia al mendicante e prendi il Bottone.", C.cyan);
        {
          const def = GRATTATORE_DEFS["bottone"];
          setItemFoundModal({
            emoji: def.emoji, name: def.name,
            desc: def.desc,
            subtitle: "Pagato con un'unghia",
          });
        }
        setScreen("map"); break;
      }
      // Elemosina al Mendicante: €5 → Tessera VIP (apre la Zona VIP del tabaccaio).
      // Prima la tessera non si otteneva da nessuna parte: la Zona VIP era morta.
      case "elemosinaVIP": {
        if (player.money < 5 || player.hasVIP) { setScreen("map"); break; }
        updatePlayer(p => ({...p, money: Math.max(0, p.money - 5), hasVIP: true}));
        addLog("Il mendicante ti dà la Tessera VIP.", C.gold);
        {
          const def = ITEM_DEFS.tesseraVIP;
          setItemFoundModal({
            emoji: def.emoji, name: def.name,
            desc: "Dal tabaccaio ora trovi Labirinto, Gratta & Combina, Mappa del Tesoro e oggetti rari.",
            subtitle: "Dal mendicante",
          });
        }
        setScreen("map"); break;
      }
      case "buyGrat_bottone":
      case "buyGrat_bullone":
      case "buyGrat_discoRotto": {
        const gratId = action.replace("buyGrat_", "");
        const def = GRATTATORE_DEFS[gratId];
        if (def && player.money >= def.cost) {
          updatePlayer(p => ({...p, money: p.money - def.cost, grattatori: [...p.grattatori, makeGrattatore(gratId)]}));
          addLog(`Comprato: ${def.name}.`, C.cyan);
          setItemFoundModal({
            emoji: def.emoji, name: def.name,
            desc: def.desc,
            subtitle: `Comprato a €${def.cost}`,
          });
        }
        setScreen("map");
        break;
      }
      case "openBag": {
        // G-01: 20% delle volte dentro c'è un gettone (solo quelli già in gioco)
        const tokenDrop = grantToken && player.tokens ? randomDrop(player.tokens, { pool: TOKEN_RELEASE }) : null;
        if (roll(0.15)) {
          addLog("Dallo zaino esce un ladro: si combatte.", C.red);
          setCombatEnemy({ name: "Ladro Nascosto", isBoss: false });
          setScreen("combat");
        } else if (tokenDrop && roll(0.2)) {
          grantToken(tokenDrop, { source: "Trovato nello zaino" });
          setScreen("map");
        } else if (roll(0.4)) {
          const gratId = pick(["bottone","bullone","unghiaFinta"]);
          const def = GRATTATORE_DEFS[gratId];
          updatePlayer(p => ({...p, grattatori: [...p.grattatori, makeGrattatore(gratId)]}));
          addLog(`Nello zaino: ${def.name}.`, C.cyan);
          setItemFoundModal({ emoji: def.emoji, name: def.name, desc: def.desc, subtitle: "Nello zaino", rarity: def.rarity });
          setScreen("map");
        } else {
          const loot = pick(["cerotto","disinfettante","sigaretta","cremaRinforzante"]);
          updatePlayer(p => p.items.length >= MAX_ITEMS ? p : ({...p, items: [...p.items, loot]}));
          addLog(`Nello zaino: ${ITEM_DEFS[loot]?.name}.`, C.green);
          let bonusLine = null;
          if (roll(0.3)) {
            const bonusMoney = Math.round(5 + rng() * 15);
            updatePlayer(p => ({...p, money: p.money + bonusMoney}));
            addLog(`Nello zaino c'erano anche €${bonusMoney}.`, C.gold);
            bonusLine = `E anche €${bonusMoney}.`;
          }
          const lootDef = ITEM_DEFS[loot];
          setItemFoundModal({
            emoji: lootDef.emoji, name: lootDef.name,
            desc: lootDef.desc + (bonusLine ? `\n${bonusLine}` : ""),
            subtitle: "Nello zaino",
            rarity: lootDef.rarity,
          });
          setScreen("map");
        }
        break;
      }
      case "acceptEvent": {
        // ── 8 esiti generici + 1 esito bioma-specifico (peso 30% bioma) ──
        const genericOutcomes = [
          "blessing", "ratto", "specchio", "vortice",
          "carta", "patto", "luna", "scintille",
        ];
        const biomeOutcome = ["rolex", "tassista", "ziaCarmela", "monaco"][currentBiome] || null;
        const outcome = biomeOutcome && roll(0.30) ? biomeOutcome : pick(genericOutcomes);

        if (outcome === "blessing") {
          // ⭐ Benedizione classica
          updatePlayer(p => ({...p, fortune: p.fortune + 2, fortuneTurns: Math.max(p.fortuneTurns, 4)}));
          addLog("Benedizione: +2 Fortuna per 4 tappe.", C.magenta);
          setItemFoundModal({ emoji: "⭐", name: "Una luce calda", desc: "+2 Fortuna per 4 tappe.", subtitle: "Evento" });
        } else if (outcome === "ratto") {
          // 🐀 Ratto Profeta — soldi piccoli ma sicuri + log narrativo
          const tip = Math.round(8 + rng() * 18);
          updatePlayer(p => ({...p, money: p.money + tip}));
          addLog(`Un ratto ti lascia €${tip} e sparisce nel tombino.`, C.gold);
          setItemFoundModal({ emoji: "🐀", name: "Il ratto profeta", desc: `«Tieni, umano.»\nTi lascia €${tip} e torna nel tombino.`, subtitle: "Evento" });
        } else if (outcome === "specchio") {
          // 🪞 Specchio incrinato — cura tutte le unghie peggiori di "graffiata".
          // Il conteggio viene dallo stato attuale: contarle DENTRO l'updater non
          // funziona (gira dopo), e lo specchio finiva sempre nel ramo "niente da curare".
          const healed = player.nails.filter(isBelowGraffiata).length;
          if (healed > 0) {
            updatePlayer(p => ({...p, nails: p.nails.map(n => isBelowGraffiata(n) ? {...n, state: "graffiata"} : n)}));
            addLog(`Specchio: ${unghie(healed)} di nuovo ${healed === 1 ? "Graffiata" : "Graffiate"}.`, C.cyan);
            setItemFoundModal({ emoji: "🪞", name: "Lo specchio incrinato", desc: `Il riflesso si prende il dolore: ${unghie(healed)} di nuovo ${healed === 1 ? "Graffiata" : "Graffiate"}.`, subtitle: "Evento" });
          } else {
            // fallback: niente da curare → piccolo bonus monete
            const fallback = Math.round(10 + rng() * 15);
            updatePlayer(p => ({...p, money: p.money + fallback}));
            addLog(`Lo specchio non ha niente da curare e ti dà €${fallback}.`, C.gold);
            setItemFoundModal({ emoji: "🪞", name: "Lo specchio confuso", desc: `Non trova niente da curare. Per scusarsi ti dà €${fallback}.`, subtitle: "Evento" });
          }
        } else if (outcome === "vortice") {
          // 🌀 Vortice temporale — raddoppia fortuneTurns esistenti, o piccola fortuna se 0
          if (player.fortuneTurns > 0) {
            updatePlayer(p => ({...p, fortuneTurns: p.fortuneTurns * 2}));
            addLog(`Vortice: la Fortuna dura il doppio, ${player.fortuneTurns * 2} tappe.`, C.cyan);
            setItemFoundModal({ emoji: "🌀", name: "Un vortice", desc: `La tua Fortuna dura il doppio: da ${player.fortuneTurns} a ${player.fortuneTurns * 2} tappe.`, subtitle: "Evento" });
          } else {
            updatePlayer(p => ({...p, fortune: p.fortune + 1, fortuneTurns: 6}));
            addLog("Vortice: +1 Fortuna per 6 tappe.", C.cyan);
            setItemFoundModal({ emoji: "🌀", name: "Un vortice", desc: "Il tempo rallenta: +1 Fortuna per 6 tappe.", subtitle: "Evento" });
          }
        } else if (outcome === "carta") {
          // 🎴 Carta fantasma — regala un gratta tier 1-2 gratis
          const candidates = CARD_TYPES.filter(c => c.cost > 0 && c.cost <= 5);
          const chosen = pick(candidates);
          if (chosen) {
            const newCard = {...generateCard(chosen.id, effectiveFortune || 0, 0), owned: true};
            updatePlayer(p => ({...p, scratchCards: [...p.scratchCards, newCard]}));
            addLog(`Una mano nel buio ti regala "${chosen.name}".`, C.magenta);
            setItemFoundModal({ emoji: chosen.emoji || "🎴", name: chosen.name, desc: "Un biglietto gratis da una mano nel buio.", subtitle: "Evento" });
          } else {
            updatePlayer(p => ({...p, money: p.money + 20}));
            addLog("Una mano nel buio ti lascia €20.", C.gold);
          }
        } else if (outcome === "patto") {
          // 💀 Patto col diavolo — €50 ma -1 unghia degradata
          const aliveIdx = player.nails.findIndex(n => n.state !== "morta");
          if (aliveIdx >= 0) {
            updatePlayer(p => {
              const nails = [...p.nails];
              nails[aliveIdx] = degradeNailObj(nails[aliveIdx]);
              return {...p, nails, money: p.money + 50};
            });
            addLog("Patto: +€50, e un'unghia scende di 1 stato.", C.red);
            setItemFoundModal({ emoji: "💀", name: "Un patto", desc: "+€50, ma un'unghia scende di 1 stato.\nNon hai firmato niente. Non serviva.", subtitle: "Evento" });
          } else {
            // fallback se solo morta: solo €
            updatePlayer(p => ({...p, money: p.money + 25}));
            addLog("Patto: le unghie sono già morte, prendi solo €25.", C.gold);
          }
        } else if (outcome === "luna") {
          // 🌙 Benedizione Lunare — +3 Fortuna 8 turni (forte)
          updatePlayer(p => ({...p, fortune: p.fortune + 3, fortuneTurns: Math.max(p.fortuneTurns, 8)}));
          addLog("Luna piena: +3 Fortuna per 8 tappe.", C.magenta);
          setItemFoundModal({ emoji: "🌙", name: "Luna piena", desc: "+3 Fortuna per 8 tappe.", subtitle: "Evento" });
        } else if (outcome === "scintille") {
          // ✨ Esplosione di scintille — +1 uso a TUTTI i grattatori
          if (player.grattatori && player.grattatori.length > 0) {
            updatePlayer(p => ({
              ...p,
              grattatori: p.grattatori.map(g => ({...g, usesLeft: g.usesLeft + 2})),
            }));
            addLog("Scintille: +2 usi a tutti i grattatori.", C.cyan);
            setItemFoundModal({ emoji: "✨", name: "Pioggia di scintille", desc: "+2 usi a tutti i tuoi grattatori.", subtitle: "Evento" });
          } else {
            // fallback se non hai grattatori: piccolo bonus monete
            const tip = Math.round(15 + rng() * 25);
            updatePlayer(p => ({...p, money: p.money + tip}));
            addLog(`Scintille: niente grattatori, prendi €${tip}.`, C.gold);
            setItemFoundModal({ emoji: "✨", name: "Pioggia di scintille", desc: `Non hai grattatori da ricaricare: diventano €${tip}.`, subtitle: "Evento" });
          }
        } else if (outcome === "rolex") {
          // ⌚ Bioma 0 — Il Tipo coi Rolex Falsi (periferia Nord)
          // Ti vende €30 per una stretta di mano. Stretta = grattatore casuale comune.
          const sgrats = ["bottone","bullone","unghiaFinta"];
          const gratId = pick(sgrats);
          const def = GRATTATORE_DEFS[gratId];
          updatePlayer(p => ({...p, money: p.money + 30, grattatori: [...p.grattatori, makeGrattatore(gratId)]}));
          addLog(`Il tipo dei Rolex ti lascia €30 e un grattatore: ${def.name}.`, C.gold);
          setItemFoundModal({ emoji: "⌚", name: "Il tipo coi Rolex falsi", desc: `«Di questi tempi, fratè, solo i falsi sono onesti.»\n+€30 e un grattatore: ${def.name}.`, subtitle: "Evento" });
        } else if (outcome === "tassista") {
          // 🚕 Bioma 1 — Tassista Romano Strozzino (Centro Slot)
          // Doppia faccia: +€40 ma -1 stato unghia attiva (corsa veloce e spericolata)
          updatePlayer(p => {
            const nails = [...p.nails];
            if (nails[p.activeNail].state !== "morta") {
              nails[p.activeNail] = degradeNailObj(nails[p.activeNail]);
            }
            return {...p, nails, money: p.money + 40};
          });
          addLog("Il tassista ti dà €40, ma l'unghia in uso scende di 1 stato.", C.orange);
          setItemFoundModal({ emoji: "🚕", name: "Il tassista strozzino", desc: "«Ma che frena! Tieniti forte!»\n+€40, ma l'unghia in uso scende di 1 stato.", subtitle: "Evento" });
        } else if (outcome === "ziaCarmela") {
          // 🥐 Bioma 2 — Zia Carmela coi Cornetti (Grattanapoli)
          // Cura tutte le unghie peggiori di "graffiata" + €15 in tasca (cornetto rosso fortuna)
          const healed = player.nails.filter(isBelowGraffiata).length;
          updatePlayer(p => ({
            ...p,
            nails: p.nails.map(n => isBelowGraffiata(n) ? {...n, state: "graffiata"} : n),
            money: p.money + 15, fortune: (p.fortune||0) + 1, fortuneTurns: Math.max(p.fortuneTurns||0, 5),
          }));
          addLog(`Zia Carmela: +€15 e +1 Fortuna per 5 tappe${healed > 0 ? `, ${unghie(healed)} ${healed === 1 ? "curata" : "curate"}` : ""}.`, C.gold);
          setItemFoundModal({ emoji: "🥐", name: "Zia Carmela coi cornetti", desc: `«Tie', guagliò, 'o cornetto fa 'o miracolo.»\n+€15 e +1 Fortuna per 5 tappe.${healed > 0 ? `\n${unghie(healed)} di nuovo ${healed === 1 ? "Graffiata" : "Graffiate"}.` : ""}`, subtitle: "Evento" });
        } else if (outcome === "monaco") {
          // 🧘 Bioma 3 — Monaco Shaolin (Quartiere Cinese)
          // Cura unghia attiva + +3 fortuna 6 turni (forte: in linea con il flavor del bioma raro)
          updatePlayer(p => {
            const nails = [...p.nails];
            if (nails[p.activeNail].state !== "morta") {
              nails[p.activeNail] = {...nails[p.activeNail], state: healNail(nails[p.activeNail].state, "sana"), scratchCount: 0};
            }
            return {...p, nails, fortune: (p.fortune||0) + 3, fortuneTurns: Math.max(p.fortuneTurns||0, 6)};
          });
          addLog("Il monaco cura l'unghia in uso: +3 Fortuna per 6 tappe.", C.cyan);
          setItemFoundModal({ emoji: "🧘", name: "Il monaco Shaolin", desc: "«Il dito che gratta è il dito che ascolta.»\nL'unghia in uso torna Sana. +3 Fortuna per 6 tappe.", subtitle: "Evento" });
        }
        setScreen("map"); break;
      }
      // ── NODO SEGRETO 🔮: si apre solo con la Fortuna, un premio a scelta ──
      // Prima era un "Evento Misterioso" qualsiasi: le ricompense uniche
      // promesse dal tooltip della mappa non esistevano.
      case "segreto_reliquia": {
        const relic = pickNewRelic(player);
        if (relic) {
          updatePlayer(p => ({...p, relics: [...(p.relics || []), relic]}));
          discoverRelic(relic.id);
          addLog(`Reliquia: ${relic.name}. ${relic.desc}`, C.gold);
          setItemFoundModal({ emoji: relic.emoji, name: relic.name, assetId: `item-${relic.id}`, desc: `${relic.desc}\nVale per tutta la partita.`, subtitle: "Reliquia", rarity: relic.rarity });
        }
        setScreen("map"); break;
      }
      case "segreto_biglietto": {
        const type = CARD_TYPES.find(t => t.id === pick(SECRET_CARD_IDS));
        const card = {...generateCard(type.id, 0, 0, true), owned: true};
        updatePlayer(p => ({...p, scratchCards: [...p.scratchCards, card]}));
        addLog(`Prendi "${type.name}": vince di sicuro.`, C.gold);
        setItemFoundModal({ emoji: type.emoji, name: type.name, desc: "Questo vince di sicuro.", subtitle: "Dal retrobottega" });
        setScreen("map"); break;
      }
      case "segreto_grattatore": {
        const gratId = pick(SECRET_GRATTATORI);
        const def = GRATTATORE_DEFS[gratId];
        updatePlayer(p => ({...p, grattatori: [...p.grattatori, makeGrattatore(gratId)]}));
        addLog(`Sotto il bancone: ${def.name}.`, C.cyan);
        setItemFoundModal({ emoji: def.emoji, name: def.name, desc: def.desc, subtitle: "Dal retrobottega", rarity: def.rarity });
        setScreen("map"); break;
      }
      case "acceptEventPaid": {
        updatePlayer(p => ({...p, money: p.money - 10, fortune: p.fortune + 2, fortuneTurns: Math.max(p.fortuneTurns || 0, 4)}));
        addLog("Hai pagato: +2 Fortuna per 4 tappe.", C.magenta);
        setItemFoundModal({ emoji: "🔮", name: "Soldi ben spesi", desc: "+2 Fortuna per 4 tappe.", subtitle: "Evento" });
        setScreen("map"); break;
      }
      case "acceptEventNail": {
        updatePlayer(p => {
          const nails = [...p.nails];
          // Si offre prima un'unghia già rovinata, poi una Sana (mai Kawaii/Piede/Pollice Verde)
          const idx = nails.findIndex(isDamagedNail);
          const target = idx >= 0 ? idx : nails.findIndex(n => n.state === "sana");
          if (target >= 0) nails[target] = degradeNailObj(nails[target]);
          return {...p, nails, fortune: p.fortune + 2, fortuneTurns: Math.max(p.fortuneTurns || 0, 5)};
        });
        addLog("+2 Fortuna per 5 tappe, ma un'unghia scende di 1 stato.", C.magenta);
        setItemFoundModal({ emoji: "🩸", name: "Patto di sangue", desc: "+2 Fortuna per 5 tappe.\nUn'unghia scende di 1 stato.", subtitle: "Evento" });
        setScreen("map"); break;
      }
      case "useCappello": {
        updatePlayer(p => ({...p, items: withoutOne(p.items, "cappelloSbirro"), cappelloSbirroWorn: false}));
        addLog("Il poliziotto vede il cappello e ti saluta. Il cappello si consuma.", C.green);
        if (giftFromNpc?.("poliziotto")) addLog("Al poliziotto cade una Fiche Blu. Ora è tua.", C.cyan);
        setScreen("map"); break;
      }
      case "pagaMulta": {
        if (tokenBlocksNegative?.("multa")) { setScreen("map"); break; }
        // Sprint 5: multa doppia se beccato col Giornaletto — e sequestro!
        const busted = !!player.giornalettoRead;
        const amount = busted ? 40 : 20;
        updatePlayer(p => ({
          ...p,
          money: p.money - amount,
          // Sequestra il giornaletto: rimuove flag + rimuove item se ancora in inventario
          giornalettoRead: false,
          items: busted ? p.items.filter(i => i !== "giornalettoPorno") : p.items,
        }));
        if (busted) addLog(`Multa doppia: −€${amount}. Il giornaletto resta a lui.`, C.red);
        else addLog(`Paghi la multa: −€${amount}.`, C.red);
        setScreen("map"); break;
      }
      case "multaNail": {
        if (tokenBlocksNegative?.("multa")) { setScreen("map"); break; }
        updatePlayer(p => {
          const nails = [...p.nails];
          const idx = nails.findIndex(n => n.state !== "morta");
          if (idx >= 0) nails[idx] = {...nails[idx], state: "morta", scratchCount: 0};
          return {...p, nails};
        });
        addLog("Paghi la multa con un'unghia.", C.orange);
        setScreen("map"); break;
      }
      case "manganellata": {
        updatePlayer(p => {
          const nails = [...p.nails];
          for (let dmg = 0; dmg < 2; dmg++) {
            const i = nails.findIndex(n => n.state !== "morta");
            if (i >= 0) nails[i] = degradeNailObj(nails[i]);
          }
          return {...p, nails};
        });
        addLog("Due manganellate: le unghie perdono 2 stati.", C.red);
        setScreen("map"); break;
      }
      case "fintotonto": {
        if (roll(0.20)) {
          addLog("Sei scappato dal poliziotto.", C.green);
          if (giftFromNpc?.("poliziotto")) addLog("Al poliziotto cade una Fiche Blu. Ora è tua.", C.cyan);
          setScreen("map");
        } else {
          addLog("Il poliziotto ti prende: finisci in cella.", C.red);
          setCellaProgress(0);
          setScreen("cella");
        }
        break;
      }
      case "anzianaTocca": {
        updatePlayer(p => ({...p, anzianaVisits: (p.anzianaVisits || 0) + 1}));
        if (roll(0.5)) {
          const ONE_UP = { marcia: "sanguinante", sanguinante: "graffiata" };
          updatePlayer(p => ({
            ...p,
            nails: p.nails.map(n => n.state === "morta" ? n : {...n, state: ONE_UP[n.state] || healNail(n.state, "sana")}),
          }));
          addLog("L'anziana guarisce: tutte le unghie salgono di 1 stato.", C.green);
          showItemFound("👵", "Oggi ha il tocco buono", "Tutte le unghie vive salgono di 1 stato.", "L'anziana");
          if (giftFromNpc?.("anziana")) addLog("L'anziana ti lascia anche una pedina.", C.green);
        } else if (tokenBlocksNegative?.("maledizione")) {
          addLog("L'anziana ti maledice, ma il Santino ti protegge.", C.green);
        } else {
          updatePlayer(p => ({
            ...p,
            nails: p.nails.map((n, i) => i === p.activeNail && n.state !== "morta" ? {...n, state: "marcia"} : n),
          }));
          addLog("L'anziana ti maledice: l'unghia in uso è Marcia.", C.red);
          setItemFoundModal({ emoji:"🩸", name:"Ti ha maledetto", desc:"L'unghia in uso è diventata Marcia: i premi valgono solo il 25%.", subtitle:"L'anziana", buttonLabel:"Mannaggia" });
        }
        break;
      }
      case "anzianaStrappaGelosia": {
        updatePlayer(p => {
          const nails = [...p.nails];
          let ripped = 0;
          for (let i = 0; i < nails.length && ripped < 2; i++) {
            if (nails[i].state !== "morta") { nails[i] = {...nails[i], state: "morta"}; ripped++; }
          }
          return {...p, nails, anzianaVisits: (p.anzianaVisits || 0) + 1};
        });
        addLog("L'anziana è gelosa e ti strappa 2 unghie.", C.red);
        setItemFoundModal({ emoji:"💀", name:"Gelosa marcia", desc:"«Troppo belle per uno come te!»\nTi ha strappato 2 unghie.", subtitle:"L'anziana", buttonLabel:"Ahia" });
        break;
      }
      case "anzianaSacra": {
        // L'Anziana trasforma un dito in Unghia Sacra (1 uso = vincita ×3 garantita).
        // Una sola volta per run (flag anzianaSacraGiven).
        updatePlayer(p => {
          const nails = [...p.nails];
          const active = p.activeNail;
          if (nails[active].state === "morta") {
            // fallback: trova la prima viva
            const alt = nails.findIndex(n => n.state !== "morta");
            if (alt < 0) return p;
            nails[alt] = {...nails[alt], state:"sana", implant:"sacra", implantUses:1, scratchCount:0};
          } else {
            nails[active] = {...nails[active], state:"sana", implant:"sacra", implantUses:1, scratchCount:0};
          }
          return {...p, money: p.money - 40, nails, anzianaSacraGiven: true, anzianaVisits: (p.anzianaVisits || 0) + 1};
        });
        addLog("Unghia Sacra: il prossimo biglietto vince e paga il triplo.", C.gold);
        setItemFoundModal({
          emoji:"✨", name:"Unghia Sacra",
          desc:"Il prossimo biglietto grattato con quest'unghia vince di sicuro e paga il triplo.\nPoi l'unghia torna Sana.",
          subtitle:"L'anziana",
          buttonLabel:"Grazie, nonna",
          rarity:"rarissima",
        });
        break;
      }
      case "anzianaRegala": {
        updatePlayer(p => {
          const nails = [...p.nails];
          const deadIdx = nails.findIndex(n => n.state === "morta");
          if (deadIdx >= 0) nails[deadIdx] = {...nails[deadIdx], state: "graffiata", scratchCount: 0};
          return {...p, nails, anzianaVisits: (p.anzianaVisits || 0) + 1};
        });
        addLog("L'anziana ti regala un'unghia: una morta torna Graffiata.", C.green);
        showItemFound("👵", "L'unghia del marito", "Un'unghia morta torna Graffiata.", "L'anziana");
        break;
      }
      case "dona5": {
        updatePlayer(p => {
          const nails = [...p.nails];
          const active = p.activeNail;
          if (nails[active].state !== "morta") nails[active] = {...nails[active], smalto: (nails[active].smalto || 0) + 3};
          return {...p, money: p.money - 5, fortune: p.fortune + 1, fortuneTurns: Math.max(p.fortuneTurns || 0, 3), nails};
        });
        addLog("+1 Fortuna per 3 tappe. L'unghia in uso ignora 3 danni.", C.magenta);
        showItemFound("⛪", "Una piccola grazia", "+1 Fortuna per 3 tappe.\nL'unghia in uso ignora i prossimi 3 danni.", "Il sacerdote");
        // Una donazione per visita: restando nell'evento si poteva donare
        // all'infinito, accumulando Fortuna e smalto per €5 alla volta.
        setScreen("map"); break;
      }
      case "dona15": {
        updatePlayer(p => {
          const nails = [...p.nails];
          let protected2 = 0;
          for (let i = 0; i < nails.length && protected2 < 2; i++) {
            if (nails[i].state !== "morta" && !(nails[i].smalto > 0)) {
              nails[i] = {...nails[i], smalto: (nails[i].smalto || 0) + 3}; protected2++;
            }
          }
          return {...p, money: p.money - 15, fortune: p.fortune + 2, fortuneTurns: Math.max(p.fortuneTurns || 0, 5), nails};
        });
        addLog("+2 Fortuna per 5 tappe. 2 unghie ignorano 3 danni.", C.magenta);
        showItemFound("⛪", "Una bella grazia", "+2 Fortuna per 5 tappe.\n2 unghie ignorano i prossimi 3 danni.", "Il sacerdote");
        setScreen("map"); break;
      }
      case "dona30": {
        updatePlayer(p => {
          const nails = [...p.nails];
          for (let i = 0; i < nails.length; i++) {
            if (nails[i].state !== "morta") nails[i] = {...nails[i], smalto: (nails[i].smalto || 0) + 3};
          }
          return {...p, money: p.money - 30, fortune: p.fortune + 3, fortuneTurns: Math.max(p.fortuneTurns || 0, 8), nails};
        });
        addLog("+3 Fortuna per 8 tappe. Tutte le unghie ignorano 3 danni.", C.gold);
        showItemFound("⛪", "Grazia divina", "+3 Fortuna per 8 tappe.\nTutte le unghie vive ignorano i prossimi 3 danni.", "Il sacerdote");
        if (giftFromNpc?.("sacerdote")) addLog("Il sacerdote ti dà il Santino Plastificato.", C.magenta);
        setScreen("map"); break;
      }
      case "teVerde": {
        updatePlayer(p => {
          const nails = [...p.nails];
          const worst = findWorstAliveIdx(nails);
          if (nails[worst].state !== "morta") nails[worst] = {...nails[worst], state: healNail(nails[worst].state, "sana")};
          return {...p, money: p.money - 5, fortune: p.fortune + 1, fortuneTurns: Math.max(p.fortuneTurns || 0, 3), nails};
        });
        addLog("Tè verde: un'unghia curata, +1 Fortuna per 3 tappe.", C.green);
        showItemFound("🍵", "Tè verde", "L'unghia peggiore torna Sana.\n+1 Fortuna per 3 tappe.", "Il maestro del tè");
        setScreen("map"); break;
      }
      case "teDrago": {
        updatePlayer(p => ({...p, money: p.money - 15, fortune: p.fortune + 2, fortuneTurns: Math.max(p.fortuneTurns || 0, 5), nails: healDamagedNails(p.nails, 2)}));
        addLog("Tè del drago: 2 unghie curate, +2 Fortuna per 5 tappe.", C.gold);
        showItemFound("🐲", "Tè del drago", "2 unghie tornano Sane.\n+2 Fortuna per 5 tappe.", "Il maestro del tè");
        setScreen("map"); break;
      }
      case "teOro": {
        updatePlayer(p => {
          const nails = healAliveNails(p.nails);
          if (nails[p.activeNail].state !== "morta") {
            nails[p.activeNail] = {...nails[p.activeNail], smalto: (nails[p.activeNail].smalto || 0) + 3};
          }
          return {...p, money: p.money - 40, nails};
        });
        addLog("Tè imperiale: tutte le unghie vive curate.", C.gold);
        showItemFound("👑", "Tè imperiale", "Tutte le unghie vive tornano Sane.\nQuella in uso ignora i prossimi 3 danni.", "Il maestro del tè");
        setScreen("map"); break;
      }
      case "dragoLore": {
        const loreTexts = [
          "Guarda sempre le sue tre mosse prima di grattare. Tieni una Parata per il fuoco.",
          "Il Drago non sputa solo fuoco: ruba anche il bottino. Una Parata al momento giusto ferma tutto.",
          "Arriva con le unghie curate e protette dalla Crema. Durante lo scontro non c'è tempo.",
          "Dal terzo turno va in furia e picchia più forte. Colpisci duro all'inizio.",
        ];
        const lore = loreTexts[Math.floor(Math.random() * loreTexts.length)];
        addLog(`Sul Drago: ${lore}`, "#ff3333");
        showItemFound("🐲", "Come battere il Drago", lore, "Il maestro del tè");
        AudioEngine.china();
        break;
      }
      case "learnAmbidestri": {
        if (player.skills?.includes("ambidestri")) break;
        if (player.money < 200) { addLog("Non hai abbastanza soldi!", C.red); break; }
        updatePlayer(p => ({
          ...p,
          money: p.money - 200,
          skills: [...(p.skills||[]), "ambidestri"],
          nails: [
            ...p.nails,
            ...Array(5).fill(null).map(() => ({ state: "graffiata", scratchCount: 0, implant: null, implantUses: 0 })),
          ],
        }));
        addLog("Doppia Mano: hai 5 unghie in più.", C.magenta);
        addLog("La musica cambia... qualcosa è cambiato in te.", C.cyan);
        setItemFoundModal({ emoji: "🙌", name: "Doppia Mano", desc: "5 unghie in più. Partono Graffiate: la sinistra non è allenata.", subtitle: "Dallo stregone" });
        break;
      }
      case "unghiaPiede": {
        if (player.money < 100) { addLog("Non hai abbastanza soldi!", C.red); break; }
        updatePlayer(p => ({
          ...p,
          money: p.money - 100,
          nails: [...p.nails, { state: "piede", scratchCount: 0, implant: null, implantUses: 0 }],
        }));
        unlockAchievement("piede");
        addLog("Unghia del Piede: paga ×3.", C.gold);
        setItemFoundModal({
          emoji: "🦶", name: "Unghia del Piede",
          desc: "Gialla, spessa, orribile. Paga ×3.\nAl primo danno diventa Graffiata.",
          subtitle: "Dallo stregone"
        });
        break;
      }
      case "bambinoSwap1": {
        const RARE_POOL = ["boccaDrago","miliardario","tredici","ruota"];
        const rareType = pick(RARE_POOL);
        const rareCard = generateCard(rareType, 2);
        updatePlayer(p => {
          const cards = [...p.scratchCards];
          cards.splice(Math.floor(rng() * cards.length), 1);
          cards.push(rareCard);
          return {...p, scratchCards: cards};
        });
        const typeDef = CARD_TYPES.find(t => t.id === rareType);
        addLog(`Il bambino ti dà "${typeDef.name}".`, C.gold);
        setItemFoundModal({ emoji: "🔄", name: typeDef.name, desc: "Un pezzo raro della sua collezione.", subtitle: "Dal bambino" });
        setScreen("map"); break;
      }
      case "bambinoSwap2": {
        const legendCard = generateCard("maledetto", 3);
        legendCard.name = "Edizione Limitata ✨";
        legendCard.prize = legendCard.isWinner ? Math.round(legendCard.prize * 1.5) : 0;
        updatePlayer(p => {
          const cards = [...p.scratchCards];
          cards.splice(Math.floor(rng() * cards.length), 1);
          if (cards.length > 0) cards.splice(Math.floor(rng() * cards.length), 1);
          cards.push(legendCard);
          return {...p, scratchCards: cards};
        });
        addLog("Il bambino ti dà il Maledetto in edizione limitata.", C.gold);
        if (giftFromNpc?.("bambino")) addLog("Il bambino ti regala la sua biglia.", C.cyan);
        setItemFoundModal({ emoji: "✨", name: "Edizione limitata", desc: "Un Maledetto fuori produzione: se vince, paga metà in più.\nMa quando lo gratti, rovina le unghie come gli altri Maledetti.", subtitle: "Dal bambino" });
        setScreen("map"); break;
      }
      case "bambinoBuy": {
        const RARE_POOL2 = ["boccaDrago","miliardario","tredici","ruota"];
        const rareType2 = pick(RARE_POOL2);
        const rareCard2 = {...generateCard(rareType2, 2), owned: true};
        updatePlayer(p => ({...p, money: p.money - 30, scratchCards: [...p.scratchCards, rareCard2]}));
        const typeDef2 = CARD_TYPES.find(t => t.id === rareType2);
        addLog(`Comprato "${typeDef2.name}" dal bambino: −€30.`, C.gold);
        setItemFoundModal({ emoji: "👦", name: typeDef2.name, desc: "«Tanto ce l'ho doppio!»", subtitle: "Dal bambino" });
        setScreen("map"); break;
      }
      case "bambinoVendiTutte": {
        const cards = player.grattedCards || [];
        const TIER_PRICE = { 1:3, 2:10, 3:25, 4:65 };
        let total = 0;
        cards.forEach(c => {
          const base = TIER_PRICE[c.tier] || 3;
          const isTriple = roll(0.1);
          total += (c.isWinner ? base * 2 : base) * (isTriple ? 3 : 1);
        });
        updatePlayer(p => ({...p, money: p.money + total, grattedCards: []}));
        addLog(`Il bambino compra i biglietti usati: +€${total}.`, C.gold);
        setScreen("map"); break;
      }
      case "bambinoVendiUna": {
        const cards2 = player.grattedCards || [];
        if (cards2.length === 0) { setScreen("map"); break; }
        const c2 = cards2[0];
        const TIER_PRICE2 = { 1:3, 2:10, 3:25, 4:65 };
        const base2 = TIER_PRICE2[c2.tier] || 3;
        const isTriple2 = roll(0.1);
        const isWow = isTriple2;
        const price2 = (c2.isWinner ? base2 * 2 : base2) * (isTriple2 ? 3 : 1);
        if (isWow) addLog(`"Questo è rarissimo!" Il bambino paga il triplo: +€${price2}.`, C.gold);
        else addLog(`Il bambino compra "${c2.name}": +€${price2}.`, C.cyan);
        updatePlayer(p => ({...p, money: p.money + price2, grattedCards: p.grattedCards.slice(1)}));
        setScreen("map"); break;
      }
      case "streamerSkip": {
        addLog("Lo streamer ti ha già dimenticato.", C.dim);
        setScreen("map"); break;
      }
      case "macellaio_neonato":
      case "macellaio_marcione":
      case "macellaio_baddie": {
        const implId = action.replace("macellaio_", "");
        const impl0 = MACELLAIO_IMPLANTS.find(x => x.id === implId);
        const impl = impl0 && {...impl0, cost: surgeonPrice(player, impl0.cost)}; // Dente d'Oro −20%
        if (!impl || player.money < impl.cost) { setScreen("map"); break; }
        if (roll(0.25)) {
          updatePlayer(p => {
            const nails = [...p.nails];
            nails[p.activeNail] = {...nails[p.activeNail], state: "morta", scratchCount: 0};
            const nextActive = nails.findIndex((n,i) => i !== p.activeNail && n.state !== "morta");
            return {...p, money: p.money - impl.cost, nails, activeNail: nextActive >= 0 ? nextActive : p.activeNail};
          });
          addLog("Operazione fallita: l'unghia in uso è morta.", C.red);
          setItemFoundModal({ emoji:"💀", name:"Operazione fallita", desc:`L'unghia in uso è morta. I €${impl.cost} se li tiene.`, subtitle:"Il macellaio", buttonLabel:"Ahia" });
        } else {
          updatePlayer(p => {
            const nails = [...p.nails];
            nails[p.activeNail] = {...nails[p.activeNail], state:"sana", implant: implId, implantUses: impl.uses, scratchCount: 0};
            return {...p, money: p.money - impl.cost, nails};
          });
          addLog(`${impl.name} sull'unghia in uso.`, C.cyan);
          setItemFoundModal({ emoji: impl.emoji, name: impl.name, desc: impl.desc, subtitle:"Operazione riuscita", rarity: impl.rarity });
        }
        setScreen("map"); break;
      }
      case "silentBypass": {
        addLog("Passi in silenzio: il ladro non ti sente.", C.cyan);
        setScreen("map"); break;
      }
      case "cappelloVsLadro": {
        updatePlayer(p => ({...p, items: withoutOne(p.items, "cappelloSbirro"), cappelloSbirroWorn: false}));
        addLog("Il cappello li fa scappare. Il cappello si consuma.", C.green);
        setScreen("map"); break;
      }
      case "vecchio_ascolta":
        updatePlayer(p => ({...p, vecchioVisits: (p.vecchioVisits || 0) + 1, fortune: p.fortune + 1, fortuneTurns: p.fortuneTurns + 3}));
        addLog("Il vecchio si chiamava Carmelo. +1 Fortuna per 3 tappe.", C.gold);
        setItemFoundModal({
          emoji: "🧓",
          name: "Ora ha un nome",
          subtitle: "Il vecchio",
          desc: "«Mi chiamavano Carmelo, prima che il gioco si prendesse il mio nome.»\n+1 Fortuna per 3 tappe.",
          buttonLabel: "Ci rivedremo",
        });
        setScreen("map"); break;
      case "vecchio_dono":
        updatePlayer(p => ({...p, vecchioVisits: (p.vecchioVisits || 0) + 1, nails: healDamagedNails(p.nails, 1)}));
        addLog("Il vecchio ti cura un'unghia. «Ricordati di me.»", C.green);
        setScreen("map"); break;
      case "vecchio_lore":
        updatePlayer(p => ({...p, vecchioVisits: (p.vecchioVisits || 0) + 1}));
        addLog("Il vecchio: «Le unghie sono l'ultima cosa che resta di chi eravamo.»", C.gold);
        setScreen("map"); break;
      case "vecchio_luce":
        updatePlayer(p => ({...p, vecchioVisits: 3, nails: healAliveNails(p.nails), fortune: p.fortune + 3, fortuneTurns: p.fortuneTurns + 5}));
        addLog("La luce: tutte le unghie vive sono Sane. +3 Fortuna per 5 tappe.", C.gold);
        if (giftFromNpc?.("vecchio")) addLog("Il vecchio ti lascia il Dado Scheggiato.", C.gold);
        unlockAchievement("vecchio_luce");
        setScreen("map"); break;
      case "buyGuantoBoss": {
        const def = GRATTATORE_DEFS["guantoBoss"];
        if (!def || player.money < 60) { setScreen("map"); break; }
        updatePlayer(p => ({...p, money: p.money - 60, grattatori: [...p.grattatori, makeGrattatore("guantoBoss")]}));
        addLog(`Comprato: ${def.name}.`, C.gold);
        setItemFoundModal({
          emoji: def.emoji, name: def.name,
          desc: `${def.desc}\nImpugnalo prima di entrare dal boss.`,
          subtitle: "Dal guantaio",
        });
        setScreen("map"); break;
      }
      case "barattoGuantoBoss": {
        const def = GRATTATORE_DEFS["guantoBoss"];
        if (!def) { setScreen("map"); break; }
        updatePlayer(p => {
          const nails = [...p.nails];
          const idx = nails.findIndex(n => n.state !== "morta");
          if (idx >= 0) nails[idx] = {...nails[idx], state: "morta", scratchCount: 0};
          return {...p, money: p.money - 20, nails, grattatori: [...p.grattatori, makeGrattatore("guantoBoss")]};
        });
        addLog(`Dai €20 e un'unghia al guantaio: prendi il ${def.name}.`, C.cyan);
        setItemFoundModal({
          emoji: def.emoji, name: def.name,
          desc: `${def.desc}\nImpugnalo prima di entrare dal boss.`,
          subtitle: "Dal guantaio",
        });
        setScreen("map"); break;
      }
      case "vecchio_ombra":
        updatePlayer(p => {
          const nails = [...p.nails];
          const sacrifice = nails.findIndex(n => n.state !== "morta");
          if (sacrifice >= 0) nails[sacrifice] = {...nails[sacrifice], state: "morta"};
          for (let i = 0; i < nails.length; i++) {
            if (nails[i].state !== "morta" && i !== sacrifice) nails[i] = {...nails[i], state: healNail(nails[i].state, "kawaii")};
          }
          return {...p, vecchioVisits: 3, nails, money: p.money + 200};
        });
        addLog("L'ombra: un'unghia muore, le altre sono Kawaii. +€200.", C.magenta);
        if (giftFromNpc?.("vecchio")) addLog("Nell'ombra resta il Dado Scheggiato. Lo prendi.", C.magenta);
        unlockAchievement("vecchio_ombra");
        setScreen("map"); break;

      case "leave":
      default:
        setScreen("map");
        break;
    }
  };

  return { handleEventChoice };
}
