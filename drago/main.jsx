import {createRoot} from 'react-dom/client';
import {useState,useRef,useSyncExternalStore} from 'react';
import {Tooth,Mask} from '../src/components/scratch/DragonArt.jsx';
import {draw,play,getDay,dayKey,limit,decodeRound,inviteUrl} from './daily.js';
import '../src/components/scratch/night.css';
import './style.css';

const today=dayKey(),requested=new URLSearchParams(location.search).get('giorno'),day=getDay(requested,today);
const store='grattini-drago-v1:'+day,board=draw(day);
function onInviteChange(update){
  window.addEventListener('hashchange',update);
  return ()=>window.removeEventListener('hashchange',update);
}
const readInvite=()=>new URLSearchParams(location.hash.slice(1)).get('sfida');
const date=day.split('-').reverse().slice(0,2).join('/');
const read=()=>{try{const a=JSON.parse(localStorage.getItem(store));return Array.isArray(a)?a:[]}catch{return []}};
const rules={gold:'Oro +7',ruby:'Rubino · tutto l’oro vale doppio',fire:'Fuoco! Al secondo perdi tutto',incense:'Incenso · spegne un fuoco'};

function Seal({index,open,done,mark}){
 const ref=useRef(null);
 const move=e=>{
   const prev=ref.current;
   if(!prev||prev.id!==e.pointerId)return;
   const node=e.currentTarget,canvas=node.querySelector('canvas'),r=node.getBoundingClientRect();
   const x=(e.clientX-r.left)*100/r.width,y=(e.clientY-r.top)*100/r.height;
   const c=canvas.getContext('2d');
   if(prev.distance===0 && Math.hypot(x-prev.x,y-prev.y)<5)return;
   c.globalCompositeOperation='destination-out';c.lineCap='round';c.lineWidth=35;
   c.beginPath();c.moveTo(prev.x,prev.y);c.lineTo(x,y);c.stroke();
   prev.distance+=Math.hypot(x-prev.x,y-prev.y);prev.x=x;prev.y=y;
   if(prev.distance>=53){ref.current=null;mark(index)}
 };
 const start=e=>{
   if(e.button!==0||ref.current)return;
   const node=e.currentTarget,r=node.getBoundingClientRect();
   node.setPointerCapture(e.pointerId);
   ref.current={id:e.pointerId,x:(e.clientX-r.left)*100/r.width,y:(e.clientY-r.top)*100/r.height,distance:0};

 };
 const foil=canvas=>{
   if(!canvas)return;
   const c=canvas.getContext('2d'),g=c.createLinearGradient(0,0,100,80);
   ['#8589b8','#d0d5f3','#fffbfc','#afaad9','#edeaff','#acc5fa','#867fbd'].forEach((col,i)=>g.addColorStop(i/6,col));
   c.globalCompositeOperation='source-over';c.fillStyle=g;c.fillRect(0,0,100,100);
   c.fillStyle='#21133720';for(let i=0;i<100;i+=4)c.fillRect(0,i,100,1);
   c.fillStyle='#25204e';c.font='bold 30px monospace';c.textAlign='center';c.fillText(String(index+1),50,60);
 };
 return <button className="tile97" disabled={done||open} aria-label={'Dente '+(index+1)+(open?' · '+rules[board[index].kind]:'')}
   onPointerDown={start} onPointerMove={move} onPointerUp={e=>{if(ref.current?.id===e.pointerId){ref.current=null;mark(index)}}}
   onLostPointerCapture={()=>{ref.current=null}}
   onClick={e=>{if(e.detail===0)mark(index)}}>
   {(open||!done)&&<span aria-hidden><Tooth unit="" tile={board[index]}/></span>}
   {!open&&<canvas ref={foil} width="100" height="100" aria-hidden/>}
 </button>
}
function Moves({label,picks,loot}){
 return <div className="moves"><span>{label}</span>
   {Array.from({length:limit},(_,i)=>{
     const n=picks[i],tile=board[n];
     return tile?<span className="move" key={i} aria-label={'Dente '+(n+1)+' · '+rules[tile.kind]} title={rules[tile.kind]}>
       <Tooth unit="" tile={tile}/><small>{n+1}</small>
     </span>:<span className="skip" key={i}>–</span>
   })}
   <strong>{loot} PT</strong>
 </div>
}
function Drago(){
 const invite=useSyncExternalStore(onInviteChange,readInvite);
 const rival=day===requested?decodeRound(board,invite):null;
 const [actions,setActions]=useState(read),[fallback,show]=useState(''),[hint,setHint]=useState('');
 const {done,heat,picks,loot,ruby}=play(board,actions);
 const add=n=>setActions(prev=>{
   const state=play(board,prev);
   if(state.done||state.picks.includes(n))return prev;
   const a=[...prev,n];
   try{localStorage.setItem(store,JSON.stringify(a))}catch{}
   return a;
 });
 const bust=heat===2;
 const outcome=bust?'Il Drago si è svegliato!':done?(loot?'Bottino al sicuro!':'Niente oro stavolta.'):picks.length?rules[board[picks.at(-1)].kind]:'Tocca o gratta un dente';
 const verdict=rival&&done?(loot===rival.loot?'Pareggio':loot>rival.loot?'Hai vinto la sfida!':'Sfida persa'):null;
 const share=async()=>{
   const url=inviteUrl(location.href,day,board,actions);
   const text=(bust?'Ho svegliato il Drago. Zero punti.':loot===56?'Ho fatto il massimo, 56 punti.':loot?'Mi porto a casa '+loot+' punti.':'Niente oro, zero punti.')+
     ' Stessi denti, cinque grattate. '+(loot===56?'Riesci a pareggiare?':'Riesci a battermi?');
   if(navigator.share){try{await navigator.share({title:"Grattini",text,url});return}catch(e){if(e.name==='AbortError')return}}
   try{await navigator.clipboard.writeText(text+' '+url);setHint('Sfida copiata!')}catch{show(text+' '+url)}
 };
 return <main>
   <header><a href="../">GRATTINI</a><span>SFIDA DEL {date}</span></header>
   <h1>Non svegliare <em>il Drago.</em></h1>
   {rival&&done?<div className="scoreboard" aria-label="Risultati della sfida">
      <Moves label="Tu" picks={picks} loot={loot}/><Moves label="Rivale" {...rival}/>
    </div>:<p>{rival&&<b className="target">{rival.loot===56?'Record da eguagliare':'Punteggio da battere'} · {rival.loot} PT</b>}
      Hai 5 grattate. Al secondo fuoco perdi tutto.<br/>Puoi fermarti appena trovi l’oro.</p>}
   <section aria-label="Bocca del Drago" className="night97 dragon97" data-heat={heat}>
    <Mask/><div className="throat97"/><div className="jaw97"/>
    <div className="teeth97">{board.map((_,i)=><Seal key={i} index={i} open={picks.includes(i)} done={done} mark={add}/>)}</div>
    <div className="ticker97"><span>FUOCHI {heat}/2</span><strong>{ruby?'×2 · ':''}{loot} PT</strong><span>GRATTATE {picks.length}/{limit}</span></div>
   </section>
   <div role="status">{verdict||outcome}</div>
   {done?<div className="row"><a className="action" href="../">Gioco completo</a><button onClick={share}>{hint||'Sfida un amico'}</button></div>:
     <button className="action" disabled={!loot} onClick={()=>add('stop')}>{loot?'Mi fermo con '+loot+' punti':'Trova l’oro'}</button>}
   {fallback&&<textarea readOnly value={fallback} onFocus={e=>e.target.select()} aria-label="Copia la sfida"/>}
   {done?<p>Stessi denti per tutti. Una sfida nuova ogni giorno.<br/>{day!==today&&<a href="./">Apri la sfida di oggi</a>}</p>:
    <aside>{['gold','ruby','incense'].map((kind,i)=><div key={kind}><Tooth unit="" tile={{kind,amount:7}}/>{['Oro +7','Oro ×2','−1 fuoco'][i]}</div>)}</aside>}
   <footer><a href="../press/">Scopri Grattini</a> · Solo punti fittizi</footer>
 </main>
}
createRoot(document.getElementById('root')).render(<Drago/>);
