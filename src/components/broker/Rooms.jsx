import {CastPortrait} from "../cast/CastPortrait.jsx";
import {Booth} from "./Booth.jsx";
import {Sign} from "../PixelIcon.jsx";
import {GLOVE_SHIELD} from "../../utils/duelTactics.js";
import {attackTerms,lineFor} from "./ledger.js";


export const rooms={
  boss:{location:"SPORTELLO 01",time:"FUORI ORARIO",voice:"«I soldi li può tenere in tasca. Le mani, invece, le voglio vedere.»",action:"Appoggia le mani",plan:"sullo scontrino",heading:"Ordini di esecuzione"},
  romanaccio:{location:"TAXI 312",time:"TARIFFA NOTTURNA",voice:"«Dietro se sta più larghi. E da lì lo vedi bene quanto gira.»",action:"Sali sul taxi",plan:"sul tassametro",heading:"Tassametro"},
  napoletano:{location:"TAVOLO 04",time:"PORTA DI SERVIZIO",voice:"«Tu conta le carte. A contare le mani ci penso io.»",action:"Siediti al tavolo",plan:"sul tavolo",heading:"Quattro mani"},
  drago:{location:"BOTTEGA 88",time:"ULTIMA APERTURA",voice:"«Ho sentito il rumore delle tue monete quattro quartieri fa.»",action:"Alza la serranda",plan:"sulle scaglie",heading:"Il respiro del drago"},
};

export function Room({boss,hit,focus,speaking,intro,attack,shield=0}){
  if(boss==="boss")return <Booth {...{hit,focus,speaking}}/>;
  const driver=boss==="romanaccio", dragon=boss==="drago";
  return <div className={'bk-booth r-room'+(hit?' hit':'')+(attack?' r-danger':'')} aria-hidden>
    <div className="r-far"/>
    {driver&&<><i className="r-streak"/><i className="r-streak second"/><i className="r-cab"/></>}
    <div className="r-actor">
      <CastPortrait id={boss} size="100%" className="r-bust"/>
    </div>
    {driver&&<><i className="r-taxi">TAXI</i><div className="r-meter">312<span>ROMA</span></div></>}
    {boss==="napoletano"&&<><div className="r-felt"/><div className="r-shadow">{[0,1,2,3].map(i=><i key={i}/>)}</div></>}
    {dragon&&<><div className="r-breath"/><div className="r-shutter"/>
      {!intro&&<div className="r-scales">{Array.from({length:10},(_,i)=><i key={i} style={{"--gold":Math.min(100,Math.max(0,shield*10-i*100))+"%"}}/>)}</div>}
    </>}
    <div className="bk-glass"/>
  </div>;
}

function Printer({jam}) {
  return <div className="bk-printer" aria-hidden><i/>OLIVETTA<span>{jam?"INCEPPATA":"IN LINEA"}</span><b/></div>;
}
export function EntranceObject({boss}){
  if(boss==="boss")return <div className="bk-machine"><Printer/><div className="bk-stub">N° 0001　•　23.59</div></div>;
  if(boss==="napoletano")return <div className="r-extra" aria-hidden>IV</div>;
  return null;
}

export function Forecast({tear,boss,enemyPlan,activeEx,terms,receipt,turn,end,win,jam}){
  let shieldLeft=terms.firstShield;
  const rows=enemyPlan.map((card,i)=>{
    const done=end||win||i<activeEx;
    const voided=win&&i>=activeEx&&receipt.rows[i]!=="Parata perfetta";
    const forecast=lineFor(card,{...terms,firstShield:shieldLeft});
    const effect=receipt.rows[i]||(forecast==="Colpo protetto" && terms.immune && !shieldLeft ?
      "Guanto · scudo +"+GLOVE_SHIELD : forecast);
    const stopped=receipt.extraStopped && i===3;
    const torn=tear && i===activeEx && !done;
    if(!torn&&!done&&effect==="Colpo protetto")shieldLeft=false;
    const value=stopped?"Annullata":torn?"Strappo pronto":voided?"Annullato":receipt.loss[i]?"−€"+receipt.loss[i]:effect;
    return <div key={i} data-tear={stopped||torn||effect==="Strappata"} className={'bk-order'+(done?' done':i===activeEx?' now':'')+(receipt.loss[i]?' loss':effect==='Parata perfetta'?' saved':'')} aria-current={!done&&i===activeEx?"step":undefined}>
      <i aria-hidden>{voided?"–":done?"✓":i===activeEx?"▶":"0"+(i+1)}</i>
      {card.category==="DENARO" ? <span className="duel-sign duel-heal">
        <svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
          <path d="M9 2h6v7h7v6h-7v7H9v-7H2V9h7Z" stroke="#102435" strokeWidth="2"/>
        </svg>Cura</span> : <Sign category={card.category}/>}
      <div className="r-instruction"><b>{card.name}</b><span>{value}</span></div>
    </div>;
  });
  const printer=boss==="boss";
  const taxi=boss==="romanaccio";
  const current=enemyPlan[activeEx];
  const risk=!tear&&(taxi||printer)&&!end&&!win&&["stealMoney","steal"].includes(current?.effect)
    ? Math.min(terms.loot,attackTerms(current,terms.fury,terms.elite,terms.theftMultiplier).stealVal) : 0;
  return <div className={"bk-audit"+(jam?" jam":"")} aria-label="Mosse dell'avversario">
    {printer?<Printer jam={jam}/>:<header className="r-panel">
      <span>{rooms[boss].heading}</span>
      <strong>{taxi?risk?"Rischi €"+risk:"€0":boss==="napoletano"?"I  II  III  IV":terms.fury?"Furia":"金"}</strong>
    </header>}
    <div className="bk-roll">
      <div className="bk-slip" key={turn}>
        {printer&&<header>{risk?"PARA · SALVA €"+risk:"ORDINI DI ESECUZIONE"} <span>N° {String(turn).padStart(3,"0")}</span></header>}
        {rows}
        {boss==="napoletano"&&<footer>{receipt.extraStopped?"Quarta annullata":"Tre tipi diversi fermano la quarta"}</footer>}
        {printer&&<footer><i/> CASSA　•　23.59</footer>}
      </div>
    </div>
  </div>;
}
