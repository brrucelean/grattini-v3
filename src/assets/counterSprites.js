// Merce da banco. Griglia da 48 unità, ombra sotto la fustella e luce da sinistra.
// I percorsi sono stampati come immagini autonome, anche nella versione offline.
const ink="#301e23", ivory="#ffefc2", paper="#e8cf99", shadow="#98714f";
const gold="#e9a546", brass="#98532f", red="#ae3626", cyan="#2f9188", petrol="#17434b";
const path=(fill,d)=>'<path fill="'+fill+'" d="'+d+'"/>';
const plate=d=>'<path fill="'+ink+'" d="'+d+'" stroke="'+ink+'" stroke-width="2.6" stroke-linejoin="round"/>';
const dots=(x,y,n,gap,color)=>path(color,Array.from({length:n},(_,i)=>'M'+(x+i*gap)+' '+y+'h1.6v1.6h-1.6z').join(''));
const cross=(x,y)=>'<g transform="translate('+x+' '+y+')">'+path(red,"M3 0H7V3H10V7H7V10H3V7H0V3H3Z")+'</g>';
function sprite(body) {
  return "data:image/svg+xml,"+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="144" height="144" viewBox="0 0 48 48" shape-rendering="crispEdges">'+body+'</svg>');
}

// Carta bianca, due filetti vermigli, filtro di sughero. Tabacco asciutto a vista.
const sigaretta =
  plate("M3 32 37 9H41L45 14V17L11 40H7L3 35Z")+
  path(shadow,"M4 32 37 10H41L44 14V17L10 39H7L4 35Z")+
  path(paper,"M4 32 37 10H41L43 14 9 37Z")+
  path(ivory,"M4 32 38 10H41L42 11 7 35Z")+
  path(brass,"M4 32 14 26 20 33 10 39H7L4 35Z")+
  path(gold,"M4 32 14 26 18 31 8 37Z")+
  path("#ffda78","M5 32 14 26 15 28 7 34ZM12 33h2v1h-2Z")+
  path(red,"M14 26 16 25 21 32 19 33ZM18 23 19 22 24 30 23 30Z")+
  path("#9b6039","M37 10H41L44 14V17H41L37 13Z")+
  path(ink,"M38 11H40V13H38ZM41 13H43V15H41ZM10 34h1v1h-1ZM14 30h1v1h-1Z");

// Cartina grezza, punta attorcigliata, cono più largo del filtro di cartoncino.
const sigarettaErba =
  plate("M5 16 9 12 13 13 17 10H21L43 30 44 34 40 39 36 38 11 25 8 21 3 19Z")+
  path("#8d8051","M4 17 9 13 13 14 18 11H21L42 30 43 34 39 38H37L12 24 9 20 4 19Z")+
  path("#c6be78","M4 17 10 15 14 16 18 11H21L42 30 40 34 36 35 13 22Z")+
  path("#f2e6a9","M10 19 18 12H21L42 31 36 30 14 17 8 19 4 17 10 15Z")+
  path("#6e7d47","M15 20 22 21 31 28 22 24ZM25 20 30 24 27 23ZM13 16 16 13 15 17ZM33 25 28 31 30 32 34 26Z")+
  path(ivory,"M34 26 42 31 40 35 31 30Z")+
  path("#465036","M41 31 43 32V34L39 38H37V36Z")+
  path("#274932","M10 34 13 35 10 29 16 33 17 28 20 34 25 31 23 36 27 37 20 39 21 43 18 44 17 39 10 41 13 37Z")+
  path("#90b84d","M12 36 15 36 13 32 17 35 18 31 19 36 23 34 21 37 23 38 18 38 14 39 16 37Z");

const cerotto =
  plate("M4 12 10 6H14L24 16 34 6H38L44 12V16L34 26 43 35V38L37 44H33L24 35 15 44H11L5 38V35L14 26 4 16Z")+
  path("#ac6443","M5 13 11 7H14L42 35V38L36 43H33L5 16Z")+
  path("#e39559","M6 12 11 7H14L42 35V37L36 40 6 14Z")+
  path("#ffcb85","M8 11 11 7H14L40 33 38 34 13 10Z")+
  path(ink,"M12 24 22 14 36 28 26 38Z")+
  path("#b47149","M6 35 34 7H37L43 12V16L15 43H11L6 38Z")+
  path("#efb572","M6 35 34 7H37L42 12 13 41H10L6 37Z")+
  path(ivory,"M6 35 34 7H37L8 37Z")+
  path(shadow,"M14 24 25 13 36 24 24 36Z")+
  path(ivory,"M16 24 25 15 34 24 24 34Z")+
  cross(20,19)+dots(33,12,2,4,brass)+dots(31,15,2,4,brass)+dots(11,35,2,4,brass)+dots(14,32,2,4,brass)+dots(10,12,2,4,brass)+dots(33,36,2,4,brass);

const cremaRinforzante =
  plate("M15 3H44V8H42L34 33 27 37H25L22 44H10L7 41 10 34H13L11 29 15 8Z")+
  path(shadow,"M16 7H42L33 32 26 36H16L12 29Z")+
  path(paper,"M16 7H39L31 31 25 34H17L12 29Z")+
  path(ivory,"M18 7H33L25 33H16L13 28Z")+
  path(petrol,"M15 13H40L35 26H13Z")+
  path(cyan,"M15 13H35L31 24H13Z")+
  path(ivory,"M18 20 20 17H22L23 15H27L26 18H32L28 21H25L22 23H20L21 20Z")+
  path(red,"M16 9H41L40 11H16ZM13 27H35L34 30H12Z")+
  path("#ced1aa","M16 4H43V7H16Z")+dots(17,5,7,4,shadow)+
  path(ink,"M11 33H24L23 35H13Z")+
  path(brass,"M11 35H24L21 43H10L8 41Z")+
  path(gold,"M11 35H21L19 41H9Z")+
  path(ivory,"M12 35H14L12 40H10ZM17 35H18L16 40H15Z");

const disinfettante =
  plate("M16 4H32V12H30V16L38 20 40 24V40L36 44H12L8 40V24L10 20 18 16V12H16Z")+
  path(petrol,"M19 11H29V17L37 21 39 24V39L35 43H13L9 39V24L11 21 19 17Z")+
  path("#246b6d","M20 14H27V18L35 22V39L32 41H14L11 39V23L20 18Z")+
  path(cyan,"M13 21 20 18V14H25V19L32 22V38H13Z")+
  path("#96d6ae","M12 24 16 21 22 19 21 21 17 23V39H13ZM24 15H26V18H24Z")+
  path(ivory,"M14 23H16V28H14ZM19 20H22V21H19ZM14 37H16V39H14Z")+
  path(shadow,"M16 23H35V37H16Z")+
  path(paper,"M16 23H33V36H16Z")+
  path(ivory,"M16 23H29V36H16Z")+cross(19,24)+
  path(brass,"M17 5H31V11H17Z")+
  path(gold,"M17 5H28V10H17Z")+
  path(ivory,"M17 5H31V6H17ZM19 7H21V10H19ZM23 7H24V10H23Z");

const smalto =
  plate("M18 3H30L31 21 36 23 40 27V39L35 44H13L8 39V27L13 23 18 21Z")+
  path("#522335","M18 21H30L36 24 39 28V39L35 43H13L9 39V28L14 24Z")+
  path("#912134","M14 24H34L37 28V39L33 41H14L11 38V28Z")+
  path("#d0323a","M15 25H31L34 29V38H13V28Z")+
  path("#f36151","M15 25H29L22 28 19 38H13V28ZM27 35H31V37H27Z")+
  path("#f5cab3","M14 25H19L15 28V35H12V28ZM10 39H36L33 42H14Z")+
  path(ivory,"M14 26H16V30H14ZM15 40H25V41H15Z")+
  path("#591a35","M27 27 33 32 27 37 21 32Z")+
  path(gold,"M27 28 31 32 27 36 23 32Z")+
  path("#171d29","M19 4H29L30 21H18Z")+
  path("#445155","M20 4H25V20H19Z")+
  path("#a79f7e","M21 5H22V17H20Z")+
  path(brass,"M18 19H30V22H18Z")+
  path(gold,"M18 19H28V21H18Z")+path(ivory,"M20 19H23V21H20Z");

export const counterSprites=Object.fromEntries(
  Object.entries({sigaretta,sigarettaErba,cerotto,cremaRinforzante,disinfettante,smalto})
    .map(([id,art])=>["item-"+id,sprite(art)])
);
