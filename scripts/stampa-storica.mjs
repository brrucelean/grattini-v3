// Probabilità usate dal simulatore v7–v12 prima delle nuove fasce della Beta 2.
// Ogni copia vive nello script. Non mutare la tabella del gioco.
import {CARD_BALANCE} from "../src/data/cards.js";
export const historicBalance={...CARD_BALANCE,setteEMezzo:{...CARD_BALANCE.setteEMezzo,legacy:true}};
for(const [id,winChance] of Object.entries({
  fortunaFlash:.32, portaFortuna:.3, puzzle:.3, mahjong:.3, jackpotMix:.26, turistaPerSempre:.24, fintoMilionario:.3
})){
  const {extraBand,maxChance,...base}=CARD_BALANCE[id];
  historicBalance[id]={...base,winChance};
}
