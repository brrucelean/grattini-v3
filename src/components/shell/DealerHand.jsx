import {Nail} from "./NailArt.jsx";
// Griglia dell'illustrazione. Le posizioni delle unghie guidano anche le aree cliccabili.
export const joints=[[10,76,-38,14,30],[31,25,-7,14,42],[51,14,-1,14,51],[70,22,6,14,44],[88,39,11,12,35]];
export function DealerHand({group,nails,active,over}){
  return <svg viewBox="0 0 100 142" aria-hidden="true" shapeRendering="crispEdges">
    <g strokeLinejoin="round">
      {/* Polso nudo, con il dorso e il pollice nello stesso contorno. */}
      <path stroke="#1b1729" strokeWidth="2.1" fill="#dc8b70" d="M33 145L34 127 32 119 23 111 15 98 4 82 3 76 5 71 9 69 14 70 18 75 22 82 28 86 30 82 29 69 26 49 26 43 24 28 25 22 28 19 33 18 37 21 38 25 40 41 41 49 43 61 45 63 46 58 45 40 45 16 46 11 49 8 54 7 58 11 59 16 59 36 60 59 61 61 63 56 64 42 64 24 65 19 69 15 73 15 77 19 77 26 76 42 75 52 74 64 76 67 79 60 82 42 84 36 88 33 92 34 94 37 94 43 90 60 87 76 85 96 81 108 75 120 74 132 75 145Z"/>
      <path fill="#98515a" d="M34 144L35 126 32 118 23 110 16 99 6 84 16 94 25 107 37 118 39 127 38 144ZM70 144L70 122 73 112 80 101 84 82 87 65 93 41 89 60 86 76 84 96 80 108 74 120 73 132 74 144ZM22 82L28 86 30 82 32 89 39 100 33 96Z"/>
      <path fill="#f3b18a" d="M5 76l5-6 5 3 3 7 9 10 5 10-9-6-10-12ZM26 24l4-5 5 1 1 6 2 15-1 6 4 20-6 7 1 12-5-14-2-26ZM46 15l4-7 4 1 1 6 1 26-2 6 3 17-6 7 1 17-6-21 1-15ZM65 23l4-7 5 2-3 28 1 6-3 18-6 19 2-19-2-6ZM84 40l4-6 3 2-2 14-4 9-4 15-6 10ZM37 94l9 12 16 4 4 5-11 3-13-5ZM41 144l2-24 6 7 3 17Z"/>
      <path fill="#bb6559" d="M37 24l5 36 2 5-2 6-2-9ZM56 13l2 2 1 41 2 6-3 9-3-24ZM75 19l1 3-3 42 2 5-5 12 2-32ZM35 74l4-3 4 2-4 1 4 17ZM48 69l7-3 4 3-5-1 1 24-4-16ZM62 73l5-3 4 3-4 1-5 22 2-21ZM75 80l4-3 3 2-4 3-7 15Z"/>
      <path fill="#ffdab0" d="M26 25l2-3 1 14h-2ZM47 14l2-4-1 24h-1ZM65 35l1-14 1 5-1 10ZM85 41l2-5-2 12-2 3ZM6 78l6 5 6 10-5-5ZM32 67l5-3 5 3h-6l-3 6ZM46 65l5-4 5 3-6 1-2 7ZM62 67l4-4 4 4h-4l-3 4Z"/>
      <path stroke="#aa5952" fill="none" d="M29 43l5-2 4 1m-7 3 5-1m11-8 5-1 4 1m-7 2h4m10 4 5-1 4 1m-8 2h5m12 11 4 1 3 2m-71 30 3-4"/>
    </g>
    {group.items.map((index,j)=>{
      const [x,y,a]=joints[j];
      return <g key={index} transform={`translate(${x} ${y}) rotate(${a}) scale(${j===4?.84:1})`}>
        <Nail nail={nails[index]}/>
        {(index===active||over===index)&&<path fill="none" strokeWidth="1.3" stroke={index===active?"#ffdb3d":"#a9ffed"} d="M-6 4v-8l3-3h6l3 3v8l-3 3h-6Z"/>}
      </g>
    })}
  </svg>;
}
