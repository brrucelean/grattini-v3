import {KBtn,KWindow} from "../kit/Kit.jsx";
import {Asset} from "../Asset.jsx";
import {NailIcon,nailLabel} from "../shell/NailArt.jsx";
import {sideGroups} from "../../utils/handSide.js";
import "./care.css";

const names=["Pollice","Indice","Medio","Anulare","Mignolo"];
const sides={sx:"Sinistra",dx:"Destra",piede:"Piede"};
const digit=(group,i)=>group.key==="piede"?"Alluce":names[i]+" "+(group.key==="sx"?"sinistro":"destro");

export function NailPickModal({item,result,nails,activeNail,canPick,onPick,onStore,onCancel,onDone}){
  const groups=sideGroups(nails);
  const close=result?onDone:item.fromZaino?onCancel:onStore;
  const after=result&&nails[result.index];
  const target=result&&groups.find(g=>g.items.includes(result.index));
  const charges=after&&(item.itemId==="smalto"?after.smalto:(after.cremaHP||0)-(result.before.cremaHP||0));
  return <KWindow bare title={item.name} z={99998} onClose={close}>
    <section className="care-kit" data-result={!!result} data-tilt="">
      <header><Asset id={"item-"+item.itemId} size={86} pixel={false}/>
        <div><small>{result?digit(target,target.items.indexOf(result.index)):item.fromZaino?"Dallo zaino":"Hai trovato"}</small>
          <h2>{item.name}</h2></div>
        <KBtn size="small" kind="plain" onClick={close}>{result?"Chiudi ×":item.fromZaino?"Annulla":"Metti nello zaino"}</KBtn>
      </header>
      {after?<div className="care-result" role="status">
        <div className="care-sample"><NailIcon nail={result.before} size={88}/><small>Prima</small></div>
        <span aria-hidden="true">→</span>
        <div className="care-sample"><NailIcon nail={after} size={104}/><small>Ora</small></div>
        <div><b>{result.text}</b>
          {charges>0&&<div className="care-charges" aria-hidden="true">{Array.from({length:charges},(_,i)=><i key={i} style={{animationDelay:i*95+"ms"}}/>)}</div>}
          {item.itemId==="smalto"&&<p>Ogni colpo diretto consuma uno strato.</p>}
        </div>
      </div>:<>
        <p>{item.desc}</p>
        <div className="care-hands">{groups.map(g=><fieldset key={g.key}><legend>{sides[g.key]}</legend>
          {g.items.map((index,j)=>{
            const n=nails[index],active=index===activeNail;
            return <button key={index} className="md-nail" type="button" disabled={!canPick(n)}
              aria-label={digit(g,j)+", "+nailLabel(n)+(active?", in uso":"")} onClick={()=>onPick(index,n)}>
              <small>{g.key==="piede"?"Alluce":names[j]}</small><NailIcon nail={n} size={66}/>
              <span>{nailLabel(n)}</span>{active&&<b>In uso</b>}
            </button>
          })}
        </fieldset>)}</div>
      </>}
    </section>
  </KWindow>;
}
