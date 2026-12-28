const glyphs={
  fire:<path fill="#eb4623" d="M22 1Q30 12 27 16L33 12Q42 35 21 38Q0 37 8 15L13 19Z M18 32L22 23L26 32Z"/>,
  gold:<path fill="#f3b325" d="M3 26L12 12H32L38 26L31 31H3ZM4 26H30L33 14M30 26L31 31"/>,
  ruby:<path fill="#d1214a" d="M3 15L11 6H29L37 15L20 35ZM3 15H37M20 35L13 15L20 6L27 15Z"/>,
  incense:<><path fill="#36997b" d="M5 22H35L28 32H12ZM10 34H30"/><path fill="none" d="M20 21C9 10 29 14 20 2M29 19Q25 16 31 11M11 19L6 10"/></>
};

export function Tooth({tile,unit="€"}) {
  if(tile.cooled)return <div className="tooth97 cooled k-pop"><svg viewBox="0 0 40 40"><path fill="none" stroke="currentColor" strokeWidth="4" d="M20 3V37M5 11L35 29M5 29L35 11M13 7L20 13L27 7M13 33L20 27L27 33"/></svg>−1 fuoco</div>;
  return <div className="tooth97 k-pop"><svg viewBox="0 0 40 40" stroke="#48172c" strokeWidth="2.4">{glyphs[tile.kind]}</svg>
    {({fire:"Fuoco",incense:"Incenso",ruby:"×2",gold:"+"+unit+tile.amount})[tile.kind]}</div>;
}
export function Mask() {
  return <svg className="mask97" viewBox="0 0 640 165" preserveAspectRatio="none" aria-hidden>
    <defs><linearGradient id="brass97" x2="0" y2="1"><stop stopColor="#fff58b"/><stop offset=".5" stopColor="#ec9420"/><stop offset="1" stopColor="#8c310e"/></linearGradient></defs>
    {[0,1].map(n=><g key={n} transform={n?"translate(640 0) scale(-1 1)":""} stroke="#3b0d12" strokeWidth="4" strokeLinejoin="round">
      <path fill="url(#brass97)" d="M319 162L239 142 154 141 97 158 115 131 32 145 79 112 9 71 123 90 49 14 167 60 217 49 322 92"/>
      <path fill="#c96615" d="M320 123L248 132 182 67 255 83 277 42 323 63"/>
      <path fill="#e99729" d="M253 79L249 45 226 13 256 23 250 0 279 17 290 58Z"/>
      <path fill="none" stroke="#ffdf77" strokeWidth="3" d="M126 69L68 29 99 60M90 105L56 98 97 112M125 126L90 135 126 116M208 52L254 69 227 24M240 24L260 36 275 59"/>
      <path fill="#260c1c" d="M123 76Q193 66 263 120Q147 152 123 76Z"/>
      <g className="lid97"><ellipse fill="#ffef80" cx="191" cy="106" rx="33" ry="25"/><g className="iris97"><path fill="#281222" d="M191 82Q174 108 191 131Q208 108 191 82Z"/><circle fill="#fff" stroke="none" cx="182" cy="99" r="5"/></g></g>
      <path fill="url(#brass97)" d="M276 119Q158 49 105 76L146 55 115 38 209 54 190 21 270 72Z"/>
      <path fill="none" stroke="#ffe087" d="M129 117L84 112 99 105 34 85M139 135L174 129 118 150M182 66L209 74 226 70 263 102"/>
      <path fill="url(#brass97)" d="M321 164L222 150Q235 119 269 125L296 87 322 105"/>
      <path d="M263 124Q210 115 148 142T40 121Q39 100 59 115Q70 126 46 122" fill="none" stroke="#efae32" strokeWidth="5"/>
      <path fill="#380d20" d="M296 150Q257 150 266 134Q283 131 296 150Z"/>
    </g>)}
    <path d="M320 15L349 49 320 91 291 49Z" fill="#bf1934" stroke="#ffcc57" strokeWidth="6"/>
    <path d="M320 24L320 60 301 48Z" fill="#ff948a"/>
  </svg>
}
