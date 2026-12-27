import {BIOMES,BOSS_MIN_MONEY,BOSS_SPRITE} from "../../data/biomes.js";
import {assetUrl} from "../../assets/registry.js";
import {CastPortrait} from "../cast/CastPortrait.jsx";
import {rooms} from "./Rooms.jsx";
import "./trial.css";
import {useEffect,useState} from "react";
import {useIsMobile} from "../../hooks/useIsMobile.js";
import {useNailHandlers} from "../../hooks/useNailHandlers.js";
import {degradeNailObj,healDamagedNails} from "../../utils/nail.js";
import {KEYFRAMES,EFFECTS_CSS} from "../../styles/animations.js";
import {AudioEngine} from "../../audio.js";
import {RunBar} from "../shell/RunBar.jsx";
import {FingerCursor} from "../shell/FingerCursor.jsx";
import {NailRail} from "../shell/NailRail.jsx";
import {CombatView} from "../CombatView.jsx";

const fresh=money=>({money,nails:Array.from({length:5},()=>({state:"sana",scratchCount:0})),
  activeNail:0,items:[],grattatori:[],relics:[],scratchCards:[]});
const cast={
  vecchio:"Nonno Carmelo",tabaccaio:"Il Tabaccaio",locanda:"La Locandiera",pedinaro:"Il Pedinaro",ladro:"Il Ladro",
  spacciatore:"Lo Spacciatore",poliziotto:"Il Poliziotto",miniboss:"Il Buttafuori",chirurgo:"Il Chirurgo",macellaio:"Il Macellaio",
  anziana:"L’Anziana",sacerdote:"Il Sacerdote",stregone:"Lo Stregone",maestroTe:"Il Maestro del tè",guantaio:"La Guantaia",
  mendicante:"Il Mendicante",bambino:"Il Bambino",streamer:"Lo Streamer",evento:"Il Vecchio misterioso",
};
function Index({choose}){
  const [actor,setActor]=useState(null);
  return <section className="try-index">
    <header><span>GRATTINI　/　RETROBOTTEGA</span>
      <button onClick={()=>setActor(actor?null:"vecchio")}>{actor?"I quattro duelli":"Sfoglia il cast"}　▶</button></header>
    {actor?<div className="try-cast">
      <CastPortrait id={actor} size={535} key={actor}/>
      <div><h1>{cast[actor]}</h1>
        <div className="try-print">{Object.keys(cast).map(id=><button key={id} aria-label={cast[id]} aria-pressed={id===actor}
          onClick={()=>setActor(id)} onFocus={()=>setActor(id)} onPointerEnter={()=>setActor(id)}>
            <img src={assetUrl("spr-"+id)} alt=""/></button>)}</div>
      </div>
    </div>:<>
    <h1>Scegli il duello</h1>
    <div className="try-list">{BIOMES.map(({boss,id})=>{
      const key=BOSS_SPRITE[boss];
      return <button key={id} onClick={()=>choose(id)}>
        <span>0{id+1}　/　{rooms[key].location}</span>
        <CastPortrait id={key} size="100%"/>
        <strong>{boss}</strong>
      </button>;
    })}</div>
    <footer>Inizi con cinque unghie sane. Premi Esc per tornare alla scelta.</footer>
    </>}
  </section>;
}
export default function Trial(){
  const [biome,choose]=useState(null);
  const title=biome===null?"I quattro duelli":BIOMES[biome].boss;
  const {vw,vh,scale}=useIsMobile();
  useEffect(()=>{
    document.title="Grattini · "+title;
    const back=e=>{if(e.key==="Escape"&&!document.querySelector(".bk-drawer"))choose(null)};
    window.addEventListener("keydown",back);
    return ()=>window.removeEventListener("keydown",back);
  },[title]);
  useEffect(()=>AudioEngine.bindUI(),[]);
  return <div style={{position:"fixed",inset:0,display:"grid",placeItems:"center",background:"#080b10",overflow:"hidden"}}>
    <style>{KEYFRAMES+EFFECTS_CSS+" *{box-sizing:border-box}"}</style>
    <div style={{width:vw,height:vh,scale:String(scale),position:"absolute",display:"flex",flexDirection:"column",overflow:"hidden"}}>
      {biome===null?<Index choose={choose}/>:<Match boss={title} back={()=>choose(null)}/>}
    </div>
  </div>;
}
function Match({boss,back}){
  const [player,setPlayer]=useState(()=>fresh(BOSS_MIN_MONEY[boss]));
  const [won,setWon]=useState(false);
  const {handleCombatCellScratch}=useNailHandlers({player,updatePlayer:setPlayer});
  const lost=player.nails.every(n=>n.state==="morta");

  const damage=count=>setPlayer(p=>{
    const nails=[...p.nails];
    for(let i=0;i<count;i++){
      const n=nails.findIndex(v=>v.state!=="morta");
      if(n>=0)nails[n]=degradeNailObj(nails[n],1);
    }
    return {...p,nails};
  });
  return <>
      <button className="try-back" onClick={back}>◀　Duelli</button>
      <FingerCursor state={player.nails[player.activeNail].state}/>
      <RunBar player={player} hideInventoryButton/>
      <div style={{display:"flex",flex:1,minHeight:0}}>
        <NailRail wearMode="combat" nails={player.nails} activeNail={player.activeNail} onSelectNail={i=>setPlayer(p=>({...p,activeNail:i}))}/>
        <div style={{flex:1,display:"flex",minWidth:0}}>
          {lost||won?<div className="bk" style={{display:"grid",placeContent:"center",textAlign:"center"}}>
            <h1>{won?"Conto saldato":"Non hai più unghie"}</h1>
            <button className="bk-sign" onClick={()=>{setPlayer(fresh(BOSS_MIN_MONEY[boss]));setWon(false)}}>Riprova il duello　▶</button>
          </div>:<CombatView enemy={{name:boss,isBoss:true}} player={player} onCellScratch={handleCombatCellScratch}
            onNailDamage={damage} onNailHeal={n=>setPlayer(p=>({...p,nails:healDamagedNails(p.nails,n)}))}
            onEnd={()=>setWon(true)}/>}
        </div>
      </div>
  </>;
}
