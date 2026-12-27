import {useState} from "react";
import {Asset} from "../Asset.jsx";
import {GRATTATORE_DEFS,ITEM_DEFS} from "../../data/items.js";
import {findPair,hasPart,recipeBlock,recipes} from "../../utils/crafting.js";
import {ticketPairs,synergyChips} from "../../utils/ticketSynergies.js";
import "./pairs.css";

const pieces=["bottone","cerotto","erba","sigaretta","cremaRinforzante","discoRotto","coltelloAffilato","smalto","disinfettante","bullone","chiaveOttone","moneta_argento","ottone","ficheBlu","minFortune1","riggedDice"];
const sketches=["ditale","sigarettaErba","benda","fasciaPolso","plettro","timbroVincente","sieroRicrescita","guantoFerro"];
const partName=id=>(ITEM_DEFS[id]||GRATTATORE_DEFS[id])?.name.replace(" Rinforzante","")||"?";
function Sketch({id}){
  if(!id)return <i className="nb-unknown">?</i>;
  const part=pieces.indexOf(id);
  const i=part<0?sketches.indexOf(id):part;
  if(id==="retino")return <svg viewBox="0 0 72 72" fill="none" stroke="#26205e" strokeWidth="2" aria-hidden="true">
    <g transform="rotate(-16 36 36)"><rect x="11" y="12" width="50" height="48" rx="3"/>
      {Array.from({length:64},(_,n)=><circle key={n} cx={15+(n%8)*6} cy={15+Math.floor(n/8)*6} r={.7+(n%8)*.21} stroke="none" fill="#26205e"/>)}</g></svg>;
  if(i<0)return <Asset id={"item-"+id} size={65} pixel={false}/>;
  return <i className="nb-sketch" aria-hidden="true" data-sheet={part<0?"result":"part"}
    style={{backgroundPosition:(i%4)*100/3+"% "+Math.floor(i/4)*100/(part<0?1:3)+"%"}}/>;
}

function Diagram({parts,labels,output,player,effect}){
  return <div className="nb-equation">
    {parts.map((id,i)=><div key={i} data-missing={!effect&&!!id&&!hasPart(player,id)}>
      <Sketch id={id}/><span>{labels?.[i]||partName(id)}</span></div>)}
    {!effect&&<div><Sketch id={output?.id}/><span>{output?"Risultato":"Da scoprire"}</span></div>}
  </div>;
}

export function PairBook({player,onPrepare,suggested=null,onBack}){
  const [picked,select]=useState(suggested);
  const [done,mark]=useState(null);
  const [effects,toggle]=useState(false);
  const [page,go]=useState(0);
  const live=synergyChips(player);
  const linked=id=>live.find(c=>c.key==="pair-"+id);
  const seen=r=>player.godMode||player.knownPairs?.includes(r.id)||!!linked(r.id);
  const learned=r=>player.knownRecipes?.includes(r.id);
  const list=effects?ticketPairs:recipes;
  const known=effects?seen:learned;
  const entry=picked?findPair(picked):list[page];
  const visible=entry&&(done==="ok"||known(entry));
  const block=recipeBlock(player,effects?null:entry);
  const open=(i,isEffect=effects)=>{go(i);toggle(isEffect);select(null);mark(null)};
  const attempt=()=>{
    if(!onPrepare||done)return;
    if(block){mark("fail");return;}
    onPrepare(entry);mark("ok");go(recipes.indexOf(entry));
  };
  return <section className="pairbook" aria-label="Quaderno degli esperimenti">
    <nav aria-label="Sezioni del quaderno">
      <button aria-pressed={!effects} onClick={()=>open(0,false)}>Ricette　{recipes.filter(learned).length}/{recipes.length}</button>
      <button aria-pressed={effects} onClick={()=>open(0,true)}>Abbinamenti　{ticketPairs.filter(seen).length}/{ticketPairs.length}</button>
    </nav>
    <div className="nb-bind">
      <div className="nb-index">
        <h3>{effects?"Coppie speciali":"I miei esperimenti"}</h3>
        <p>{effects?"Tieni un grattatore insieme a una pedina attiva o a una reliquia.":"Trascina un pezzo sull’altro nello zaino. Se sbagli, li tieni entrambi."}</p>
        <div>{list.map((r,i)=>{
          const discovered=known(r);
          const id=effects?r.token||r.relic:r.id;
          return <button key={r.id} aria-pressed={entry===r} onClick={()=>open(i)}>
            <small>0{i+1}</small><Sketch id={discovered?id:(effects?r.tools[0]:r.parts[0])}/>
            <span>{discovered?r.name:"+  ?"}</span></button>;
        })}</div>
      </div>
      <article key={effects+"-"+page+"-"+done+"-"+!!picked} aria-live="polite">
        <header><span>{picked&&!done?"Prova":effects?"Abbinamento":"Ricetta"} {entry?"0"+(list.indexOf(entry)+1):""}</span>
          <b>{done==="ok"?"Creato":done==="fail"?"Nessun consumo":visible?(effects?linked(entry.id)?.label||"Annotato":entry.tag):"Al buio"}</b></header>
        <h3>{visible?entry.name:done?"Non si combinano":picked?"Cosa ne esce?":"Appunto incompleto"}</h3>
        {effects ? <>
          <Diagram player={player} effect parts={[entry.tools[0],visible?entry.token||entry.relic:null]}
            labels={[visible?entry.tools.map(partName).join(" o "):partName(entry.tools[0]),visible?entry.partner:"?"]}/>
          <p>{visible?entry.tip:"Prova questo attrezzo con "+(entry.token?"una pedina diversa.":"una reliquia.")+" Quando la coppia compare in Effetti, la ritrovi qui."}</p>
        </> : <>
          <Diagram player={player} parts={picked||(visible?entry.parts:[entry.parts[0],null])} output={visible?entry:null}/>
          <p>{done==="fail"?(entry?block+". Hai tenuto i pezzi.":"Prova un’altra coppia. I due pezzi sono ancora nello zaino."):visible?entry.desc:picked?"I pezzi si consumano solo se la prova riesce.":"Ho disegnato il primo pezzo. Con cosa potrei combinarlo?"}</p>
        </>}
        <footer>
          {done?<button onClick={()=>done==="ok"?open(page):onBack()}>{done==="ok"?"Vedi ricetta":"Riprova nello zaino"}</button>:picked?<><button onClick={onBack}>Annulla</button><button disabled={!onPrepare} onClick={attempt}>Prova</button></>:<>
            <button aria-label="Pagina precedente" onClick={()=>open((page+list.length-1)%list.length)}>←</button>
            {effects||!visible?<button onClick={onBack}>Torna allo zaino</button>:
              <button disabled={!!block||!onPrepare} onClick={()=>select(entry.parts)}>{block||(!onPrepare?"Prepara sulla mappa":"Prepara")}</button>}
            <button aria-label="Pagina successiva" onClick={()=>open((page+1)%list.length)}>→</button></>}
        </footer>
      </article>
    </div>
  </section>;
}
