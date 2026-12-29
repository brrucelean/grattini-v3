import { fmtMoney } from "../../utils/money.js";
import {synergyChips} from "../../utils/ticketSynergies.js";
import {maniaFactor,maniaHits} from "../../utils/mania.js";
import {viceFortune} from "../../utils/vices.js";
import {luckHint} from "../../utils/ticketExtras.js";
import { effectiveFortuneOf } from "../../utils/fortune.js";
import { C } from "../../data/theme.js";
import { GRATTATORE_DEFS } from "../../data/items.js";

// ─── STATI ATTIVI DELLA RUN ──────────────────────────────────────
// Fortuna e Febbre sono strumenti fissi. Gli altri stati finiscono nel
// cassetto Effetti, con i pericoli in testa e le reliquie per ultime.
export function getStatusChips(player,biome=0) {
  const out = [];
  if(biome===0 && player.carmeloCredit>0)out.push({
    key:"buono",name:"Buono di Carmelo",label:"€"+fmtMoney(player.carmeloCredit),iconId:"hud-grattino",color:C.gold,
    tip:"Il tabaccaio del Nord lo scala automaticamente dai grattini. Vale per più acquisti, fino alla fine del quartiere.",
  });
  if(biome===0 && player.cinquino)out.push({
    key:"cinquino",name:"Cinquino",label:"1 vincita",iconId:"hud-soldi",color:C.gold,
    tip:"Al Nord, +€5 alla prima vincita sui biglietti segnati. Diventano +€8 entro 2 caselle sul Poveraccio, 2 carte a Sette e Mezzo o 5 caselle su Porta Sfortuna. Il bonus si aggiunge dopo i moltiplicatori.",
  });
  const favors=player.npcFavors || {};
  if(favors.lira)out.push({
    key:"lira",name:"Mezza lira",label:"Favore",iconId:"item-moneta_argento",color:C.green,
    tip:"Il Bambino ti dà una Moneta d’Oro. Il Mendicante offre un Bullone e una Chiave d’Ottone. Scegli tu.",
  });
  if(favors.cero)out.push({
    key:"cero",name:"Cero blu",label:"Favore",iconId:"hud-grattino",color:C.green,
    tip:"L’Anziana può curarti. Lo Stregone offre +2 Fortuna per 5 tappe. Scegli a chi lasciarlo.",
  });
  if(favors.scontrino)out.push({
    key:"scontrino",name:"Scontrino del Mendicante",label:"Favore",iconId:"hud-grattino",color:C.green,
    tip:"La Guantaia ti dà un altro "+(GRATTATORE_DEFS[favors.scontrino]?.name || "grattatore")+". Oppure cedilo al Ladro per passare.",
  });
  if(favors.verbale)out.push({
    key:"verbale",name:"Verbale",label:"Favore",iconId:"hud-grattino",color:C.green,
    tip:"Lo Streamer ti fa incassare €"+(favors.verbale+10)+". Lo Spacciatore offre un Plettro e ti lascia passare.",
  });
  if(player.bossTear)out.push({
    key:"bossTear",name:player.bossTear>1?"Strappo +15":"Strappo",label:"1 uso",iconId:"hud-grattino",color:C.green,
    tip:"Annulla una mossa del prossimo boss. "+(player.bossTear>1?"Infliggi anche 15 danni diretti.":"Finisci una terza serie da almeno €5 per aggiungere 15 danni."),
  });
  if(player.bossCut)out.push({
    key:"bossCut",name:"Taglio",label:"1 uso",iconId:"hud-grattino",color:C.green,
    tip:"Al prossimo boss, prima di giocare una carta, puoi spostare la sua prima mossa in fondo. Scade quando lo batti."+(player.bossTear?"":" Finisci un altro tipo di biglietto da almeno €5 per lo Strappo."),
  });
  if(player.sealedFor)out.push({
    key:"envelope",name:"Busta sigillata",label:"€"+player.sealedFor,iconId:"hud-soldi",color:C.gold,
    tip:"Acquisti e slot rispettano la soglia del boss. Fuori dal negozio puoi perdere i soldi. Apri la busta dal tabaccaio.",
  });
  if(player.pledge)out.push({
    key:"pledge",name:player.pledge.relic.name,label:"In pegno",iconId:"item-"+player.pledge.relic.id,color:C.orange,danger:true,
    tip:"Effetto sospeso. Riscatta dal tabaccaio per €"+player.pledge.due+" prima di affrontare il boss.",
  });
  if (player.brokerLoan) out.push({
    key: "brokerLoan", name: "Il Broker", tip: `Il Broker riscuote ${player.brokerLoan} € quando entri nel prossimo duello con un boss.`,
    color: C.orange, iconId: "spr-boss", label: `Debito ${player.brokerLoan} €`, danger: true,
  });
  {
    const hits=maniaHits(player);
    out.push({
      key:"grattamania", iconId:"hud-grattamania", emoji:"⚡", color:player.grattaMania?C.red:C.orange,
      label:player.prizeSeal?"×3":player.grattaMania?"×"+maniaFactor(player)+" · −"+hits:(player.fever||0)+"/6",
      danger:player.grattaMania,
      tip:player.prizeSeal?"Il prossimo premio di un biglietto vale ×3. Se perdi, il sigillo resta.":player.grattaMania?(player.counterSign?"Controfirma pagata · "+player.counterSign.label+". ":"")+"GrattaMania · prossimo biglietto ×"+maniaFactor(player)+". Il dito in uso subisce "+hits+(hits===1?" danno":" danni")+" anche se perdi. Riposa in locanda per smettere.":
        "GrattaMania · +1 per biglietto finito, +1 se incassi più del costo. A 6 puoi passare o grattare uno dei due sigilli. Uno triplica il prossimo premio, l’altro colpisce il dito attivo."+(player.feverProfit?"":" Serve almeno un profitto.")
    });
  }
  const fortune = effectiveFortuneOf(player);
  const timed = player.fortuneEffects || [];
  const signed = n => n > 0 ? "+" + n : String(n).replace("-", "−");
  const duration = n => n === 1 ? "1 tappa" : n + " tappe";
  {
    const details = [`Fortuna effettiva ${signed(fortune)}`];
    details.push(`Petali ${player.petals||0}/4. ${luckHint(player)}`);
    if(fortune>0)details.push("Alla stampa dei modelli a combinazione, +"+(6*Math.min(5,fortune))+" punti percentuali.");
    if(viceFortune(player))details.push("Scaramanzia · "+signed(viceFortune(player)));
    if (player.tumore) details.push("Quinta fumata −5 per tutta la partita.");
    if (player.relics?.some(r => r.effect === "minFortune1")) details.push("Cornetto Rosso · minimo +1");
    for (const e of timed) details.push(`${e.source} ${signed(e.amount)} · ${duration(e.turns)}`);
    if (player.giornalettoRead) details.push(`Multa doppia per ${duration(player.giornalettoTicks)}.`);

    out.push({
      key: "fortuna", tip: details.join("\n"), color: fortune < 0 ? C.red : C.green,
      iconId: "hud-fortuna", emoji: "🍀", label: signed(fortune),
      danger: fortune < 0, active: true,
    });
  }
  if (player.sigarettaTicks || player.erbaTicks || player.tumore) {
    const black = player.sigarettaTicks || 0;
    const green = player.erbaTicks || 0;
    const details = [`Fumate totali · ${player.smokesTotal}`];
    if (player.tumore) details.push("−5 già inclusi nella Fortuna per tutta la partita.");
    if (black) details.push(`Unghia Nera tra ${black} ${black === 1 ? "biglietto" : "biglietti"}.`);
    if (green) details.push(`Pollice Verde tra ${green} ${green === 1 ? "biglietto" : "biglietti"}.`);
    if (black && black === green) details.push("Scadono insieme. Prevale Pollice Verde.");
    out.push({
      key: "fumo", name: "Fumo", tip: details.join("\n"), color: player.tumore ? C.red : C.gold,
      iconId: player.tumore ? "hud-tumore" : black ? "item-sigaretta" : "item-sigarettaErba",
      label: player.tumore ? "−5F" : player.smokesTotal + "/5", danger: !!player.tumore,
    });
  }
  if (player.clipViraleActive) out.push({
    key: "clip", name: "Clip Virale", tip: "La prossima vincita vale il doppio.",
    color: C.gold, iconId: "hud-clip", emoji: "🎬", label: "×2", active: true,
  });
  if (player.cappelloSbirroWorn && player.items.includes("cappelloSbirro")) out.push({
    key: "cappello", name: "Cappello Sbirro",
    tip: "Mostralo una volta al poliziotto, al ladro o allo spacciatore per passare. Finché lo indossi attiri guai.",
    color: C.gold, iconId: "item-cappelloSbirro",
    label: "Indossato", active: true, openInventory: true,
  });
  out.push(...synergyChips(player));
  if (player.equippedGrattatore) {
    const g = player.equippedGrattatore;
    out.push({
      key: "grattatore", name: g.name,
      tip: GRATTATORE_DEFS[g.id]?.desc || "In mano.",
      color: C.cyan, iconId: `item-${g.id}`, emoji: g.emoji, label: g.usesLeft + (g.usesLeft === 1 ? " uso" : " usi"),
    });
  }
  if (player.skills?.includes("ambidestri")) out.push({
    key: "ambidestri", name: "Doppia Mano", tip: "Hai 5 unghie in più.",
    color: C.magenta, iconId: null, emoji: "🙌", label: "", active: true,
  });
  player.vices?.forEach(v => out.push({
    key: "vice-" + v.id, name: v.name, tip: v.desc, iconId: v.art, label: "Vizio", color: C.gold, active: true,
  }));
  (player.relics || []).forEach((r, i) => out.push({
    key: `relic-${i}`, name: r.name, tip: r.desc, relic: true,
    color: C.magenta, iconId: `item-${r.id}`, emoji: r.emoji, label: r.effect==="quietHours"?(player.tokens?.counters?.quietHours||0)+"/3":"", active: true,
  }));
  return out;
}
