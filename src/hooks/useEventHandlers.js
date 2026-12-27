import { cashFavor, favorHint, favorOffer, keepFavor } from "../utils/npcFavors.js";
import { digitLabel } from "../utils/handSide.js";
import { bless, blessingTargets, priestOffers, sellToCollector, stallFor, stripNails } from "../utils/npcEncounters.js";
import { isToe } from "../utils/wear.js";
import { canRecharge, rechargeTools } from "../utils/grattatore.js";
import { buyHerb } from "../utils/crafting.js";
import { addFortune, doubleFortune, hasFortuneBonus } from "../utils/fortune.js";
import { C, MAX_ITEMS } from "../data/theme.js";
import { ITEM_DEFS, MACELLAIO_IMPLANTS, CHIRURGO_OSCURO_IMPLANTS, GRATTATORE_DEFS, makeGrattatore } from "../data/items.js";
import { CARD_TYPES } from "../data/cards.js";
import { degradeNailObj, applyKawaii, healNail, healAliveNails, healDamagedNails, isDamagedNail, findWorstNailIdx, findWorstAliveIdx } from "../utils/nail.js";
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
  setItemFoundModal, sacrifice,
  handleSelectCard, grantToken,
  tokenBlocksNegative, tokenTheftMult = 1, giftFromNpc,
}) {
  const handleEventChoice = (action, indices) => {
    if(action.startsWith("stall_")){
      if(currentNode.type!=="mendicante")return;
      const offer=stallFor(player).offers.find(o=>"stall_"+o.id===action);
      if(!offer||player.money<offer.price)return;
      const {id,price}=offer,item=ITEM_DEFS[id],def=item||GRATTATORE_DEFS[id];
      if(item&&player.items.length>=MAX_ITEMS)return;
      const receipt=!item&&favorHint(player,"scontrino");
      updatePlayer(p=>{
        const paid={...p,money:p.money-price};
        if(item)return {...paid,items:[...p.items,id]};
        return keepFavor({...paid,grattatori:[...p.grattatori,makeGrattatore(id)]},"scontrino",id);
      });
      addLog(def.name+" nello zaino · €"+price+(receipt?" · "+receipt:""),C.cyan);
      setItemFoundModal({emoji:def.emoji,assetId:"item-"+id,name:def.name,subtitle:"Dal Mendicante · €"+price,
        desc:def.desc+(receipt?"\nCon lo scontrino la Guantaia ti dà una copia. Oppure dallo al Ladro per passare.":"")});
      setScreen("map");
      return;
    }
    if (action.startsWith("favor_")) {
      const offer=favorOffer(player,currentNode);
      if (!offer || offer.choice.action!==action) return;
      updatePlayer(p=>cashFavor(p,currentNode,action));
      addLog(offer.choice.hint,C.green);
      setScreen("map");
      return;
    }
    // Stesso ingresso del negozio: anche in diretta i minigiochi
    // richiedono un tavolo dedicato e Lavoro richiede l'attrezzo.
    if (action === "streamerGift") {
      if (!player.scratchCards.length) handleSelectCard(0, "streamerMap", true);
      return;
    }
    if (action.startsWith("streamerLive_")) {
      handleSelectCard(Number(action.slice("streamerLive_".length)), "streamerMap");
      return;
    }
    switch (action) {
      case "fight": {
        const type = currentNode.type;
        const isMiniboss = type === "miniboss";
        const MINIBOSS_NAMES = ["Vera Doppio Colpo","Carmela la Grattona","Lidia la Mancina","Mamma Rosaria","Rita la Cinquina"];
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
          if(player.items.length){
            const idx=Math.floor(rng()*player.items.length);
            addLog("Il ladro ti ruba "+(ITEM_DEFS[player.items[idx]]?.name||"un oggetto")+".",C.red);
            updatePlayer(p=>({...p,items:p.items.filter((_,i)=>i!==idx)}));
          }else{
            addLog(player.grattatori?.length?"Il ladro ti prende, ma lascia stare i grattatori.":"Il ladro non trova nulla da rubare.",C.cyan);
          }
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
        if(!player.items.length)break;
        const idx=Math.floor(rng()*player.items.length);
        addLog("Hai ceduto "+(ITEM_DEFS[player.items[idx]]?.name||"un oggetto")+".",C.orange);
        updatePlayer(p=>({...p,items:p.items.filter((_,i)=>i!==idx)}));
        setScreen("map");
        break;
      }
      case "buyHerb": {
        if(buyHerb(player)===player)return;
        updatePlayer(buyHerb);
        addLog("Erba nello zaino. Prova a sovrapporla a un altro pezzo.",C.green);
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
          portrait: "poliziotto",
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
        setGameStats(s => ({...s,_chirurgoUses:(s._chirurgoUses||0)+1}));
        addLog(`${impl.name} al posto dell'unghia peggiore.`, impl.id === "oro" ? C.gold : C.cyan);
        setScreen("map");
        break;
      }
      case "barattoBiglietti": {
        if(currentNode.type!=="mendicante"||player.nails.filter(n=>n.state!=="morta").length<2)break;
        const found=["puzzle","portaFortuna"].map(id=>({...generateCard(id,player.fortune||0),owned:true,paid:0}));
        if(sacrifice)sacrifice.current=true;
        updatePlayer(p=>({...stripNails(p,1),scratchCards:[...p.scratchCards,...found]}));
        addLog("Biglietti smarriti · Puzzle e Porta Sfortuna in tasca. Persa un’unghia.",C.cyan);
        setItemFoundModal({emoji:"🎫",assetId:"hud-grattino",name:"Due biglietti smarriti",subtitle:"Pagati con un’unghia",desc:"Puzzle e Porta Sfortuna sono in tasca."});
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
      case "buyGrat_fasciaPolso":
      case "buyGrat_guantoFerro": {
        if(currentNode.type!=="guantaio")break;
        const id=action.slice("buyGrat_".length),def=GRATTATORE_DEFS[id];
        if(player.money<def.cost)break;
        updatePlayer(p=>({...p,money:p.money-def.cost,grattatori:[...p.grattatori,makeGrattatore(id)]}));
        addLog("Comprato · "+def.name,C.cyan);
        setItemFoundModal({emoji:def.emoji,name:def.name,desc:def.desc,subtitle:"Comprato a €"+def.cost});
        setScreen("map");break;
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
          updatePlayer(p => addFortune(p, 2, 4, "Benedizione"));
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
          if (hasFortuneBonus(player)) {
            updatePlayer(doubleFortune);
            addLog("Vortice. La durata di ogni bonus Fortuna raddoppia.", C.cyan);
            setItemFoundModal({ emoji: "🌀", name: "Un vortice", desc: "Raddoppia la durata dei bonus Fortuna ancora attivi.", subtitle: "Evento" });
          } else {
            updatePlayer(p => addFortune(p, 1, 6, "Vortice"));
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
          updatePlayer(p => addFortune(p, 3, 8, "Luna piena"));
          addLog("Luna piena: +3 Fortuna per 8 tappe.", C.magenta);
          setItemFoundModal({ emoji: "🌙", name: "Luna piena", desc: "+3 Fortuna per 8 tappe.", subtitle: "Evento" });
        } else if (outcome === "scintille") {
          if (player.grattatori?.some(canRecharge)) {
            updatePlayer(rechargeTools);
            const desc = "+2 usi a ogni grattatore a cariche.";
            addLog("Scintille · "+desc, C.cyan);
            setItemFoundModal({ emoji: "✨", name: "Pioggia di scintille", desc, subtitle: "Evento" });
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
            ...addFortune(p, 1, 5, "Zia Carmela"),
            nails: p.nails.map(n => isBelowGraffiata(n) ? {...n, state: "graffiata"} : n),
            money: p.money + 15,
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
            return {...addFortune(p, 3, 6, "Monaco"), nails};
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
        updatePlayer(p => ({...addFortune(p, 2, 4, "Evento"), money: p.money - 10}));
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
          return {...addFortune(p, 2, 5, "Patto"), nails};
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
        const amount = player.giornalettoRead ? 40 : 20;
        if (player.money < amount) break;
        // La copia letta è già stata consumata. Le altre restano nello zaino.
        updatePlayer(p => keepFavor({...p,money:p.money-amount},"verbale",amount));
        const ticket=favorHint(player,"verbale");
        addLog((player.giornalettoRead ? "Multa doppia. −€40." : "Paghi la multa. −€20.")+(ticket?" "+ticket:""), C.red);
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
          setItemFoundModal({portrait:"anziana",stat:"+1",name:"Oggi ha il tocco buono",desc:"Tutte le unghie vive salgono di 1 stato.",subtitle:"L'anziana"});
          if (giftFromNpc?.("anziana")) addLog("L'anziana ti lascia anche una pedina.", C.green);
        } else if (tokenBlocksNegative?.("maledizione")) {
          addLog("L'anziana ti maledice, ma il Santino ti protegge.", C.green);
        } else {
          updatePlayer(p => ({
            ...p,
            nails: p.nails.map((n, i) => i === p.activeNail && n.state !== "morta" ? {...n, state: "marcia"} : n),
          }));
          addLog("L'anziana ti maledice: l'unghia in uso è Marcia.", C.red);
          setItemFoundModal({ portrait:"anziana", tone:"#a8281a", stat:"25%", name:"Ti ha maledetto", desc:"L’unghia in uso è Marcia. Con quel dito incassi solo il 25% del premio.", subtitle:"L'anziana", buttonLabel:"Mannaggia" });
        }
        setScreen("map");
        break;
      }
      case "anzianaStrappaGelosia": {
        // La ricevuta descrive entrambe le perdite. Nessun avviso generico
        // sopra la ricevuta e nessuna seconda visita al ricalcolo delle mani.
        if (sacrifice) sacrifice.current = true;
        updatePlayer(p => ({...stripNails(p,2), anzianaVisits:(p.anzianaVisits || 0)+1}));
        addLog("L’anziana strappa 2 unghie. Lo strappo ignora smalto e crema.", C.red);
        setItemFoundModal({ portrait:"anziana", name:"Due unghie perse", desc:"«Troppo belle per uno come te!»\nSmalto e crema proteggono dai danni, ma lo strappo li porta via.", subtitle:"L'anziana", buttonLabel:"Ahia" });
        setScreen("map");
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
        setScreen("map");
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
        setScreen("map");
        break;
      }
      case "dona5":
      case "dona15":
      case "dona30": {
        const offer = priestOffers[action];
        const targets = blessingTargets(player, action);
        if (!targets.length || player.money < offer.cost) break;
        const candle=favorHint(player,"cero");
        updatePlayer(p => keepFavor(bless(p,action),"cero",true));
        const count = unghie(targets.length);
        const summary = `−€${offer.cost} · +${offer.fortune} Fortuna per ${offer.turns} tappe. +3 Smalto su ${count}.`;
        addLog(summary+(candle?" "+candle:""), C.magenta);
        const details = targets.map(i => `${digitLabel(player.nails,i)} ×${(player.nails[i].smalto || 0)+3}`).join(" · ");
        showItemFound("⛪", offer.name, summary+"\n"+details+(candle?"\n"+candle:""), "Il sacerdote");
        if (action === "dona30" && giftFromNpc?.("sacerdote")) addLog("Il sacerdote ti dà il Santino Plastificato.", C.magenta);
        setScreen("map"); break;
      }
      case "teVerde": {
        updatePlayer(p => {
          const nails = [...p.nails];
          const worst = findWorstAliveIdx(nails);
          if (nails[worst].state !== "morta") nails[worst] = {...nails[worst], state: healNail(nails[worst].state, "sana")};
          return {...addFortune(p, 1, 3, "Tè verde"), money: p.money - 5, nails};
        });
        addLog("Tè verde: un'unghia curata, +1 Fortuna per 3 tappe.", C.green);
        showItemFound("🍵", "Tè verde", "L'unghia peggiore torna Sana.\n+1 Fortuna per 3 tappe.", "Il maestro del tè");
        setScreen("map"); break;
      }
      case "teDrago": {
        updatePlayer(p => ({...addFortune(p, 2, 5, "Tè del drago"), money: p.money - 15, nails: healDamagedNails(p.nails, 2)}));
        addLog("Tè del drago: 2 unghie curate, +2 Fortuna per 5 tappe.", C.gold);
        showItemFound("🐲", "Tè del drago", "2 unghie tornano Sane.\n+2 Fortuna per 5 tappe.", "Il maestro del tè");
        setScreen("map"); break;
      }
      case "teOro": {
        updatePlayer(p => {
          const nails = healAliveNails(p.nails);
          if (!nails[p.activeNail].implant && nails[p.activeNail].state !== "morta") {
            nails[p.activeNail] = {...nails[p.activeNail], smalto: (nails[p.activeNail].smalto || 0) + 3};
          }
          return {...p, money: p.money - 40, nails};
        });
        addLog("Tè imperiale: tutte le unghie vive curate.", C.gold);
        showItemFound("👑", "Tè imperiale", "Tutte le unghie vive tornano Sane.\nSe naturale, quella in uso ha 3 grattate protette.", "Il maestro del tè");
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
            ...Array(5).fill(null).map(() => ({ state: "graffiata", hand:"sx", scratchCount: 0, implant: null, implantUses: 0 })),
          ],
        }));
        addLog("Doppia Mano: hai 5 unghie in più.", C.magenta);
        addLog("La musica cambia... qualcosa è cambiato in te.", C.cyan);
        setItemFoundModal({ emoji: "🙌", name: "Doppia Mano", desc: "5 unghie in più. Partono Graffiate: la sinistra non è allenata.", subtitle: "Dallo stregone" });
        break;
      }
      case "unghiaPiede": {
        if (player.nails.some(isToe) || !player.skills?.includes("ambidestri")) break;
        if (player.money < 100) { addLog("Non hai abbastanza soldi!", C.red); break; }
        updatePlayer(p => p.nails.some(isToe) || p.money < 100 ? p : ({
          ...p,
          money: p.money - 100,
          nails: [...p.nails, { state: "piede", hand:"piede", scratchCount: 0, implant: null, implantUses: 0 }],
        }));
        unlockAchievement("piede");
        addLog("Alluce · Resistenza ×3. Premio ×3 finché è integro.", C.gold);
        setItemFoundModal({
          toe: true, name: "Alluce",
          desc: "Regge il triplo delle grattate, anche da ferito. Le trappole fanno il solito danno.\nPremio ×3 finché resta integro.",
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
      case "bambinoVendi": {
        if (!Array.isArray(indices)) break;
        const sale = sellToCollector(player, indices, () => roll(0.1));
        if (!sale) break;
        const {paid, rare, collectorAlbum, grattedCards} = sale;
        updatePlayer(p => ({...p, money:p.money + paid, collectorAlbum, grattedCards}));
        const bonus = rare ? ` Serie pagate il triplo · ${rare}.` : "";
        setItemFoundModal({assetId:"collection-album", name:"Incassi €"+paid, subtitle:"Il Bambino",
          desc:"Serie nel raccoglitore · "+collectorAlbum.length+"."+bonus+" Biglietti usati rimasti · "+grattedCards.length});
        addLog(`Il bambino ti paga €${paid}.${bonus}`, C.gold);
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
            nails[p.activeNail] = {...nails[p.activeNail], state:"sana", implant: implId, implantUses: impl.uses, smalto:0, scratchCount: 0};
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
        updatePlayer(p => ({...addFortune(p, 1, 3, "Carmelo"), vecchioVisits: (p.vecchioVisits || 0) + 1}));
        addLog("Il vecchio si chiamava Carmelo. +1 Fortuna per 3 tappe.", C.gold);
        setItemFoundModal({
          portrait: "vecchio",
          name: "Carmelo",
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
        updatePlayer(p => ({...addFortune(p, 3, 5, "Carmelo"), vecchioVisits: 3, nails: healAliveNails(p.nails)}));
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
          subtitle: "Dalla Guantaia",
        });
        setScreen("map"); break;
      }
      case "barattoGuantoBoss": {
        const def = GRATTATORE_DEFS["guantoBoss"];
        if (!def || player.money < 20 || player.nails.filter(n=>n.state !== "morta").length < 2) break;
        if (sacrifice) sacrifice.current = true;
        updatePlayer(p => ({...stripNails(p,1), money:p.money - 20, grattatori:[...p.grattatori, makeGrattatore("guantoBoss")]}));
        addLog(`Dai €20 e un'unghia alla Guantaia: prendi il ${def.name}.`, C.cyan);
        setItemFoundModal({
          emoji: def.emoji, name: def.name,
          desc: `${def.desc}\nImpugnalo prima di entrare dal boss.`,
          subtitle: "Dalla Guantaia · −€20 e un’unghia",
        });
        setScreen("map"); break;
      }
      case "vecchio_ombra":
        updatePlayer(p => {
          const nails = [...p.nails];
          const sacrifice = nails.findIndex(n => n.state !== "morta");
          if (sacrifice >= 0) nails[sacrifice] = {...nails[sacrifice], state: "morta"};
          for (let i = 0; i < nails.length; i++) {
            if (nails[i].state !== "morta" && i !== sacrifice) nails[i] = applyKawaii(nails[i]);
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
