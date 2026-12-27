import {getStored,setStored,STORAGE_KEYS} from "../../utils/storage.js";

import {expose} from "./film.js";
export const prints={original:"Originale",soft:"Pixel fine",arcade:"Pixel marcato"};
const saved=getStored(STORAGE_KEYS.portraits,"original");
let current=Object.hasOwn(prints,saved)?saved:"original";
export function currentPrint(){return current}
export function changePrint(id){
  if(!Object.hasOwn(prints,id))return;
  current=id;
  setStored(STORAGE_KEYS.portraits,id);
}

// Inchiostri per le ombre, i volti in controluce e i riflessi del banco.
const inks=("090a16 121326 21192c 30233b 48364a 685066 806475 b397a0 "+
  "21141d 381b25 502631 743338 974640 b35c49 d47b59 ed9d70 f7bf90 ffe7be "+
  "472329 683827 88512e b97134 dc9444 fbc25b fff09c fffbea "+
  "112022 133237 204a48 39645a 598571 80b78b a1fabe "+
  "142139 253352 344d7d 537bab 76b4db b5ecff "+
  "343344 505061 777280 9ea4a5 d6d6c6 d62f40 fe6556 e687a8 9767b2 "+
  "31351f 545831 808340 c2b753 8eacdb 38bdb7").split(" ").map(h=>[0,2,4].map(i=>parseInt(h.slice(i,i+2),16)));
const lut=new Uint8Array(32768);
function nearest(r,g,b){
  const key=(r>>3)*1024+(g>>3)*32+(b>>3);
  if(lut[key])return inks[lut[key]-1];
  let best=Infinity,index=0;
  for(let i=0;i<inks.length;i++){
    const [a,d,c]=inks[i];
    const dist=3*(a-r)**2+4*(d-g)**2+2*(c-b)**2;
    if(dist<best){best=dist;index=i}
  }
  lut[key]=index+1;
  return inks[index];
}
// Preparazione una sola volta per posa e stile. Gli occhi continuano a
// muoversi sulla stessa griglia, senza rileggere i pixel durante il gioco.
const cache=new Map();
export function printPortrait(img,mode,small=false){
  if(mode==="original")return small?img:expose(img);
  const w=mode==="arcade"?(small?40:72):(small?68:128);
  const key=img.src+"#"+w;
  if(cache.has(key))return cache.get(key);
  const c=document.createElement("canvas");
  c.width=c.height=w;
  const ctx=c.getContext("2d",{willReadFrequently:true});
  ctx.imageSmoothingQuality="high";
  ctx.drawImage(img,0,0,w,w);
  const pixels=ctx.getImageData(0,0,w,w), data=pixels.data;
  const clamp=x=>Math.min(255,Math.max(0,x));
  for(let i=0;i<data.length;i+=4){
    if(data[i+3]<102){data[i+3]=0;continue}
    const shade=nearest(clamp(data[i]*1.09+3),clamp(data[i+1]*1.09+4),clamp(data[i+2]*1.07+5));
    for(let j=0;j<3;j++)data[i+j]=mode==="arcade"?shade[j]:Math.round(shade[j]*.81+data[i+j]*.19);
    data[i+3]=255;
  }
  ctx.putImageData(pixels,0,0);
  cache.set(key,c);
  return c;
}

// Miniature statiche della mappa e delle botteghe. Riutilizzano la stessa
// stampa dei dialoghi, senza avviare un ciclo di animazione per ogni tappa.
const miniatures=new WeakMap();
export function printThumbnail(event){
  const img=event.currentTarget;
  if(current==="original"||img.dataset.print===current)return;
  const sprite=printPortrait(img,current,img.width<192);
  if(!miniatures.has(sprite))miniatures.set(sprite,sprite.toDataURL());
  img.dataset.print=current;
  img.src=miniatures.get(sprite);
}
