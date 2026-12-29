// ─── CONSUMABILI (usabili dall'inventario) ───────────────────
// global: true = effetto globale (va in inventario, non su unghia)
// nailEquip: true = equipaggiabile su un'unghia specifica
export const ITEM_DEFS = {
  cerotto:     { name:"Cerotto", desc:"Cura un'unghia di 1 stato, fino a Sana.", cost:3, rarity:"comune", emoji:"🩹", nailEquip:true },
  disinfettante:{ name:"Disinfettante", desc:"Cura 2 stati. Un’unghia Nera torna Sana e guadagna una protezione.", cost:5, rarity:"comune", emoji:"💧", nailEquip:true },
  sigaretta:     { name:"Sigaretta", desc:"+1 Fortuna per 4 tappe. Dopo 3 biglietti l'unghia in uso diventa Nera. Alla quinta fumata tra sigarette e canne perdi 5 Fortuna per la partita al posto del bonus.", cost:5, rarity:"comune", emoji:"🚬", global:true },
  erba:{ name:"Erba", desc:"Solo dallo spacciatore. Trascinala su un altro pezzo nello zaino.", cost:8, rarity:"media", emoji:"🌿", ingredient:true },
  sigarettaErba: { name:"Canna", desc:"Cura il dito, +2 Fortuna per 4 tappe. Pollice Verde dopo 4 biglietti. Alla quinta fumata tra sigarette e canne perdi 5 Fortuna per la partita al posto del bonus.", cost:15, rarity:"media", emoji:"🌿", global:true },
  cremaRinforzante:{ name:"Crema Rinforzante", desc:"L'unghia ignora i prossimi 3 danni.", cost:10, rarity:"media", emoji:"🧴", nailEquip:true, cremaEquip:true },
  cappelloSbirro:{ name:"Cappello Sbirro", desc:"Se lo indossi scaccia una volta poliziotto, ladro o spacciatore. Attira guai.", cost:15, rarity:"rara", emoji:"🎩", global:true },
  sieroRicrescita:{ name:"Siero Ricrescita", desc:"Un'unghia Morta torna Sana.", cost:25, rarity:"rara", emoji:"💉", nailEquip:true },

  smalto:      { name:"Smalto", desc:"Protegge un’unghia naturale per 3 grattate. Ogni colpo diretto consuma uno strato.", cost:25, rarity:"rara", emoji:"💅", nailEquip:true },
  benda:{name:"Benda al gel",desc:"Cura un dito di uno stato e assorbe 4 danni su quel dito, anche in GrattaMania.",cost:0,rarity:"media",emoji:"🩹",nailEquip:true},
  timbroVincente:{ name:"Timbro VINCENTE", desc:"Garantisce una combinazione sui biglietti a simboli in tasca. Grattali per incassare.", cost:0, rarity:"rarissimo", emoji:"🏆", global:true },
  clipVirale:  { name:"Clip Virale", desc:"La prossima vincita vale il doppio.", cost:0, rarity:"rara", emoji:"🎬", global:true },
  manoProtesica:{ name:"Mano Protesica", desc:"Cura tutte le dita vive e ricostruisce la prima unghia Morta.", cost:45, rarity:"rara", emoji:"🦾", global:true },
  tesseraVIP:  { name:"Tessera VIP", desc:"Dal tabaccaio compaiono nuovi biglietti e oggetti rari.", cost:30, rarity:"rara", emoji:"🎫", global:true },
  // Sprint 5: item retro — "rivista scandalosa" da sottobanco del tabaccaio
  giornalettoPorno:{ name:"Giornaletto", desc:"+3 Fortuna per 6 tappe. Se incontri il poliziotto, la multa è €40.", cost:15, rarity:"media", emoji:"📖", global:true },
};

// ─── IMPIANTI CHIRURGO MACELLAIO ────────────────────────────
// Unghie "recuperate" da clienti precedenti. Vincita garantita,
// ma si sacrificano dopo gli usi.
export const MACELLAIO_IMPLANTS = [
  { id:"neonato", name:"Unghia Neonato", emoji:"👶", cost:20,
    desc:"1 biglietto vincente sicuro, premio dimezzato. Poi muore.",
    rarity:"rara", uses:1, prizeMult:0.5, guaranteedWin:true, onExhaust:"morta" },
  { id:"marcione", name:"Unghia Marcia", emoji:"🧟", cost:15,
    desc:"2 biglietti vincenti sicuri, premio dimezzato. Poi muore.",
    rarity:"media", uses:2, prizeMult:0.5, guaranteedWin:true, onExhaust:"morta" },
  { id:"baddie", name:"Unghia da Baddie", emoji:"💋", cost:60,
    desc:"9 biglietti vincenti sicuri, premio pieno. Poi muore.",
    rarity:"epica", uses:9, prizeMult:1.0, thiefImmune:true, onExhaust:"morta" },
];

// ─── IMPIANTI SACRI (Anziana Maledetta) ──────────────────────
export const ANZIANA_IMPLANTS = [
  { id:"sacra", name:"Unghia Sacra", emoji:"✨", cost:40,
    desc:"1 biglietto vincente sicuro, premio triplo. Poi torna Sana.",
    rarity:"rarissima", uses:1, prizeMult:3.0, guaranteedWin:true, onExhaust:"sana" },
];

// ─── IMPIANTI CHIRURGO OSCURO (già esistenti) ────────────────
// Unghie artificiali: NON sanguinano, non degradano. Hanno slot fissi;
// a esaurimento slot l'unghia si spezza (muore).
export const CHIRURGO_OSCURO_IMPLANTS = [
  { id:"plastica", name:"Unghia di Plastica", emoji:"🧪", cost:6, desc:"3 biglietti, premio dimezzato. Poi muore. In duello si rompe dopo 1 danno.", rarity:"comune", uses:3, prizeMult:0.5 },
  { id:"ferro",    name:"Unghia di Ferro",    emoji:"⚙️", cost:25, desc:"4 biglietti, premio pieno. Poi muore. In duello si rompe dopo 2 danni.", rarity:"media", uses:4, prizeMult:1.0 },
  { id:"oro",      name:"Unghia d'Oro",       emoji:"🥇", cost:50, desc:"5 biglietti, premio +50%. Poi muore. In duello si rompe dopo 3 danni.", rarity:"rara", uses:5, prizeMult:1.5 },
];

// Set di id degli impianti "artificiali" del chirurgo — non sanguinano,
// hanno slot fissi e si spezzano a esaurimento.
export const CHIRURGO_IMPLANT_IDS = new Set(["plastica", "ferro", "oro"]);

// Meta unificata per il lookup nel sidebar/tooltip
export const ALL_IMPLANTS_META = [
  ...MACELLAIO_IMPLANTS, ...ANZIANA_IMPLANTS, ...CHIRURGO_OSCURO_IMPLANTS,
];

// ─── RELIQUIE (persistenti per tutta la run) ─────────────────
// Si trovano come loot raro. Non si consumano. Effetto passivo permanente.
export const RELIC_DEFS = {
  malocchio:    { name:"Malocchio",        emoji:"🧿", desc:"Bocca del Drago · 2 dei 4 fuochi diventano incenso. Il dente caldo resta pericoloso.", effect:"trapToJolly",   rarity:"rara" },
  cornetto:     { name:"Cornetto Rosso",   emoji:"🌶️", desc:"Fortuna minima +1. Con l’Unghia Finta, +1 petalo sui biglietti pagati persi. Massimo 4.",  effect:"minFortune1",   rarity:"rara" },
  manekiNeko:   { name:"Maneki Neko",      emoji:"🐱", desc:"Premi dei biglietti +10%. Nei duelli la zona del Perfetto passa dal 12% al 20%.", effect:"globalWinBoost", rarity:"epica" },
  occhioTigre:  { name:"Occhio di Tigre",  emoji:"🐯", desc:"Ferma il primo fuoco del Drago e il primo colpo alle unghie di ogni duello.", effect:"firstHitShield", rarity:"epica" },
  orologio:     { name:"Orologio di Luna", desc:"Ogni 3 tappe di fila senza duelli azzera l’usura parziale di tutte le unghie. Non cura le ferite.", effect:"quietHours", rarity:"rara" },
  chiaveNotte:  { name:"Chiave del Turno di Notte", desc:"Se trovi i 3 segnali in locanda, il +1 Fortuna di Radio Sogno dura 4 tappe invece di 2.", effect:"longDream", rarity:"rara" },
  specchio:     { name:"Specchio di Venere", desc:"Ogni parata perfetta infligge 7 danni extra dopo rarità e Ripicca.", effect:"mirrorParry", rarity:"epica" },
  dadoTruccato: { name:"Dado Truccato",    emoji:"🎲", desc:"Raddoppio dopo la vincita al 65%. Doppio o Nulla dal tabaccaio guadagna 15 punti percentuali.", effect:"riggedDice",    rarity:"rara" },
};

// ─── GRATTATORI (equipaggiabili al posto dell'unghia) ────────
// Si usano AL POSTO dell'unghia per grattare. Proteggono le unghie
// e danno effetti speciali. Ogni grattatore ha N usi (biglietti).
export const GRATTATORE_DEFS = {
  bottone:        { name:"Bottone", desc:"Premio +20%, almeno €1 in più se vinci. 1 uso.", cost:5, rarity:"comune", emoji:"🔘",
                    effect:"bonusChance", value:0.2, maxUses:1 },
  ditale:{name:"Ditale di fortuna",desc:"Il cerotto tiene fermo il bottone. Protegge dalle grattate per 2 biglietti. Premio +20%, minimo +€1 se vinci.",effect:"bonusChance",value:0.2,maxUses:2,cost:0,rarity:"media",emoji:"🔘"},
  bullone:        { name:"Bullone", desc:"Blocca il primo STOP al Miliardario, due con la Magnetica. Eviti i malus 8 volte su 10. 1 uso.", cost:7, rarity:"comune", emoji:"🔩",
                    effect:"ignoreMalus", maxUses:1 },
  unghiaFinta:    { name:"Unghia Finta", desc:"Gratta al posto dell'unghia, senza consumarla. 3 usi.", cost:10, rarity:"media", emoji:"💅",
                    effect:"protectNail", maxUses:3 },
  plettro:        { name:"Plettro", desc:"Premio doppio. Se ce l'hai in mano, i ladri non ti vedono. 1 uso.", cost:35, rarity:"rara", emoji:"🎸",
                    effect:"doublePrize", maxUses:1, silent:true },
  moneta_argento: { name:"Moneta d'Argento", desc:"Premio doppio. 2 usi.", cost:20, rarity:"rara", emoji:"🥈",
                    effect:"doublePrize", maxUses:2 },
  moneta_oro:     { name:"Moneta d'Oro", desc:"Premio ×4. 1 uso.", cost:55, rarity:"rara", emoji:"🥇",
                    effect:"quadPrize", maxUses:1 },
  discoRotto:     { name:"Disco Rotto", desc:"Scopri 2 caselle. Su tris e poker pagati, se manca un simbolo nelle ultime 3 caselle puoi prendere metà listino. Escluso Banco 13. 1 uso.", cost:22, rarity:"rara", emoji:"💿",
                    effect:"doubleCell", maxUses:1 },
  chiaveOttone:   { name:"Chiave d'Ottone", desc:"Simboli di livello 3 e 4 · scopri 2 caselle. Se finisci un biglietto pagato e perdi, trovi un Bottone. 1 uso.", cost:18, rarity:"rara", emoji:"🔑",
                    effect:"revealPath", maxUses:1 },
  portaChiavi:    { name:"Porta-Chiavi SCRATCH-LITE", desc:"Non finisce mai, ma si rompe dopo 3 sconfitte di fila.", cost:2000, rarity:"rarissimo", emoji:"🔐",
                    effect:"portaChiavi", maxUses:99 },
  gettoneLavaggio:{ name:"Gettone Autolavaggio", desc:"Dopo la grattata le unghie vive tornano Sane e la febbre si azzera. 1 uso.", cost:20, rarity:"rara", emoji:"🪙",
                    effect:"healAll", maxUses:1 },
  monetaCinese:   { name:"Moneta Cinese", desc:"Se vinci, premio ×5 e vai nel Quartiere Cinese.", cost:0, rarity:"rarissimo", emoji:"🀄",
                    effect:"x5teleport", maxUses:1 },
  guantoBoss:     { name:"Guanto da BOSS", desc:"I colpi del boss risparmiano le unghie. Se non pari, il boss guadagna 8 scudo. A fine duello si rompe.", cost:0, rarity:"rarissimo", emoji:"🧤",
                    effect:"bossShield", maxUses:1, bossOnly:true },

  // ─── GRATTATORI DA COMBATTIMENTO (effetto solo dentro CombatView) ───
  coltelloAffilato:{ name:"Coltello Affilato", desc:"Solo in combattimento: il prossimo Attacco fa +50% di danno. 1 uso.", cost:18, rarity:"media", emoji:"🔪",
                    effect:"atkBoost", value:0.5, maxUses:1 },
  fasciaPolso:    { name:"Fascia da Polso", desc:"Solo in combattimento: la zona blu è larga il doppio. Dura uno scontro.", cost:28, rarity:"rara", emoji:"🥊",
                    effect:"widePerfect", value:0.06, maxUses:1 },
  guantoFerro:    { name:"Guanto di Ferro", desc:"Solo in combattimento: la prima Parata è perfetta da sola. 1 uso.", cost:35, rarity:"rara", emoji:"🧤",
                    effect:"guaranteedParry", maxUses:1 },
};

// Un grattatore nell'inventario è la sua definizione completa più gli usi
// rimasti. Prima ogni punto del codice ne copiava a mano solo alcuni campi:
// il Plettro comprato perdeva "silent" (e con lui il passaggio inosservato) e
// i tooltip restavano senza descrizione.
export const makeGrattatore = (id) => ({ id, ...GRATTATORE_DEFS[id], usesLeft: GRATTATORE_DEFS[id].maxUses });
