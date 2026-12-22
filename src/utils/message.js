// Testo semplice di una battuta: le righe colorate sono liste di pezzi {t, c}.
export function msgPlainText(msg) {
  if (Array.isArray(msg)) return msg.map(s => s.t).join("");
  return msg;
}
