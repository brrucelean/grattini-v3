// Merce da banco. Ogni pezzo è un piccolo SVG autonomo. Le matrici sono in
// centesimi di lato, la luce principale arriva dall'alto a sinistra.
const ink="#151533", white="#fff", gold="url(#gold)", chrome="url(#chrome)";
const grad=(id,colors,across=false)=>{
  const stops=colors.split(" ");
  return '<linearGradient id="'+id+'" x2="'+(across?1:0)+'" y2="'+(across?0:1)+'">'+
    stops.map((c,i)=>'<stop offset="'+i/(stops.length-1)+'" stop-color="#'+c+'"/>').join("")+'</linearGradient>';
};
const metal=grad("gold","b85b08 ffb616 fffabc ffd946 f39705 fff079 b25f0a",true);
const steel=grad("chrome","586081 c4eaff ffffff 8ea3da 404077 a5d5fc",true);
const p=(fill,d,edge="none",width=3)=>'<path fill="'+fill+'" d="'+d+'" stroke="'+edge+'" stroke-width="'+width+'" stroke-linejoin="round" stroke-linecap="round"/>';
const l=(color,d,width=2)=>p("none",d,color,width);
const box=(x,y,w,h,r,fill,edge="none",width=3)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+fill+'" stroke="'+edge+'" stroke-width="'+width+'"/>';
const dot=(x,y,r,fill,edge="none",width=1)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'" stroke="'+edge+'" stroke-width="'+width+'"/>';
const g=(transform,art,opacity=1)=>'<g transform="'+transform+'" opacity="'+opacity+'">'+art+'</g>';
const tilt=(angle,art)=>g("rotate("+angle+" 50 50)",art);
const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join("");
const shine=(x,y,k=1)=>g("translate("+x+" "+y+") scale("+k+")",p(white,"M0 -9 1.8 -2 7 0 1.8 1.5 0 9 -1.8 1.5 -7 0 -1.8 -2Z"));
const bubble=(x,y,r)=>dot(x,y,r,"#cffeff36","#c8fffa",.85)+dot(x-r*.35,y-r*.35,r*.28,white);
const gem=(x,y,k=1)=>g("translate("+x+" "+y+") scale("+k+")",
  p("#ef1768","M-8 -3 -4 -8H4L8 -3 0 8Z","#6a143d",1.5)+p("#ff93b9","M-8 -3 -4 -8H0L-3 -3 0 6Z")+p("#ffece2","M-4 -5 1 -7 -1 -4Z"));
const sprite=(body,defs="",scale=1)=>{
  if(scale!==1)body=g("translate(50 50) scale("+scale+") translate(-50 -50)",body);
  if(body.includes(gold))defs+=metal;
  if(body.includes(chrome))defs+=steel;
  const svg='<svg xmlns="http://www.w3.org/2000/svg" width="384" height="384" viewBox="0 0 100 100"><defs>'+defs+'</defs>'+body+'</svg>';
  return "data:image/svg+xml,"+encodeURIComponent(svg);
};

// Cerotto idrogel. Due delfini stampati sul film, la garza e le
// perforazioni si intravedono sotto i riflessi dell'acqua.
const dolphin =
  p("#064798","M-16 1 Q-12 -1 -11 -4 Q-7 -10 -2 -10 L1 -15 Q5 -14 5 -10 Q14 -8 16 4 Q18 2 22 3 Q21 6 18 7 Q21 8 21 11 Q16 10 14 6 Q11 -1 4 -1 L3 4 Q-1 3 -2 0 Q-8 3 -16 3Z","#01275b",1.4)+
  p("#56baff","M-11 -3Q-7 -10 3 -9Q12 -7 14 1Q7 -7 -1 -6Z")+
  p("#f8feff","M-14 2Q-8 0 -5 -2Q2 -6 9 -1Q3 -3 0 -1L1 2 -2 -1Q-8 2 -14 2Z")+
  dot(-8,-3,1.35,ink)+dot(-8.3,-3.3,.5,white);
const cerotto=sprite(tilt(-32,
  box(1,33,98,39,14,"#02588060",ink,3)+
  g("",box(1,29,98,39,14,"url(#aqua)","#003f71",3),.87)+
  box(4,32,92,33,11,"#55f9eb47","#c6ffff",1.3)+
  box(32,31,36,35,6,"#d7ffff89","#047eb4",1.2)+
  p("#007fd386","M4 50 Q17 45 32 51 T66 51 T96 50 V57 Q95 65 84 65 H15 Q5 65 4 56Z")+
  p("#e5ffff85","M3 43 Q22 32 52 38 T97 41 Q93 30 81 31 H15 Q5 33 3 43Z")+
  repeat(2,i=>repeat(3,j=>dot(10+80*i,42+7*j,1.55,"#005f8d","#b8fffb",.6)))+
  g("translate(29 50) scale(-.84 .84)",dolphin)+g("translate(71 50) scale(.84)",dolphin)+
  bubble(51,39,3.8)+bubble(46,45,2)+bubble(83,40,2.7)+bubble(16,54,2.8)+bubble(38,59,2.4)+bubble(62,59,1.9)+
  l("#cbfff9","M13 60 Q19 57 25 60 T36 60 M69 58 Q73 56 77 58 T86 58",1.7)+
  l(white,"M6 39Q8 33 18 33H32M37 33H50",2.4)+shine(76,32,1.15)+shine(24,61,.66)
),grad("aqua","0099ed 8bffff 17d8eb 00bdd6 006ebd 36eedb"),.94);

// Sigaretta spenta col filtro in sughero. Sezione ellittica di tabacco scuro.
const sigaretta=sprite(tilt(-38,
  box(-1,39,100,23,5,"url(#paper)",ink,3.8)+
  p("url(#cork)","M4 40H26Q31 51 26 61H4Q0 60 0 51T4 40")+
  repeat(22,i=>dot(4+(i*17)%21,42+(i*11)%16,.55+i%3*.25,i%2?"#ffe597":"#a74814"))+
  p("#de2643","M25 40H29Q34 51 29 61H25Q30 51 25 40")+
  p("url(#foil)","M31 40H35Q40 51 35 61H31Q36 51 31 40")+
  l("#244482","M41 54 46 47 50 54 54 47 59 54",1.7)+
  l(white,"M6 44H25M37 44H90",2.7)+
  p("#763f24","M94 40C100 39 101 60 94 61C87 62 87 40 94 40Z","#412027",2.5)+
  l("#cc8440","M93 43 95 47 92 50 95 54 93 57",1.9)+dot(96,51,1.5,"#241421")
),grad("paper","d6ebff ffffff fffaf0 d3d9ed 929bbd")+grad("cork","f79c19 ffc657 f79610 bd4c0c")+grad("foil","ffe678 fffcb5 ef8b05 995015"));

// Cartina attorcigliata. Una sola foglia in controluce dietro al cono.
const leaf=g("translate(57 53) rotate(7)",
  p("url(#leaf)","M-2 2Q-21 7 -31 -3L-14 -7Q-29 -14 -31 -28L-9 -16Q-15 -32 0 -51Q11 -34 7 -17L29 -34Q29 -17 13 -8L32 -5Q25 6 4 3L4 10H-1Z",ink,3.5)+
  l("#cbff68","M0 -2V-39M0 -2L-22 -21M0 -2L22 -25M0 -2L19 -3",1.7));
const sigarettaErba=sprite(leaf+tilt(-34,
  p("url(#roll)","M-2 54 16 50 75 40 86 43 89 49 99 44 97 52 89 56 85 65 79 72 16 69 0 69Z",ink,3.5)+
  p("#e4ffc4","M16 52 73 42 79 44 68 49 31 56Z")+
  l("#438c4d","M83 47 79 55 84 62M74 43Q83 60 72 70M57 47Q63 56 59 69M39 49Q45 57 43 68",1.5)+
  repeat(19,i=>dot(29+(i*17)%47,51+(i*11)%16,.8+i%3*.27,["#35764d","#efba38","#f7ffe2"][i%3]))+
  p("url(#tip)","M0 55 20 51Q24 62 20 68H1Z","#9f6b36",1.6)+
  l("#e13b51","M18 53Q22 60 18 68",2.5)+
  l(white,"M5 56 15 54M27 51 66 44",1.9)+
  p("#ae7f39","M86 50 93 49 88 54 84 55Z")
),grad("leaf","d3ff56 66eb23 02a656 045442")+grad("roll","fffadb e8efad 9dca7b 62915a 2a653b")+grad("tip","fff8eb ffeab6 dea35e"));

const cap=(x,y,w,h)=>box(x,y,w,h,3,chrome,ink,2.7)+repeat(7,i=>l("#28295188","M"+(x+3+i*(w-6)/6)+" "+(y+3)+"v"+(h-5),1.2));
const disinfettante=sprite(
  p("url(#glass)","M37 12H63V28Q83 34 83 45V82Q83 92 73 93H27Q17 92 17 82V45Q17 34 37 28Z",ink,4)+
  p("url(#water)","M21 45 Q34 39 49 44T79 44V80Q79 89 69 89H31Q21 89 21 80Z")+
  cap(32,5,36,16)+box(34,20,32,5,1,"#085493",ink,1.5)+
  box(30,46,41,33,4,"#fff9e3","#00497c",2)+
  p("#ff3154","M45 50H55V58H64V67H55V75H45V67H36V58H45Z")+
  l(white,"M23 56V44Q24 37 39 32M23 63V73M33 87H57",3.3)+
  l("#42efff","M76 58V79L73 82",2)+bubble(57,37,3)+bubble(66,41,2)+shine(78,39,1.2),
  grad("glass","084baf 00b8ed abfffb 52ddec 0bb3db 0573c9 122672",true)+grad("water","52fff1 00cbe9 0580ed 172cb1"));

const cremaRinforzante=sprite(tilt(19,
  p("url(#foil)","M21 11H79L69 63Q68 73 59 77H41Q32 73 31 63Z",ink,4)+
  p("url(#brand)","M25 26H75L69 56H31Z")+
  p(white,"M50 29 62 34 60 45 50 53 40 45 38 34Z")+
  p("#00776a","M53 31 42 42H49L47 50 58 38H51Z")+
  l("#e52355","M26 21H74M33 60H67",3)+
  l("#fffef2","M32 17L40 66",2.8)+
  box(19,5,62,9,2,chrome,ink,3)+repeat(12,i=>l("#3a5089","M"+(23+i*5)+" 7v5",1))+
  box(36,75,28,17,3,gold,ink,3)+repeat(5,i=>l("#a55220","M"+(40+i*5)+" 78v11",1.2))+shine(67,21)),
  grad("foil","8995ad e2faff ffffff d6dcfa 939dc5 b3d5ec",true)+grad("brand","035483 00bedc 00d5c7 158596 074265",true),.91);

const smalto=sprite(
  p("url(#ruby)","M36 40H64L83 52V81L73 93H27L17 81V52Z",ink,4)+
  p("#ff81ba","M20 54 37 44H61L73 52 32 54 28 79 20 81Z")+
  p("#b70a5e","M80 54 69 61V79L58 88H72L80 80Z")+
  p("#ffbfec","M22 82H77L71 90H29Z")+
  box(34,5,32,41,5,"url(#lacquer)",ink,3.5)+box(33,38,34,8,2,gold,ink,2)+
  l(white,"M24 59V71M25 76V77M39 10V29M35 86H48",2.7)+
  p(white,"M51 79 36 66C28 54 43 50 51 59C59 50 73 54 66 66Z","#de125d",1.6)+
  shine(72,49,1.25)+shine(34,71,.55),
  grad("ruby","ff639d ff0b86 ff348b b50770 691965")+grad("lacquer","271032 515578 1b153a 090919 413142",true));

const cappelloSbirro=sprite(tilt(-9,
  p("url(#navy)","M15 54 6 46Q1 39 9 31L40 13Q49 8 59 12L90 26Q103 36 87 49L79 62 70 77H22Z",ink,4)+
  l("#79beff","M10 36 42 17Q48 14 56 15L75 23",2.4)+
  p("#142766","M14 48Q49 29 85 43L80 60Q50 52 19 66Z",ink,2.5)+
  p("url(#brim)","M18 61Q48 48 81 57Q82 68 64 79Q27 98 15 77Z",ink,4)+
  p("#657cac","M20 70Q41 58 75 61Q54 62 22 76Z")+
  l("#dc2347","M16 48Q46 35 84 44",4)+l("#ffce3c","M17 56Q48 42 82 51",4)+
  dot(20,54,4,gold,ink,1.8)+dot(79,50,4,gold,ink,1.8)+
  p(gold,"M49 22 54 31 65 32 57 40 59 52 49 47 39 52 41 40 33 32 44 31Z",ink,2.5)+gem(49,38,.68)+shine(58,29)),
  grad("navy","0744b6 385be2 132873 0e1733")+grad("brim","211f3e 0b0e26 30446e"));

const sieroRicrescita=sprite(tilt(41,
  l(ink,"M50 72V105",4)+l("#cbffff","M50 75V104",1.3)+
  box(44,-2,12,24,2,chrome,ink,3)+box(34,-5,32,8,2,"#e6497e",ink,3)+
  box(34,17,32,54,4,"url(#tube)",ink,3.8)+
  box(37,34,26,34,2,"url(#serum)")+
  box(38,25,24,7,1,"#303a5d")+
  box(26,12,48,7,2,chrome,ink,2.6)+
  p(chrome,"M38 71H62L56 80H44Z",ink,2.5)+
  repeat(5,i=>l("#103665","M64 "+(35+i*6)+"h-"+(i%2?7:11),1.7))+
  bubble(49,48,3)+bubble(44,55,2)+l(white,"M40 23V60",2.5)+shine(34,61)),
  grad("tube","72b7ff cffcff 86dbff 487fc1",true)+grad("serum","cbff33 38ed56 05b29c"),.91);

const timbroVincente=sprite(tilt(-9,
  p("url(#handle)","M41 56C45 35 29 36 29 21C29 1 71 1 71 21C71 36 55 35 59 56Z",ink,4)+
  l("#ffd2ae","M36 22Q35 13 47 11",3.5)+
  box(34,46,32,10,3,gold,ink,2.5)+
  box(10,66,80,20,4,"#9f103e",ink,4)+
  box(7,56,86,24,4,gold,ink,4)+
  box(13,60,74,16,2,"#bd133e","#671535",1.6)+
  '<text x="50" y="72" font-size="12" font-family="monospace" font-weight="bold" text-anchor="middle" fill="#ffffbf" textLength="68" lengthAdjust="spacingAndGlyphs">VINCENTE</text>'+
  l("#ff6272","M17 83H70",2)+shine(71,55,1.25)+shine(62,18,.65)),
  grad("handle","9c193d ff3b2b f74d3e d50629 671633",true));

const stripes=repeat(5,i=>p("#effcff","M"+(13+i*16)+" 35h8l6 11h-8Z"));
const clipVirale=sprite(tilt(7,
  box(9,34,82,52,5,"url(#film)",ink,4)+
  box(9,34,82,13,1,"#251e50",ink,2.6)+stripes+
  g("rotate(-17 11 34)",box(9,21,82,13,2,"#251e50",ink,3)+g("translate(0 -13)",stripes))+
  dot(14,39,4,chrome,ink,1.8)+
  box(15,51,70,29,4,"#ed0b68",ink,2)+
  p(white,"M44 55 63 65 44 76Z")+
  l("#ff98c2","M20 54H36",2.2)+shine(81,49,1.4)+shine(68,59,.55)),
  grad("film","782bda 322790 25144c"));

const manoProtesica=sprite(tilt(-8,
  box(35,72,37,22,4,"url(#alloy)",ink,3)+
  box(32,77,43,9,2,chrome,ink,2.4)+
  [[23,14,39,-6],[39,5,46,0],[55,10,42,3],[71,19,37,8]].map(([x,y,h,r])=>
    g("rotate("+r+" "+x+" 47)",box(x,y,13,h,6,chrome,ink,3)+
      box(x,y+13,13,6,1,"#173460",ink,1)+l("#32edff","M"+(x+2)+" "+(y+15)+"h6",1.7)+
      box(x+3,y+3,7,7,2,"#96fbff"))).join("")+
  p(chrome,"M24 50 16 32Q8 25 4 33L9 53 24 68 35 77H65L81 59 82 43 57 40Z",ink,3.4)+
  p("url(#alloy)","M27 45 45 39H78L80 57 62 74H38L26 60Z",ink,2.8)+
  l("#90efff","M32 46 46 42H67M10 35 16 51 24 57",2.3)+
  dot(52,56,14,"#192149",ink,2)+dot(52,56,10,"#28decf","#9ffcff",1.8)+
  p(white,"M50 49H54V54H59V58H54V63H50V58H45V54H50Z")+shine(76,45)),
  grad("alloy","007dc9 004197 212964",true));

const tesseraVIP=sprite(tilt(-17,
  box(5,23,90,60,7,"#813398",ink,4)+box(5,18,90,60,7,gold,ink,3.4)+
  box(10,23,80,50,4,"url(#vip)",ink,2)+
  p("#f9397b","M12 61 46 24H63L18 72H12Z")+
  p("#8351f9","M55 72 89 34V51L69 72Z")+
  p("#ffde6e","M63 40 60 28 68 32 74 25 79 32 86 28 82 40Z",ink,1.8)+
  p(gold,"M15 43H23L29 59 35 43H43L33 68H25ZM47 43H55V68H47ZM60 43H76Q85 43 85 52Q85 61 76 61H68V68H60Z",ink,1.9)+
  box(68,49,9,6,1,"#441166")+
  box(16,28,15,10,2,gold,"#68327d",1.3)+l("#8d5035","M20 28V37M25 28V37M16 33H30",1)+
  shine(84,23,1.3)+shine(34,60,.75)),
  grad("vip","321456 a616a2 29277e 141040",true),.89);

// Rivista da edicola, copertina pop con impronta di rossetto e angolo ripiegato.
const giornalettoPorno=sprite(tilt(12,
  box(19,12,65,78,3,"#edf7ff",ink,3)+
  l("#5e78a3","M24 87H80V23",1.5)+
  p("url(#cover)","M15 8H80V69L66 84H15Z",ink,3.6)+
  l("#ff9adb","M20 13V79",2)+
  p("#ffea38","M24 15H74V31H24Z")+
  '<text x="49" y="28" fill="#821556" text-anchor="middle" font-family="monospace" font-weight="bold" font-size="15" textLength="46" lengthAdjust="spacingAndGlyphs">BACI</text>'+
  p("#da0352","M23 51Q41 31 49 42Q58 29 76 49C63 72 38 75 23 51Z","#4d134c",2.7)+
  p("#ff466a","M28 52Q43 37 49 45Q60 36 71 48L47 53Z")+
  p("#fff3cd","M30 51Q43 48 49 49L70 48Q51 56 30 51Z")+
  l("#ff9dc9","M39 58Q46 63 56 58",2)+
  box(25,70,20,9,0,white)+repeat(7,i=>box(26+i*2.7,71,1+i%2,7,0,ink))+
  p("#ffe5f6","M66 84V69H80Z",ink,2)+shine(66,39)+shine(31,63,.7)),
  grad("cover","741995 ef178c ff6e40 ff1468 7e25ae"),.93);

const erba=sprite(tilt(9,
  box(14,7,72,86,6,"#85ded36e",ink,3.8)+box(18,10,64,80,4,"#9dffe733","#bcfdfa",1.3)+
  p("#154237","M17 81L23 65 34 68 45 63 58 67 72 56 83 63V88H17Z")+
  repeat(27,i=>dot(22+(i*19)%58,70+(i*13)%16,2+i%4,["#bdde54","#648f23","#9dd942","#267740"][i%4],"#064032",.8))+
  g("translate(3 23) scale(.8)",leaf)+box(12,13,76,6,2,"#f84d76",ink,2)+l("#ffb9cf","M17 15H83",1)+
  p("#ffffff65","M20 22H32L20 58ZM78 29L68 83H78Z")+shine(76,24,.8)),
  grad("leaf","d3ff56 66eb23 02a656 045442"));
const gelFilm=grad("gel","dcffff 78e6ff 217ece 163980",true);
const benda=sprite(tilt(-24,
  box(9,24,82,56,11,"url(#gel)",ink,3.6)+box(12,27,76,49,9,"#efffff42","#deffff",1.6)+
  repeat(7,i=>l("#1743879e","M"+(19+i*10)+" 30v44",1.4))+
  dot(51,51,21,"#e7fffc",ink,2)+p("#ed3153","M45 37H57V45H65V57H57V65H45V57H37V45H45Z",ink,1.3)+
  l(white,"M18 31H79",3)+bubble(24,62,4)+bubble(77,42,3)+shine(75,29,.82)),gelFilm);
const ditale=sprite(tilt(-19,
  box(20,29,60,62,16,"url(#gel)",ink,3.3)+
  box(16,54,68,31,9,"#3dd9db",ink,3)+box(20,57,60,24,6,"#68fbed","#d4ffff",1.5)+
  g("translate(50 71) scale(.53)",dolphin)+
  repeat(2,i=>repeat(3,j=>dot(26+i*48,64+j*6,1.4,"#026096")))+
  dot(50,38,29,"#72361a",ink,3.8)+dot(50,34,28,gold,ink,3.2)+dot(50,34,20,"#c56523","#ffea81",2)+
  dot(50,34,17,"#e8902d","#814122",1)+
  repeat(4,i=>dot(43+i%2*14,27+Math.floor(i/2)*14,4.4,ink,"#ffd76c",1.8))+
  l("#fff5d5","M30 23Q35 13 48 12",3)+shine(69,18,.97)),gelFilm);

const items={erba,ditale,benda,cerotto,disinfettante,sigaretta,sigarettaErba,cremaRinforzante,cappelloSbirro,
  sieroRicrescita,smalto,timbroVincente,clipVirale,manoProtesica,tesseraVIP,giornalettoPorno};
export const counterSprites=Object.fromEntries(Object.entries(items).map(([name,url])=>["item-"+name,url]));
counterSprites["cursor-item-ditale"]=ditale.replaceAll("384","56");
