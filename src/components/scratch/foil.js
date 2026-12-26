// Il canvas prende la forma della casella: con una misura fissa la stella si
// allungava sulle caselle alte e si schiacciava su quelle basse. L'area resta
// quella dichiarata, così scoprire una casella costa sempre lo stesso gesto.
export function foilSize(boxWidth, boxHeight, area) {
  if (!(boxWidth > 0 && boxHeight > 0)) return null;
  const even = (n) => Math.max(2, Math.round(n / 2) * 2);
  const width = even(Math.sqrt(area * boxWidth / boxHeight));
  return { width, height: even(area / width) };
}
export function fitFoil(canvas, area) {
  const size = foilSize(canvas.clientWidth, canvas.clientHeight, area);
  if (size) Object.assign(canvas, size);
}

// Metallizzazione a fasce, impressa NEL canvas. La stella e la filigrana
// vengono asportate insieme alla patina, anche se il gesto si interrompe.
export function paintFoil(canvas, index = 0, hot = false, cat = false) {
  const {width:w, height:h} = canvas;
  const ctx = canvas.getContext("2d");
  ctx.save();
  ctx.globalCompositeOperation = "source-over";
  ctx.fillStyle = "#b9c3cf";
  ctx.fillRect(0,0,w,h);
  const x = (index * 7) % 17 - 8;
  for (const [left, width, tint] of [[-25,37,"#9ea9bc"],[22,16,"#ced7de"],[38,4,"#eaece4"],[42,6,"#dbe1e6"],[70,22,"#abb2c5"],[92,6,"#cfd7de"]]) {
    ctx.fillStyle = tint;
    for(let i=0;i<h;i+=2) ctx.fillRect(Math.floor((left+x)*w/100+(h/2-i)*.54),i,Math.ceil(width*w/100),2);
  }
  ctx.fillStyle = "#38436d36";
  for(let y=1;y<h;y+=4) for(let u=(y%8);u<w;u+=8) ctx.fillRect(u,y,1,1);
  ctx.fillStyle = "#fffdf1";
  ctx.fillRect(0,0,w,2); ctx.fillRect(0,0,1,h);
  ctx.fillStyle = "#79829d";
  ctx.fillRect(0,h-2,w,2); ctx.fillRect(w-1,0,1,h);
  if (cat) {
    // Mezzaluna in rilievo e segni di registro. Anche la stampa si gratta.
    ctx.fillStyle="#7957ae42"; ctx.fillRect(0,0,w,h);
    const r=Math.floor(Math.min(w,h)*.29);
    for(const [dy,col] of [[2,"#f7edff"],[0,"#655984"]]){
      ctx.fillStyle=col;
      for(let y=-r;y<=r;y++){
        const span=Math.round(Math.sqrt(r*r-y*y));
        const cut=y+r*.23;
        const end=Math.abs(cut)<r ? Math.min(span,Math.round(r*.55-Math.sqrt(r*r-cut*cut))) : span;
        if (end > -span) ctx.fillRect(w/2-span,h/2+y+dy,end+span,1);
      }
      for(const [x,y,size] of [[w/2+r*.6,h/2-r*.2,4],[w*.12,h*.25,2],[w*.88,h*.75,2]]) {
        ctx.fillRect(Math.floor(x-size),Math.floor(y+dy),2*size+1,1);
        ctx.fillRect(Math.floor(x),Math.floor(y-size+dy),1,2*size+1);
      }
    }
    ctx.restore();
    return;
  }
  const star = [1,1,2,2,3,4,6,9,6,4,3,2,2,1,1];
  for(const [dy,tint] of [[2,"#f4f4ed"],[0,hot?"#04683b":"#525d79"]]){
    ctx.fillStyle=tint;
    star.forEach((v,i)=>ctx.fillRect(w/2-v,h/2+2*(i-7)+dy,2*v,2));
    ctx.fillRect(w/2-13,h/2-9+dy,4,2);
    ctx.fillRect(w/2+9,h/2+9+dy,4,2);
  }
  ctx.restore();
}
