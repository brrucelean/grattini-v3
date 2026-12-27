// Rosetta di sicurezza incisa nella vernice. Anche il motivo viene asportato.
export function engrave(canvas,index){
  const ctx=canvas.getContext("2d",{willReadFrequently:true});
  const {width:w,height:h}=canvas;
  ctx.save();
  const g=ctx.createLinearGradient(-.14*w,0,w,h);
  ["#768698","#dde5eb","#adb9c4","#eaf0e9","#c2ccd8","#91a3b2","#dde6eb"].forEach((v,i)=>g.addColorStop(i/6,v));
  ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
  for(let i=0;i<22;i++){
    ctx.beginPath();
    for(let x=0;x<=w;x+=2){
      const y=(i-2)*h/17+Math.sin(x*.115+i*.39+index*.7)*h*.09;
      ctx.lineTo(x,y);
    }
    ctx.lineWidth=1;ctx.strokeStyle=i%2?"#475c7a55":"#ffffffaa";ctx.stroke();
  }
  ctx.translate(w/2,h/2);
  ctx.strokeStyle="#4a597b80";
  for(let i=0;i<16;i++){
    ctx.rotate(Math.PI/16);ctx.beginPath();
    ctx.ellipse(0,0,h*.433,h*.211,0,0,Math.PI*2);ctx.stroke();
  }
  const r=h*.24;
  ctx.fillStyle="#d8e0de";ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.fill();ctx.stroke();
  for(const [dy,c] of [[2,"#fffdf2"],[0,"#455369"]]){
    ctx.fillStyle=c;
    ctx.beginPath();
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4,d=i%2?r*.29:r*.84;
      ctx.lineTo(Math.cos(a)*d,dy+Math.sin(a)*d);
    }
    ctx.fill();
    for(const dir of [-1,1])for(let n=0;n<3;n++){
      const x=dir*w*(.28+n*.049);
      ctx.beginPath();ctx.moveTo(x,dy-h*.09);ctx.lineTo(x-dir*h*.047,dy);
      ctx.lineTo(x,dy+h*.09);ctx.strokeStyle=c;ctx.lineWidth=2;ctx.stroke();
    }
  }
  ctx.restore();
}
export function scrape(ctx,x,y,prev){
  const size=ctx.canvas.height*.3;
  const from=prev||{x,y};
  ctx.globalCompositeOperation="destination-out";
  ctx.lineCap="round";
  ctx.lineWidth=size*1.52;
  ctx.beginPath();ctx.moveTo(from.x,from.y);ctx.lineTo(x,y);ctx.stroke();
  for(let n=0;n<14;n++){
    const dx=Math.cos(n*2.4)*size*.87,dy=Math.sin(n*2.4)*size*.87;
    ctx.lineWidth=1+n%4;
    ctx.beginPath();ctx.moveTo(from.x+dx,from.y+dy);ctx.lineTo(x+dx,y+dy);ctx.stroke();
  }
}
