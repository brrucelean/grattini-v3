import {useEffect,useState} from "react";
import {useIsMobile} from "../../hooks/useIsMobile.js";
import {useNailHandlers} from "../../hooks/useNailHandlers.js";
import {degradeNailObj,healDamagedNails} from "../../utils/nail.js";
import {KEYFRAMES,EFFECTS_CSS} from "../../styles/animations.js";
import {AudioEngine} from "../../audio.js";
import {RunBar} from "../shell/RunBar.jsx";
import {NailRail} from "../shell/NailRail.jsx";
import {CombatView} from "../CombatView.jsx";

const fresh=()=>({money:200,nails:Array.from({length:5},()=>({state:"sana",scratchCount:0})),
  activeNail:0,items:[],grattatori:[],relics:[],scratchCards:[]});
export default function Trial(){
  const {vw,vh,scale}=useIsMobile();
  const [player,setPlayer]=useState(fresh);
  const [won,setWon]=useState(false);
  const {handleCombatCellScratch}=useNailHandlers({player,updatePlayer:setPlayer});
  const lost=player.nails.every(n=>n.state==="morta");
  useEffect(()=>{document.title="Grattini · Il Broker";return AudioEngine.bindUI()},[]);
  const damage=count=>setPlayer(p=>{
    const nails=[...p.nails];
    for(let i=0;i<count;i++){
      const n=nails.findIndex(v=>v.state!=="morta");
      if(n>=0)nails[n]=degradeNailObj(nails[n],1);
    }
    return {...p,nails};
  });
  return <div style={{position:"fixed",inset:0,display:"grid",placeItems:"center",background:"#080b10",overflow:"hidden"}}>
    <style>{KEYFRAMES+EFFECTS_CSS+" *{box-sizing:border-box}"}</style>
    <div style={{width:vw,height:vh,scale:String(scale),position:"absolute",display:"flex",flexDirection:"column",overflow:"hidden"}}>
      <RunBar player={player} hideInventoryButton/>
      <div style={{display:"flex",flex:1,minHeight:0}}>
        <NailRail nails={player.nails} activeNail={player.activeNail} onSelectNail={i=>setPlayer(p=>({...p,activeNail:i}))}/>
        <div style={{flex:1,display:"flex",minWidth:0}}>
          {lost||won?<div className="bk" style={{display:"grid",placeContent:"center",textAlign:"center"}}>
            <h1>{won?"Conto saldato":"Non hai più unghie"}</h1>
            <button className="bk-sign" onClick={()=>{setPlayer(fresh());setWon(false)}}>Riprova il duello　▶</button>
          </div>:<CombatView enemy={{name:"Il Broker",isBoss:true}} player={player} onCellScratch={handleCombatCellScratch}
            onNailDamage={damage} onNailHeal={n=>setPlayer(p=>({...p,nails:healDamagedNails(p.nails,n)}))}
            onEnd={()=>setWon(true)}/>}
        </div>
      </div>
    </div>
  </div>;
}
