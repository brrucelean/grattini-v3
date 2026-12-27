// ─── NODE TYPES & MAP ────────────────────────────────────────
export const NODE_ICONS = {
  tabaccaio:"🏪", locanda:"🏨", spacciatore:"💊", chirurgo:"🔪",
  ladro:"🗡️", mendicante:"🙏", zaino:"🎒", miniboss:"💀",
  boss:"👹", evento:"❓", start:"🚩", stregone:"🧙",
  poliziotto:"🚔", anziana:"👵", sacerdote:"⛪", bambino:"👦",
  streamer:"📱", macellaio:"🔪",
  maestroTe:"🍵", guantaio:"🧤", pedinaro:"🪙",
};

// Pesi ribilanciati: il combattimento (ladro/miniboss) è ora il tipo di
// nodo più comune — il gioco è centrato sulle fight. Shop/locanda/eventi
// restano ma ridimensionati a supporto (minimi garantiti più sotto).
export const NODE_POOL_WEIGHTS = [
  { type:"tabaccaio", w:14 }, { type:"locanda", w:8 },
  { type:"spacciatore", w:10 }, { type:"ladro", w:30 },
  { type:"mendicante", w:6 }, { type:"zaino", w:8 },
  { type:"chirurgo", w:5 }, { type:"miniboss", w:20 },
  { type:"evento", w:6 }, { type:"stregone", w:6 },
  { type:"anziana", w:4 }, { type:"sacerdote", w:2 },
  { type:"bambino", w:3 }, { type:"streamer", w:4 },
];

// ─── NODE TOOLTIPS ────────────────────────────────────────────
// Una frase: chi trovi e cosa ti può succedere. Verificati in docs/REGOLE.md.
export const NODE_TOOLTIPS = {
  tabaccaio:   "🛒 Vende biglietti, grattatori e oggetti. Ha anche una slot.",
  locanda:     "🛏️ Curi le unghie. Si dorme gratis o si paga, fino a €175.",
  spacciatore: "💊 Vende roba dubbia. Una volta su quattro è nervoso e ti minaccia.",
  chirurgo:    "🔪 Ti mette un'unghia finta al posto della peggiore.",
  ladro:       "🗡️ Ti blocca la strada. Combatti, gli dai un oggetto o provi a scappare.",
  mendicante:  "🙏 Vende pezzi introvabili dal tabaccaio. €5 per la Tessera VIP.",
  zaino:       "🎒 Uno zaino senza padrone. Di solito è un regalo, a volte è un ladro.",
  miniboss:    "💀 Un nemico tosto. Se vinci ti fa ricco, se non te la senti puoi andartene.",
  boss:        "👹 Il padrone del quartiere. Devi batterlo per andare avanti.",
  evento:      "❓ L’uomo con la busta rossa. Puoi tentare la sorte o tirare dritto.",
  stregone:    "🧙 Per €200 ti fa crescere altre cinque dita.",
  start:       "🚩 Si parte da qui.",
  poliziotto:  "🚔 Vuole darti una multa. Se scappi rischi la cella.",
  anziana:     "👵 Ti prende le mani. Una volta su due le cura, l'altra le rovina.",
  sacerdote:   "⛪ Gli fai un'offerta e ricevi Fortuna e unghie protette.",
  bambino:     "👦 Colleziona biglietti. Compra anche quelli già grattati.",
  streamer:    "📱 Gratti in diretta: se vinci prendi di più, se perdi paghi €10.",
  macellaio:   "🔪 Unghie finte potenti. Una volta su quattro l'operazione va male.",
  maestroTe:   "🍵 Il suo tè cura le unghie e porta Fortuna.",
  guantaio:    "🧤 Vende il guanto che ti protegge dai colpi del boss.",
  pedinaro:    "🪙 Vende e scambia pedine.",
};
