import {useState} from "react";
import {Asset} from "../Asset.jsx";
import {KBtn} from "../kit/Kit.jsx";
import {GRATTATORE_DEFS,ITEM_DEFS} from "../../data/items.js";
import {findPair,hasPart,recipeBlock,recipes} from "../../utils/crafting.js";
import "./pairs.css";

function Parts({player,parts,result,trial=false}){
  return <div className="pairparts">{parts.map((id,i)=>{
    const def=ITEM_DEFS[id]||GRATTATORE_DEFS[id];
    return <div key={i} data-missing={!trial&&!hasPart(player,id)}>
      <Asset id={"item-"+id} size={57} emoji={def.emoji}/>
      <span>{def.name.replace(" Rinforzante","")}</span>
    </div>;
  })}<div className="pair-output">{result?<Asset id={"item-"+result.id} size={62} emoji={result.emoji}/>:<b style={{fontSize:54}}>?</b>}<span>Risultato</span></div></div>;
}

export function PairBook({player,onPrepare,suggested=null,onBack}){
  const [picked,select]=useState(suggested);
  const [done,mark]=useState(null);
  const learned=recipes.filter(r=>player.knownRecipes?.includes(r.id));
  const help=onPrepare?"Trascina un pezzo sopra un altro nello zaino. Qui restano solo le tue scoperte.":"Puoi fare esperimenti sulla mappa o dal tabaccaio.";
  if(picked){
    const r=findPair(picked);
    const result=done==="ok"?r:null;
    const known=r&&learned.includes(r);
    const attempt=()=>{
      if(!onPrepare||recipeBlock(player,r)){mark("fail");return;}
      onPrepare(r);
      mark("ok");
    };
    return <section className="pairbook">
      <div role="status">{result?"È nello zaino. La ricetta è nel quaderno.":done?"Hai ancora entrambi i pezzi.":"Solo se funziona userai entrambi i pezzi."}</div>
      <div className="pairstrip single"><article data-active="true">
        <header><span>Quaderno</span><b>{result?"Creato":done?"Tentativo":known?"Già scoperta":"Al buio"}</b></header>
        <h3>{result?.name||(done?"Non si combinano":known?r.name:"Cosa ne viene fuori?")}</h3>
        <Parts player={player} parts={picked} result={result||(known?r:null)} trial/>
        <p>{result?.desc||(done?"Prova con un altro pezzo.":known?r.desc:"Se non funziona, rimetti tutto nello zaino.")}</p>
        <footer>{done?<KBtn size="small" onClick={()=>{mark(null);select(null)}}>Apri il quaderno</KBtn>:<>
          <KBtn size="small" kind="dark" onClick={onBack}>Annulla</KBtn>
          <KBtn size="small" disabled={!onPrepare} onClick={attempt}>Prova</KBtn></>}</footer>
      </article></div>
    </section>;
  }
  return <section className="pairbook">
    <div role="status">{help}</div>
    <div className={"pairstrip"+(learned.length<=1?" single":"")}>
      {!learned.length&&<article><header>Quaderno degli esperimenti</header><h3>Prima pagina bianca</h3>
        <p>Quando due pezzi funzionano insieme, qui trovi la ricetta per rifarli. Se sbagli, tieni tutto.</p>
        <footer><KBtn size="small" onClick={onBack}>Torna allo zaino</KBtn></footer></article>}
      {learned.map((r,i)=>{
        const block=recipeBlock(player,r);
        return <article key={r.id}>
          <header><span>0{i+1} / {r.tag}</span><b>Scoperta</b></header>
          <h3>{r.name}</h3><Parts player={player} parts={r.parts} result={r}/>
          <p>{r.desc}</p>
          <footer><KBtn size="small" disabled={!!block||!onPrepare} onClick={()=>select(r.parts)}>{block||"Prepara"}</KBtn></footer>
        </article>;
      })}
    </div>
  </section>;
}
