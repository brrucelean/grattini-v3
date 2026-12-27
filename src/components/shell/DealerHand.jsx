// Griglia dell'illustrazione. Le posizioni delle unghie guidano anche le aree cliccabili.
export const joints=[[10,76,-38,14,30],[31,25,-7,14,42],[51,14,-1,14,51],[70,22,6,14,44],[88,39,11,12,35]];
const polish={morta:"#332b47",marcia:"#62384a",polliceVerde:"#1bb474",unghiaNera:"#2d213e",kawaii:"#fa5296"};
export function Nail({state}){
  const dark=polish[state];
  return <g>
    <path fill="#813d3a" d="M-5-3l2-3h6l2 3v7L2 6h-5l-2-2Z"/>
    <path fill={dark||"#efaa88"} d="M-4-3l2-2h5l1 2v6L2 5h-4l-2-2Z"/>
    <path fill={dark?"#ffd9b666":"#ffdfaf"} d="M-4-2v-2l2-1h5l1 3-3-1h-3zm1 2h1v2h-1zm1 4h4v1h-4Z"/>
    {state==="graffiata"&&<path fill="#ad3836" d="M3-5L0 0h2l-6 6 3-5h-2L1-5Z"/>}
    {state==="sanguinante"&&<><path fill="#82142e" d="M-4-3l3-3h5V1H2v4h2v8H2V7H0V2h-3v-6ZM-4 5h2v4h-2Z"/>
      <path fill="#f43135" d="M-2-4h5v2H1v5H0V0h-2zM2 7h1v4H2Z"/><path fill="#ffb59d" d="M-1-4h2v1h-2Z"/></>}
    {state==="marcia"&&<path fill="#221935" d="M-4 1v-3h3v-2h3v2h2v5H2V2H0v3h-2V1Z"/>}
    {state==="morta"&&<path stroke="#fff4dd" strokeWidth="1.6" d="m-3-3 6 6m-6 0 6-6"/>}
    {state==="kawaii"&&<path fill="#fff1b1" d="M0 3l-3-4v-1h2l1 1 1-1h2v1Z"/>}
    {state==="polliceVerde"&&<path fill="#b3ff96" d="M-3 3Q-4-2 3-3Q4 2-3 3"/>}
  </g>;
}
export function DealerHand({group,nails,active,over}){
  return <svg viewBox="0 0 100 142" aria-hidden="true" shapeRendering="crispEdges">
    <g strokeLinejoin="round">
      <path stroke="#101426" strokeWidth="2.6" fill="#d77e56" d="M34 128L31 117 18 105 13 94 4 81 3 75 6 70 11 69 16 72 24 83 28 85 29 78 27 52 24 28 26 21 30 18 35 19 38 24 42 57 45 63 45 16 46 10 50 7 55 8 58 13 59 59 61 61 64 22 66 17 70 15 75 17 77 22 74 64 76 67 82 40 85 34 90 33 94 36 94 42 88 71 86 93 81 106 75 117 74 128Z"/>
      <path fill="#884042" d="M34 126L31 117 18 105 12 92 20 100 28 108 40 116 60 118 72 113 81 93 84 78 90 50 94 39 88 72 86 93 81 106 75 117 74 127ZM25 82L29 85 31 79 37 96 43 104 36 100Z"/>
      <path fill="#f2a66d" d="M5 76l5-6 5 3 3 7 9 10 8 12-10-6-12-14ZM26 24l4-5 5 1 2 6 2 16-2 6 5 20-7 9 1 13-6-16-2-25ZM46 15l4-7 4 1 1 6 1 26-2 6 3 17-6 7 2 25-8-29 2-15ZM65 23l4-7 5 2-3 28 1 6-3 18-6 23 2-23-4-6ZM84 40l4-6 3 2-2 14-4 9-4 15-6 10Z"/>
      <path fill="#a24a3b" d="M37 24l5 31 3 9-2 8-2-9ZM56 13l2 2 1 41 2 6-3 9-3-24ZM75 19l2 3-3 42 2 5-5 12 1-32ZM35 74l4-3 4 2-4 1 6 27ZM48 69l7-3 4 3-5-1 3 34-4-17ZM62 73l5-3 4 3-4 1-5 28 2-27ZM75 80l4-3 3 2-4 3-9 22ZM40 111l18 2-10 1Z"/>
      <path fill="#fbc48d" d="M26 25l2-3 1 14h-2ZM47 14l2-4-1 24h-1ZM64 35l2-14 1 5-2 10ZM85 41l2-5-2 12-2 3ZM6 78l6 5 7 11-6-6ZM32 67l5-3 5 3h-6l-3 8ZM46 65l5-4 5 3-6 1-2 7ZM62 67l4-4 4 4h-4l-3 4Z"/>
      <path stroke="#994338" fill="none" d="M29 43l5-2 4 1m-7 3 5-1m11-8 5-1 4 1m-7 2h4m10 4 5-1 4 1m-8 2h5m12 11 4 1 3 2m-71 30 3-4m21 35 16 2"/>
      <path fill="#162137" stroke="#101424" strokeWidth="2" d="M30 122l46 2 2 15H27Z"/>
      <path fill="#34516a" d="M31 124l44 2 1 4-46-2ZM32 130h2v7h-3ZM38 130h2v7h-2ZM44 130h2v7h-2ZM50 130h2v7h-2Z"/>
      <path fill="#962337" d="M55 124h4l-1 15h-4ZM62 124h2l-1 15h-2Z"/>
    </g>
    {group.items.map((index,j)=>{
      const [x,y,a]=joints[j];
      return <g key={index} transform={`translate(${x} ${y}) rotate(${a}) scale(${j===4?.84:1})`}>
        <Nail state={nails[index].state}/>
        {(index===active||over===index)&&<path fill="none" strokeWidth="1.3" stroke={index===active?"#ffdb3d":"#a9ffed"} d="M-6 4v-8l3-3h6l3 3v8l-3 3h-6Z"/>}
      </g>
    })}
  </svg>;
}
