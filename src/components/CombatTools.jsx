import {Asset} from "./Asset.jsx";
import {Tooltip} from "./Tooltip.jsx";
import {combatToolAllowed} from "../utils/grattatore.js";
import "./combatTools.css";

const descriptions={
  atkBoost:"Il prossimo Attacco infligge il 50% di danni in più.",
  guaranteedParry:"Prima parata a tempo perfetta, una volta per duello.",
  widePerfect:"Zona blu più larga. Resta in mano fino a fine duello.",
  bossShield:"Ogni colpo fisico non parato dà 8 di scudo al boss. Il guanto salva le unghie, ma non il bottino.",
};

export function CombatTools({player,boss,onEquip,locked,committed,parryUsed}){
  const tools=player.grattatori||[];
  const active=player.equippedGrattatore;
  const eligible=tools.map((tool,index)=>({tool,index})).filter(({tool})=>combatToolAllowed(tool,boss));
  const idle=active&&!combatToolAllowed(active,boss);
  const note=idle
    ? active.effect==="bossShield"?"Il Guanto da Boss funziona solo contro i boss. Qui gratti con l’unghia.":active.name+" resta per i biglietti. Qui gratti con l’unghia."
    : committed?.effect==="bossShield"?descriptions.bossShield
    : committed?"In mano fino a fine duello. Si consuma un uso."
    : active?.effect==="guaranteedParry"&&parryUsed?"Hai già usato la parata automatica in questo duello."
    : active?descriptions[active.effect]
    : eligible.length?"Scegli un attrezzo prima di grattare.":"Gratti con l’unghia. Gli attrezzi da biglietto non si consumano.";
  return <section className="st-tray duel-kit" aria-label="Attrezzi da duello">
    <span className="k-label">Attrezzi da duello</span>
    {eligible.length>0&&<div className="st-tools">
      {eligible.map(({tool:g,index})=>{
        const chosen=active?.inventoryIdx===index;
        const spent=g.effect==="guaranteedParry"&&parryUsed;
        const uses=g.usesLeft+(g.usesLeft===1?" uso":" usi");
        return <Tooltip key={g.id+index} title={g.name}
            text={spent?"Hai già parato automaticamente. Il guanto torna disponibile al prossimo duello.":descriptions[g.effect]+" "+uses+(chosen&&!locked?". Clicca per posarlo.":".")}>
          <button type="button" className="st-tool" data-tool={g.id} data-audio="item" aria-pressed={chosen}
            aria-label={g.name+", "+uses+(chosen?", in mano":"")} disabled={locked||(!chosen&&spent)}
            onClick={()=>onEquip?.(index)}>
            <Asset id={"item-"+g.id} size={44} emoji={g.emoji}/>
            <span>{g.name}</span><small>{spent?"Già usato":uses}</small>
          </button>
        </Tooltip>;
      })}
    </div>}
    <p role="status">{note}</p>
  </section>;
}
