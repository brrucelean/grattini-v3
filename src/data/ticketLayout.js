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
  fortunaFlash:    ["01", "#008584", "#ffcf38", "IL|POVERACCIO"],
  setteEMezzo:     ["02", "#c12830", "#ffdb59", "SETTE E|MEZZO"],
  portaFortuna:    ["03", "#6435ae", "#c2ee64", "PORTA|SFORTUNA"],
  fintoMilionario: ["04", "#136641", "#a9ed9c", "IL FINTO|MILIONARIO"],
  puzzle:          ["05", "#b82866", "#5ae7e4", "PUZZLE"],
  boccaDrago:      ["06", "#ae241b", "#ffae25", "BOCCA DEL|DRAGO"],
  miliardario:     ["07", "#1749a4", "#ffd04a", "IL|MILIARDARIO"],
  tredici:         ["08", "#205932", "#c8ed4b", "TREDICI"],
  maledetto:       ["09", "#411d4b", "#ff7351", "IL|MALEDETTO"],
  ruota:           ["10", "#0c5896", "#fc8760", "LA RUOTA"],
  labirinto:       ["11", "#353992", "#70dadd", "IL|LABIRINTO"],
  grattaCombina:   ["12", "#ac3515", "#ffda68", "GRATTA &|COMBINA"],
  mappaTesor0:     ["13", "#006e75", "#ffb646", "LA MAPPA|DEL TESORO"],
  doppioOnulla:    ["14", "#a5143c", "#ffba81", "DOPPIO|O NULLA"],
  mahjong:         ["15", "#036143", "#ff9f91", "IL|MAHJONG"],
  jackpotMix:      ["16", "#a82070", "#ffce24", "JACKPOT|MIX"],
  turistaPerSempre:["17", "#056ea7", "#ffd15b", "TURISTA|PER SEMPRE"],
};
