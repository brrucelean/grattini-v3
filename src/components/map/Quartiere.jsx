import {memo} from "react";

// Fondale a bassa risoluzione. Non pesca dal generatore della partita.
export const Quartiere=memo(function Quartiere({zone}){
  const blocks=[],glass=[],lit=[],lamps=[],sky=[],night=[];
  let seed=3101+zone*91;
  const rand=()=>((seed=seed*16807%2147483647)/2147483647);
  for(let i=0;i<98;i++) sky.push("M"+Math.floor(rand()*600)+" "+Math.floor(rand()*160)+"h1v1h-1Z");
  for(let row=0;row<2;row++){
    const wall=[];
    for(let x=-3;x<600;){
      const w=10+Math.floor(rand()*18),h=6+Math.floor(rand()*21)+(1-row)*15;
      const y=220-h;
      wall.push(`M${x} 220v-${h}h${w}v${h}Z`);
      if(rand()<.4){
        wall.push(`M${x+4} ${y}v-9h1v2h3v1h-3v2h2v1h-2v3Z`);
      }else wall.push(`M${x+3} ${y}v-4h5v4Z`);
      if(row===1)for(let j=y+3;j<220;j+=5)for(let k=x+2;k<x+w-2;k+=4){
        const r=rand();
        (r<.022?night:r<.07?lamps:r<.24?lit:glass).push(`M${k} ${j}h2v2h-2Z`);
      }
      x+=w;
    }
    blocks.push(wall.join(""));
  }
  return <svg className="mb-city" viewBox="0 0 600 220" preserveAspectRatio="none" shapeRendering="crispEdges" aria-hidden="true">
    <path d={sky.join("")} fill="#92d7ed" opacity=".35"/>
    <path d={blocks[0]} fill="#123046" opacity=".78"/>
    <path d={blocks[1]} fill="#061321"/>
    <path d={glass.join("")} fill="#102535"/>
    <path d={lit.join("")} fill="#24637a"/>
    <path className="mb-windows" d={night.join("")} fill="#87f7ef"/>
    <path d={lamps.join("")} fill="#bf7663"/>
  </svg>;
});
