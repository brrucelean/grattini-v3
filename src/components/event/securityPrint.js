// Matrice di una rosetta a sette lobi. Si disegna una volta, poi si muove
// solo la luce sul piccolo inserto, mai il colore dell'intero schermo.
const curves=Array.from({length:14},(_,i)=>{
  const phase=i*Math.PI/14;
  const points=Array.from({length:144},(_,j)=>{
    const t=j*Math.PI/72;
    const r=38+8*Math.sin(7*t+phase*2)+2*Math.cos(14*t-phase);
    return [50+r*Math.cos(t),50+r*Math.sin(t)].map(n=>n.toFixed(1)).join(",");
  });
  return "M"+points.join(" ")+"Z";
});
const plate='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><path d="'+curves.join("")+'" stroke="white" fill="none" stroke-width=".89"/></svg>';
export const rosette='url("data:image/svg+xml,'+encodeURIComponent(plate)+'")';
