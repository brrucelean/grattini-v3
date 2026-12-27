// Le operazioni esplicite hanno precedenza. Le note di eventi e salvataggi
// precedenti restano leggibili anche quando manca il tipo.
export const receiptLabels={
  win:"Incasso",spend:"Spesa",attack:"Attacco",defend:"Parata",
  bonus:"Bonus",lose:"Perso",offer:"In scelta",note:"Nota"
};
export function receiptKind({kind,text}){
  if(Object.hasOwn(receiptLabels,kind))return kind;
  if(/^(Comprato|Comprata|Acquisto|Paghi |Hai pagato |Spendi )|[−-]€\d/.test(text))return "spend";
  if(/^(Tieni €|Hai vinto €|Hai vinto lo scontro: \+€)|\bincassi €/.test(text))return "win";
  if(/Nessun premio|non ha vinto|Bottino perso|Biglietto perso|Hai perso/.test(text))return "lose";
  if(/^(Parata |Colpo fermato)/.test(text))return "defend";
  if(/^(Attacco|Contrattacco|Colpo perfetto|Buon colpo)/.test(text))return "attack";
  if(/ · Premio €/.test(text))return "offer";
  if(/usura risparmiata|Grazie alla Fortuna|\+€\d|\+\d+ Fortuna|premio ×|^Oro ×|ti regala|sale di \d stato/.test(text))return "bonus";
  return "note";
}
