import { effectiveFortuneOf } from "./fortune.js";
import { nextGold } from "./gold.js";

// L'eredità va a una partita nuova. Non anticipare gli effetti con i dati
// della partita appena vinta, che può avere pedine e reliquie diverse.
export function viceHint(offer,player){
  switch(offer.id){
    case "resti": return "Porta Sfortuna · €10 → €16";
    case "ripicca": return "Attacco da 20 → 19 danni";
    case "scarto": {
      if(!player)return "3 timbri · primo Oro ×2";
      const stamps=player.goldStamps||0;
      const factor=nextGold(player);
      return stamps>=3 ? "Oro ×"+factor+" pronto · prima incassa" :
        stamps+"/3 timbri · prossimo Oro ×"+factor;
    }
    case "rito": {
      if(!player)return "Da zero a mani nude · 2 petali a perdita";
      const after={...player,vices:[...(player.vices||[]),offer]};
      // Come generateCard, limita a cinque punti la Fortuna che incide sulla stampa.
      const strength=equippedGrattatore=>Math.max(-5,Math.min(5,effectiveFortuneOf({...after,equippedGrattatore})));
      return "Fortuna in stampa · mano "+strength(null)+" / attrezzo "+strength(true);
    }
    case "rosso": {
      if(!player)return "Sanguinante · €20 → €40";
      const count=(player.nails||[]).filter(n=>n.state==="sanguinante"||n.state==="marcia").length;
      if(!count)return "Nessuna unghia adatta ora";
      return count===1 ? "Hai già 1 unghia adatta" : "Hai già "+count+" unghie adatte";
    }
    default: return "";
  }
}
