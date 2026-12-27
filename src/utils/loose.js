// Unità logiche del fondo. La quota z permette a un oggetto sollevato di
// scavalcare gli altri; a terra la risposta è quella di due dischi.
export const WIDTH=660, HEIGHT=390;
const bound=(v,a,b)=>Math.max(a,Math.min(v,b));
export function coinPile(money) {
  let cents=Math.max(0,Math.round(money*100));
  const result=[];
  // Un pezzo per euro fino a 24, poi raggruppa senza perdere i centesimi.
  const euros=Math.floor(cents/100);
  const count=Math.min(24,euros);
  for(let i=0;i<count;i++){
    const value=Math.floor(cents/100/(count-i))*100;
    result.push(value);cents-=value;
  }
  if(cents) result.push(cents);
  return result;
}
export function bodiesFor(entries,still=false,height=HEIGHT) {
  const count=entries.length;
  const cols=Math.max(1,Math.ceil(Math.sqrt(count*WIDTH/height)));
  const rows=Math.ceil(count/cols);
  const r=Math.min(height===HEIGHT?38:32,WIDTH/(cols*2.35),height/(rows*2.35));
  return entries.map((entry,i)=>{
    // Disposizione stabile a movimento ridotto. Altrimenti i pezzi
    // scivolano verso il fondo mentre cadono, poi si urtano fra loro.
    const col=i%cols, row=Math.floor(i/cols);
    const scatter=still?0:.26;
    const wiggle=Math.sin(i*42.77);
    return {x:(col+.5+scatter*wiggle)*WIDTH/cols,y:(row+.5+scatter*Math.cos(i*13.4))*height/rows,
      r:entry.diameter ? Math.min(entry.diameter*.45,r*(entry.paper?1.18:.85)) : r*(entry.coin?.value ? .77:1),vx:still?0:Math.sin(i*9.34+2)*154,vy:still?0:104+Math.cos(i*3.74)*146,z:still?0:45+70*(1+wiggle),vz:0,
      a:wiggle*22,spin:still?0:wiggle*100};
  });
}
export function settle(pieces,held,dt,gravity,height=HEIGHT) {
  let impact=0;
  for (const p of pieces) {
    if(p===held)continue;
    p.vx=(p.vx+gravity.x*dt)*Math.exp(-dt*3.1);
    p.vy=(p.vy+gravity.y*dt)*Math.exp(-dt*3.1);
    p.x+=p.vx*dt;p.y+=p.vy*dt;
    p.spin*=Math.exp(-dt*4);p.a+=p.spin*dt;
    if(p.z>0 || p.vz>0){
      p.vz-=1520*dt;p.z+=p.vz*dt;
      if(p.z<0){impact=Math.max(impact,-p.vz);p.z=0;p.vz=p.vz < -110 ? -p.vz*.31 : 0}
    }
  }
  for(let i=0;i<pieces.length;i++){
    const a=pieces[i];
    for(let j=0;j<i;j++){
      const b=pieces[j];
      if(a===held||b===held||Math.abs(a.z-b.z)>25)continue;
      const dx=a.x-b.x,dy=a.y-b.y,rr=a.r+b.r;
      if(dx*dx+dy*dy>=rr*rr)continue;
      const d=Math.hypot(dx,dy),nx=d?dx/d:1,ny=d?dy/d:0;
      const shift=(rr-d)*.5;
      a.x+=nx*shift;a.y+=ny*shift;b.x-=nx*shift;b.y-=ny*shift;
      const approach=(b.vx-a.vx)*nx+(b.vy-a.vy)*ny;
      if(approach<=0)continue;
      const kick=approach*.77;
      a.vx+=nx*kick;a.vy+=ny*kick;b.vx-=nx*kick;b.vy-=ny*kick;
      a.spin+=ny*kick*.6;b.spin-=ny*kick*.6;impact=Math.max(impact,approach);
    }
  }
  for(const p of pieces){
    for(const [key,limit] of [["x",WIDTH],["y",height]]){
      const v="v"+key,original=p[key];
      p[key]=bound(original,p.r,limit-p.r);
      if(original!==p[key]&&(original-p[key])*p[v]>0){
        impact=Math.max(impact,Math.abs(p[v]));p[v]*=-.45;
      }
    }
  }
  return impact;
}
