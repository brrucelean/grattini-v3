import {GLOVE_SHIELD} from "./duelTactics.js";
import {attackTerms} from "../components/broker/ledger.js";

// Il furto colpisce il bottino DOPO la nostra carta. La metà si applica al
// massimale del ladro e solo dopo si controlla quanto ha davvero il giocatore.
export function duelRisk(card,terms,loot){
  const {stealsMoney,stealVal,baseSteps}=attackTerms(card,terms.fury,terms.elite,terms.theftMultiplier);
  if(stealsMoney)return {
    theft:true,limit:stealVal,
    full:Math.min(loot,stealVal),partial:Math.min(loot,Math.round(stealVal/2)),
  };
  const damage=n=>terms.firstShield||terms.immune ? 0 : Math.max(0,n-Number(!!terms.armor));
  return {theft:false,full:damage(baseSteps),partial:damage(1),baseSteps};
}

export function duelNotice(card,terms,loot,available,extra=false){
  if(!card)return null;
  const defend=available.has("DIFESA");
  const open=available.has("COMBATTIMENTO")?
    available.has("DENARO")?"Attacco o Premio":"Attacca ora":
    available.has("DENARO")?"Scegli Premio":"Resta solo Parata";
  if(card.category==="DIFESA")return {headline:"Scudo +"+terms.shield,reply:open,ink:"blue"};
  if(card.category==="DENARO")return {
    headline:terms.fury?"In furia, niente cura":"Cura fino a "+Math.round((card.value||20)*.35),
    reply:open,ink:"ochre"
  };
  const risk=duelRisk(card,terms,loot);
  if(terms.immune && !terms.firstShield && !risk.theft){
    return {headline:"Guanto · rivale +"+GLOVE_SHIELD+" scudo",reply:extra?"Senza parata":defend?"Para per evitarlo":"Nessuna Parata",ink:"blue"};
  }
  const headline=risk.theft?"Furto fino a €"+risk.limit+" · ora €"+risk.full
    :risk.full?"Unghie · "+risk.full+(risk.full===1?" danno":" danni"):"Colpo protetto";
  const reply=extra?"Senza parata":!defend?"Nessuna Parata":risk.full===0&&!risk.theft?"Para per contrattaccare":"Parata · mira al verde";
  return {headline,reply,ink:risk.full||risk.theft?"red":"blue"};
}

// Il primo dito vivo prende il colpo anche quando grattiamo con un altro.
// Il danno assorbito da crema, smalto o impianto non è uno stato perso.
export function nailImpact(current,steps,degrade){
  const nails=current.slice();
  let hits=0;
  for(let i=0;i<steps;i++){
    const n=nails.findIndex(v=>v.state!=="morta");
    if(n<0)break;
    const before=nails[n];
    nails[n]=degrade(before,1);
    if(before.state!==nails[n].state)hits++;
  }
  return {nails,hits};
}
