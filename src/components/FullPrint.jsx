import {memo} from "react";

// Disegno sotto la lamina. Nessuna coordinata dipende dai simboli nascosti.
const line=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join("");
const city=line(94,i=>{
  const y=141-Math.floor((1+Math.sin(i*.22))*9+((i*37)%24));
  return 'M'+(i*9)+' 175V'+y+'h8V175Z';
});
const glass=line(186,i=>'M'+(i*227%800)+' '+(140+i%7*3)+'h'+(1+i%3));
const ripples=line(166,i=>'M'+(i*109%811)+' '+(164+i*59%380)+'h'+(3+i*37%32));
const sparkle=line(48,i=>'M'+(i*223%800)+' '+((i*31)%120)+'l1-4 1 4 3 1-3 1-1 4-1-4-3-1Z');
const lashes=line(60,i=>{
 const angle=i*Math.PI/30,x=Math.cos(angle),y=Math.sin(angle);
 return 'M'+(118+x*89)+' '+(96+y*76)+'l'+x*(16+i%5*7)+' '+y*(16+i%5*7);
});
function Palm({pose}){
  return <g transform={pose} fill="#090933" stroke="#887aca" strokeWidth="1.2">
    <path d="M-25 210Q-32 73 0 0Q-19 82-6 210Z"/>
    {[0,1,2,3,4,5,6].map(i=><path key={i} transform={'rotate('+(i*36-207)+') scale('+(1-i%3*.12)+')'} d="M0 0Q59 -47 111 19Q86 5 78 6L68-6 72 5 50-2 42-9 44-2Q26-5 0 3Z"/>)}
  </g>;
}
export const FullPrint=memo(function FullPrint({cut}){
  if(cut!=="cosmo"&&cut!=="eclissi")return null;
  return <svg className="full-print" viewBox="0 0 820 560" preserveAspectRatio="none">
    <path fill="#faeeff" d={sparkle}/>
    {cut==="cosmo"?<>
      <circle cx="104" cy="106" r="95" fill="#ffcdea"/>
      <path d={line(9,i=>"M7 "+(77+i*9)+"h200")} stroke="#ca428c" strokeWidth="4"/>
      <path fill="#351955" d="M0 116 84 158 145 134 214 149 265 122 287 123 334 99 489 147 565 107 619 119 712 74 820 107V181H0Z"/>
      <path d={city} fill="#1e165c"/>
      <path d={glass} stroke="#ffc2ef" strokeWidth="2"/>
      <path d="M0 164H820" stroke="#9cdcff" strokeWidth="3"/>
      <path d={ripples} stroke="#fed1ff" strokeWidth="2" opacity=".64"/>
      <Palm pose="translate(786,68) scale(-.84 .86)"/>
      <Palm pose="translate(12,107) scale(.61)"/>
    </>:<>
      <g fill="none" stroke="#ff9cba" strokeWidth="2"><path d={lashes}/>
        <circle cx="118" cy="96" r="73"/><circle cx="118" cy="96" r="64"/>
        <path d="M-8 193 118 1 240 193Z M0 40H230L118 222Z"/>
        <path d={line(17,i=>"M0 "+(20+12*i)+"Q400 "+(170-13*i)+" 820 "+(30+7*i))} opacity=".35"/>
      </g>
      <circle cx="118" cy="96" r="54" fill="#280931"/>
      <path d="M57 96Q118 36 179 96Q118 155 57 96Z" fill="#ffd7fb"/>
      <circle cx="118" cy="96" r="29" fill="#cd265f"/>
      <path fill="#150e26" d="M118 67Q94 92 118 125Q142 92 118 67"/>
      <circle cx="109" cy="85" r="7" fill="white"/>
    </>}
  </svg>
});
