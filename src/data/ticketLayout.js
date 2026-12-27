// Serie '97. Master 320×240, misure in percentuale. Il plugin dell'editor
// (?ticket=…&edit=1) serializza solo il blocco TICKET_LAYOUT.
export const TICKET_LAYOUT_FALLBACK = {
  play: { top: 35, left: 5, right: 5, bottom: 12.5 },
  header: { top: 3, left: 3, right: 3, bottom: 68, dir: "row" },
};
export const TICKET_LAYOUT = {
  fortunaFlash: TICKET_LAYOUT_FALLBACK,
  setteEMezzo: TICKET_LAYOUT_FALLBACK,
  portaFortuna: TICKET_LAYOUT_FALLBACK,
  fintoMilionario: TICKET_LAYOUT_FALLBACK,
  puzzle: TICKET_LAYOUT_FALLBACK,
  boccaDrago: TICKET_LAYOUT_FALLBACK,
  miliardario: TICKET_LAYOUT_FALLBACK,
  tredici: TICKET_LAYOUT_FALLBACK,
  maledetto: TICKET_LAYOUT_FALLBACK,
  ruota: TICKET_LAYOUT_FALLBACK,
  labirinto: TICKET_LAYOUT_FALLBACK,
  grattaCombina: TICKET_LAYOUT_FALLBACK,
  mappaTesor0: TICKET_LAYOUT_FALLBACK,
  doppioOnulla: TICKET_LAYOUT_FALLBACK,
  mahjong: TICKET_LAYOUT_FALLBACK,
  jackpotMix: TICKET_LAYOUT_FALLBACK,
  turistaPerSempre: TICKET_LAYOUT_FALLBACK,
};

export const ticketLayout = id => TICKET_LAYOUT[id] || TICKET_LAYOUT_FALLBACK;
export const inset = r => `${r.top}% ${r.right}% ${r.bottom}% ${r.left}%`;

// Ordine di stampa indipendente dall'ordine di estrazione nel negozio.
// Numero, inchiostro, seconda tinta, titolo (a capo tipografico opzionale).
export const SERIES = {
  fortunaFlash:    ["01", "#234089", "#a2e1ff", "IL|POVERACCIO"],
  setteEMezzo:     ["02", "#971044", "#ffb0b4", "SETTE E|MEZZO"],
  portaFortuna:    ["03", "#552794", "#e9b5ff", "PORTA|SFORTUNA"],
  fintoMilionario: ["04", "#193b80", "#9dc5ff", "IL FINTO|MILIONARIO"],
  puzzle:          ["05", "#942c78", "#9cdfff", "PUZZLE"],
  boccaDrago:      ["06", "#781a4e", "#ffab97", "BOCCA DEL|DRAGO"],
  miliardario:     ["07", "#2f339d", "#aed8ff", "IL|MILIARDARIO"],
  tredici:         ["08", "#3f237d", "#fbaed0", "BANCO 13"],
  maledetto:       ["09", "#47164f", "#ff829a", "IL|MALEDETTO"],
  ruota:           ["10", "#0c448e", "#f9adc9", "LA RUOTA"],
  labirinto:       ["11", "#353992", "#85daff", "IL|LABIRINTO"],
  grattaCombina:   ["12", "#822862", "#ffbbba", "GRATTA &|COMBINA"],
  mappaTesor0:     ["13", "#204982", "#ffbd9d", "LA MAPPA|DEL TESORO"],
  doppioOnulla:    ["14", "#961c55", "#ffd1ce", "DOPPIO|O NULLA"],
  mahjong:         ["15", "#302672", "#94d4ff", "COLPO IN|BANCA"],
  jackpotMix:      ["16", "#2a377f", "#fdaf91", "LAVORO"],
  turistaPerSempre:["17", "#13519a", "#bfdfff", "TURISTA|PER SEMPRE"],
};
