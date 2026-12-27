// Solo percussioni. Il clock e l'indice arrivano dal tema originale.
// Un passo lento è un quarto, uno veloce un ottavo. Il rumore non usa i tiri del gioco.
const kicks=[[0,6,11,14],[0,3,7,10,13],[0,5,11],[0,6,10,14]];
export function createMiniCassa(ac,bus,period,heavy=false){
  const divisions=period>=.32?4:2;
  const sub=period/divisions;
  const noise=ac.createBuffer(1,Math.ceil(ac.sampleRate*.18),ac.sampleRate);
  const data=noise.getChannelData(0);
  let seed=105;
  for(let i=0;i<data.length;i++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    data[i]=seed/2147483648-1;
  }
  function hit(source,start,duration,peak,filter){
    const env=ac.createGain();
    env.gain.value=0;
    env.gain.setValueAtTime(0,start);
    env.gain.linearRampToValueAtTime(peak,start+.002);
    env.gain.exponentialRampToValueAtTime(.00003,start+duration);
    if(filter){source.connect(filter);filter.connect(env)}else source.connect(env);
    env.connect(bus);
    source.start(start);source.stop(start+duration+.006);
  }
  function drum(at,pitch,end,duration,peak){
    const o=ac.createOscillator();o.type="sine";
    o.frequency.setValueAtTime(pitch,at);
    o.frequency.exponentialRampToValueAtTime(end,at+.054);
    hit(o,at,duration,peak);
  }
  function air(at,d,v,hz){
    const s=ac.createBufferSource(),f=ac.createBiquadFilter();
    s.buffer=noise;f.type="highpass";f.frequency.value=hz;
    hit(s,at,d,v,f);
  }
  return (i,at)=>{
    const bar=Math.floor(i*divisions/16)%4;
    for(let k=0;k<divisions;k++){
      const n=(i*divisions+k)%16,t=at+sub*k;
      if(kicks[bar].includes(n)){
        drum(t,158,49,.235,heavy?.079:.064);
        air(t,.014,.013,3100);
      }
      if(n===8){
        drum(t,217,155,.12,.021);
        air(t,.16,.042,1050);air(t+.012,.075,.026,1850);
      }
      if((n===15 && bar%2) || (heavy && n===6)){
        for(let r=0;r<3;r++)air(t+sub*r/3,.026,.014-r*.002,6500+r*230);
      }else if(n%2===0||n===3||(heavy&&n===11)){
        air(t,n===6?.126:.043,n%2?.007:.014,6400);
      }
    }
  };
}
