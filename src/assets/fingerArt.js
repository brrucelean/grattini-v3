// Un solo disegno in 28 × 54 per il dorso della mano, le tacche e il cursore.
// Il bordo superiore, sempre al centro, è il punto di contatto con la lamina.
const paint={
  sana:["#f19d76","#f7bea0","#fff2cb"],
  graffiata:["#e49170","#efab8f","#ffdbac"],
  sanguinante:["#d36f59","#e78c7d","#ffd6b0"],
  marcia:["#b06356","#53334a","#94706c"],
  morta:["#807274","#352e40","#655872"],
  kawaii:["#f6a488","#ef5f9f","#ffc1df"],
  piede:["#d38764","#eda97d","#ffe1aa"],
  polliceVerde:["#81a571","#3d9760","#c1ec90"],
  unghiaNera:["#d68065","#19182b","#756d93"],
};
const damage={
  graffiata:'<path fill="#992e32" d="M17 5h4l-7 8h3l-9 10 5-9h-3z"/><path fill="#fff3cd" d="m18 7-5 5 1-3z"/>',
  sanguinante:'<path fill="#9c152b" d="M15 5h6v5h-3v4h3v11h-2v8h-4V21h2v-5h-6l3-7h-3zM8 24h3v6H8z"/><path fill="#ff5441" d="M17 7h3v2h-3zM17 17h2v7h-2zM9 25h1v3H9z"/>',
  marcia:'<path fill="#20192c" d="M10 6h7v4h4v11h-3v4H9V20H7V12h3z"/><path fill="#957b46" d="M7 9h4v4H7zM14 19h4v3h-4zM10 14h2v2h-2z"/><path fill="#a82628" d="M20 20h3v13h-2v-5h-4v-3h3z"/>',
  morta:'<path stroke="#eee1c5" stroke-width="3" d="m9 10 10 11m0-11L9 21"/>',
  kawaii:'<path fill="#fffac8" d="M14 13Q8 6 8 14l6 7 6-7Q20 6 14 13M21 2l1 3 3 1-3 1-1 3-1-3-3-1 3-1z"/>',
  polliceVerde:'<path fill="#c6ff8c" d="M10 21Q4 10 20 9Q22 19 10 21"/><path stroke="#235936" stroke-width="2" d="M9 22l8-10"/>',
  unghiaNera:'<path fill="#b490ec" d="M17 8q-8 9 2 11Q12 25 9 15Q9 9 17 8"/>',
};
export function fingerArt(state){
  const [skin,nail,light]=paint[state]||paint.sana;
  const shade=state==="morta"?"#4d4355":state==="polliceVerde"?"#476650":"#ae5545";
  return `<path fill="${shade}" stroke="#271e2b" stroke-width="2" d="M2 57V34L3 25V12L5 7 9 3 14 2 19 3 23 7 25 13V27L26 40V57Z"/>
  <path fill="${skin}" d="M4 55V34L5 27V12L7 7 12 4H17L22 9V26L23 38V55Z"/>
  <path fill="#ffcf96" opacity=".62" d="M5 31h3v6H5zm0 12h2v9H5zM4 14h2v11H4z"/>
  <path fill="${shade}" d="M5 12 8 6 17 4 22 8 23 24 19 28H9L5 23ZM6 36l8-2 7 3-8-1zM8 40l6-2 5 2zM16 45l6-3v2z"/>
  <path fill="${nail}" d="M7 12 10 7 14 6 19 7 21 11V23L17 26H11L7 23Z"/>
  <path fill="${light}" d="M7 13 8 8 11 5H17L20 7 21 11 17 9H11ZM9 15h2v4H9Z"/>
  <path fill="${light}" opacity=".57" d="M9 24Q14 19 19 24L16 26H12Z"/>
  ${damage[state]||""}`;
}
export function fingerSprite(state){
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="56" height="56" viewBox="-14 0 56 56" shape-rendering="crispEdges"><g transform="translate(14 0) scale(${state==="piede"?1.5:1} 1) translate(-14 0)">${fingerArt(state)}</g></svg>`;
  return "data:image/svg+xml,"+encodeURIComponent(svg);
}
export const fingers=Object.keys(paint);
