// Emblemi 24×24. Ogni riga è una fila di pixel.
// . trasparenza   # inchiostro   o carta   + luce   x colore della serie
const marks = {
  // Portamonete a scatto, con l'ultimo spiccio.
  fortunaFlash: `
........###.###
.......#oo###oo#
.......#++###+x#
.......####.###
.....###########
....#oo+++++++++#
...#o+#########++#
...#+#oooooxxxx#+#
..#+#ooxxxxxxxxx#+#
..#+#oxxxxxxxxxx#+#
.#+#oxxxxxxxxxxxx#+#
.#+#oxxxxxxxx######+#
.#x#xxxxxxx##oooooo##
.#x#xxxxxx#oo+++++++#
.#x#xxxxx#oo+++##++++#
.#xx#xxxx#o+++###+++x#
..#xx#xxx#o++++##+++x#
..#xxx####+++++##++xx#
...##xxxx#+++#####+xx#
.....#####x+++++++xx#
..........##xxxxxxx#
............#######
`,
  // Due carte sovrapposte, sette di denari.
  setteEMezzo: `
..........############
.........#oooooooooooo#
.........#o+###+###+xo#
.###############+##+xo#
#ooooooooooooooo#++oxo#
#o######oo+++ooo#oo#xo#
#ooooo##o+xxx+oo#oo#xo#
#oooo##oo+xxx+oo#oo#xo#
#ooo##oooo+++ooo#o++xo#
#ooo##oooooooooo#+xx+o#
#oooooo###oooooo#+##+o#
#ooooo#+++##oooo#o++xo#
#oooo#++++++#ooo#oo#xo#
#ooo#++#oo#+#ooo#oo#xo#
#ooo#+#x##x+#ooo#oo#xo#
#ooo#++#xx#+#ooo#++oxo#
#oooo#+++++#oooo#x++xo#
#ooooo#####ooooo#xxxxo#
#ooooooooooooooo#ooooo#
#o+++++++++++++o######
#ooooooooooooooo#
.###############
`,
  // Porta Sfortuna
  portaFortuna: `
..##................##
..###..............###
..#o##............##o#
..#ox##..........##xo#
..#oxx##..####..##xxo#
..#oxxx##########xxxo#
..#ox####o#########xo#
..#x###oo###########x#
..####o###############
.#######x######x#######
.######################
.#oo++++######++++oo###
.##++##++####++##++####
.##++##++####++##++####
.###++++######++++#####
#ooo######o++o######ooo#
.##########++##########
ooo#######o##o#######ooo
...##oo####oo####oo##
..oo.###oooooooo###.oo
........########
........#xx++xx#
.........##oo##
...........##
`,
  // Baffi finti e naso da riccone sul ritratto della banconota.
  fintoMilionario: `
....................##
................####+#
............####++oo+#
........####++ooo##ox#
....####++oooo###ooox#
..##++oooo####oooxxox#
.#++oo#######ooooxxox#
.#oo##ooooooo##ooooox#
.#o+#o######oo#o##oox#
.#o+#o#oooo#oo#o##oox#
.#oo#o###o###o#ooooox#
.#oo#oo#ooo#oo#o####x#
.#xo#oooo++ooo##++xx#
.#xx#oo######o#oxx##
.#xo#o##o#oo###+##
.#xo#ooo##oooo##
.#xo##ooooooo#x#
.#xooo#######xx#
.#x##oxxxxx####
.#xoo++####
.#x####
.##
`,
  puzzle: `
.........#####
........#ooooo#
.......#oo+++++#
.......#o++++xx#
........#++++x#
.########++++x########
#oooooooo+++++ooooooo+#
#o++++++++++++++++++xx#
#o++++++++++++++++++xx#
#o++xx###++++++###++xx#
#oxx##...#++++#...##xx#
####.....#++++#.....###
.........#++++#
####.....#++++#.....###
#ooo##...#++++#...##ox#
#o++++###++++++###++xx#
#o++++++++++++++++++xx#
#o+++++++++++++++++xxx#
#+++++xxxx+++++xxxxxxx#
.########++++x########
.......#o++++xx#
.......#++++xxx#
........#xxxxx#
.........#####
`,
  // Drago con cresta e baffi
  boccaDrago: `
..##.........##
..#o##......#+#
..#oo+##...#++#
...#o++####++#...##
##..#++xxxxxx####+#
#+###xxx++++xxxx+#
.#++xx++ooxxx#####
..#xx+x###xxx#o++###
##+xxx#oo##xxxo++oo#
#+xxx++o##+xxxx###xx##
.#xx+++xxxxxxx#oo+xxo+#
..#++xxxxx####++++x##+#
.##+xxx###oo+##xx+++++#
#+#xxx#.#o#o#..#######
.##xx+#..#.#.##....#o#
.#xx++#.....#+#..##.#
#oxx++#...##++###o#
#oxx+++#.#o+++++++#
#xxx++++##++#oo#+##
#xx#++++++##xxxx#
#x#.##++++++++##
##....########
`,
  miliardario: `
......####..#####
.....#ooo+##ooo+x#
.....#o++#oo+++xx#
......#++#++++xx#
.......#+#++#xx#
.......#########..##
......#xxxxxxxx###++#
.......#########..##
.....##oo+++++++##
....#oo+++++++++xx#
...#oo+++#####+++xx#
..#oo+++##+++##+++xx#
..#o+++##+++++++++xx#
.#o++#########+++++xx#
.#o++++##++++++++++xx#
.#o++#########+++++xx#
.#+++++##++++++++++xx#
.#++++++##+++##+++xxx#
.#x++++++#####+++xxxx#
#++x++++++++++++xxx++x#
#+++xxxxxxxxxxxxxx+++x#
.#####################
`,
  // Pallina della tombola.
  tredici: `
........########
......##oo++++++##
....##ooo+++++++++##
...#ooo+++xxxxxx+++x#
..#ooo++xxooooooxx++x#
..#oo++xoooooooooox+x#
.#oo++xoooooooooooox+x#
.#o++xooooooooooooooxx#
#o+++xooo##oo#####ooxxx#
#o++xooo###ooooo##oooxx#
#++xooo####ooooo##oooxx#
#++xooooo##ooo####oooxx#
#++xooooo##ooo####oooxx#
#++xooooo##ooooo##oooxx#
#++xooooo##ooooo##oooxx#
#x++xo######o#####ooxxx#
.#x++xoooooooooooooxxx#
.#xx++xoooooooooooxxxx#
..#xx++xoooooooooxxxx#
..#xxx++xxxxxxxxxxxx#
...##xxxxxxxxxxxxxx#
.....##xxxxxxxxxx##
.......##########
`,
  maledetto: `
..##................##
.#o#................#o#
.#o#................#o#
#o+#.....######.....#+o#
#o+#...##oooooo##...#+o#
#o++###oooooooooo###++o#
#++++#oooooooooooo#++++#
.#+++#oooooooooooo#+++#
..#++#oo+oooooo+oo#++#
...##oo###oooo###oo##
....#o#####oo#####o#
...#oo##x##oo##x##oo#
...#++##+##oo##+##++#
...#+++###o##o###+++#
....#o++++####++++o#
.....###++#++#++###
.......#ooooooo+#
.......#o#o##o#+#
.......#o#o##o#+#
........#++++++#
.........######
`,
  ruota: `
........########
......##oo++++++##
....##oo++####++++##
...#oo++##xxxx##++++#
..#oo++#o#xxxx#o#++xx#
..#o++#oo#xxxx#oo#++x#
.#o++#ooo#xxxx#ooo#++x#
.#o+#x#oo#xxxx#oo#x#+x#
#o++#xx#oo####oo#xx#++x#
#o+#xxxx##++++##xxxx#+x#
#++#xxxx#+oooo+#xxxx#+x#
#++#xxxx#+o++x+#xxxx#+x#
#++#xxxx#+o++x+#xxxx#+x#
#++#xxxx#++xxx+#xxxx#+x#
#++#oooo##++++##oooo#+x#
#+++#oo#xx####xx#oo#+xx#
.#++#o#xxx#oo#xxx#o#xx#
.#+++#xxxx#oo#xxxx#xxx#
..#+++#xxx#oo#xxx#xxx#
..#x+++#xx#oo#xx#xxxx#
...#xx++##oooo##xxxx#
....##xxx######xxx##
......##xxxxxxxx##
........########
`,
  labirinto: `
.######################
#oooooooooooooooooooooo#
#o++++++++++++++++++++x#
#o+##################xx#
#o+##+++++++##+++++++xx#
#o+##+++++++##+++++++xx#
#o+##++####+##++#######
#o+##++#xx#+##++#++++xx#
#o+##++#oo#+##++#++++xx#
#o+##++#xx#+##++#++##xx#
#o+##++####+#####++##xx#
#o+##++++++++++++++##xx#
#o+##++++++++++++++##xx#
#o+######++##########xx#
#o+++++##++##++++++##xx#
#o+++++##++##++++++##xx#
#####+###++##++##++##xx#
#o++#+#++++##++##++##xx#
#o++#+#++++##++##++##xx#
#o++###++####++##++##xx#
#o+++++++##.#+x##++++xx#
#xxxxxxxx##.#+x##xxxxxx#
.#########..###.#######
`,
  // Ciliegie della slot
  grattaCombina: `
.........######...####
.......##oooo++###++x#
......#ooo+++++++#+x#
.....#o+++++++xx##x#
....#++++++xxx###+#
....##########.#++#
..............#+##+#
............##+#.#+#
..........##++#..#+#
........##++##...#+#
......##++##....#+#
...###++###.....#+#
..#oo+xx+xx#..##++####
.#oo+xxxxxxx##oo+xx+xx#
.#o+xxxxxxxx##o+xxxxxx#
#o+xxxxxxx##o+xxxxxxxxx#
#o+xxxxxxx##o+xxxxxxxxx#
#xxxxxxxxx##xxxxxxxxxxx#
.#xxxxxxxx##xxxxxxxxxx#
.#xxxxxx##..#xxxxxxx###
..##xxx##....##xxx###
....###........###
`,
  mappaTesor0: `
....################
..##ooo+++++++++++++##
.#o++##############++x#
.#o+#xx#++#xx#++#xx#+x#
.#o+#xx#++#xx#++#xx#+x#
.#++################++#
.#++#...#oo#.......#++#
.###..###++#..###...###
.....#oo+###.#ooo#..##
..####++#ooo##+++###++#
.#ooo###+oo++#++#oo#++#
#o+++###+++++###+++####
########################
#oo++++++######+++++++x#
#++#####o++++++x#####xx#
#++#xxx#o++##++x#xxx#xx#
#++#xxx#o+####+x#xxx#xx#
#++#xxx#o++##++x#xxx#xx#
#++#xxx##+++++x##xxx#xx#
#++#####x######x#####xx#
#++++++++++++++++++++xx#
.######################
`,
  doppioOnulla: `
..........####
........##oooo##
......##oooooooo##
....##ooo##ooooooo##
..##ooooo##ooooooooo##
.#oooooooooooo##oooooo#
#o##oooooooooo##oooo##+#
#ooo##oooooooooooo##+++#
#ooooo##oooooooo##+++++#
#oo##ooo##oooo##+++##++#
#oo##ooooo####+++++##++#
#oooooooooo##++##++++++#
#oooooooooo##++##++++++#
#oooooo##oo##++++++++xx#
#oooooo##oo##++++++##xx#
#oooooooooo##++++++##xx#
#oooooooooo##++##++++xx#
.#xoooooooo##++##+++xx#
..##xoooooo##+++++xx##
....##xoooo##+++xx##
......##xoo##+xx##
........##x##x##
..........####
`,
  mahjong: `
.......................
..###################..
.#ooooooooooooooooooo#.
.#o#################ox#
.#o#xxxxxxxxxxxxxxx#ox#
.#o#x#############x#ox#
.#o#x#+++++#+++++#x#ox#
.###x#+#######+++#x#ox#
.#o#x#+#ooooo#+++#x#ox#
.#o#x###oo#oo###+#x#ox#
.#o#x#+#o###o#+#o#x#ox#
.#o#x###oo#oo###+#x#ox#
.#o#x#+#ooooo#+++#x#ox#
.###x#+#######+++#x#ox#
.#o#x#+++++#+++++#x#ox#
.#o#x#############x#ox#
.#o#xxxxxxxxxxxxxxx#ox#
.#o#################ox#
.#ooooooooooooooooooox#
..#####################
...#xx#...........#xx#.
...####...........####.
`,
  // Casco da officina con nervatura e visiera.
  jackpotMix: `
.........######
........#o++++x#
......###o++++x###
....##o+#o++++x#++##
...#oo++#o++++x#+++x#
..#oo+++#o++++x#+++xx#
..#o++#+#+++++x#+#++x#
.#oo+##+#+++++x#+##+xx#
.#o++##+#+++++x#+##+xx#
.#o++##+#+++++x#+##+xx#
.#+++##+########+##+xx#
.#++++++++++++++++++xx#
.######################
#ooooooo++++++++++++++x#
#++++++++++++++++++++xx#
.######################
..#xxx#..........#xxx#
...#xx#..........#xx#
....###..........###
`,
  turistaPerSempre: `
...####.....####
..#oo++###.#oo++##
.#o+++++++#+o++++x#
#+++####+++++++##+x#
.###..##+++++##..###
....##o++###++####
...#o++##oox#o++++##
..#o++#+#xx#.#+++++x#
.#o++#++#++#..##++xx#
.#++#+x#o+x#....##+x#
.#x#+x##++x#......###
.##+x#.#o+x#......###
..#x#..#xx+#....##ooo##
..##...#o++#...#o+++++#
........#++x#..#++++++#
........#xxx#..#+++++x#
........#o++x#..#xxx##
.......###++x########
.....##oo+++++++xx+++#
...##oo+++++++++++++xx#
..#####################
.#oooo###oooo###oooo###
..####...####...####
`,
};

// Un tracciato per inchiostro. Raggruppa le sequenze orizzontali solo
// all'inizializzazione del modulo, mai durante il movimento del biglietto.
function trace(sprite) {
  const rows = sprite.trim().split("\n");
  const offsetY = Math.floor((24 - rows.length) / 2);
  const paths = { "#": "", o: "", "+": "", x: "" };
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length;) {
      const key = row[x];
      let end = x + 1;
      while (row[end] === key) end++;
      if (key !== ".") paths[key] += `M${x} ${y + offsetY}h${end - x}v1H${x}Z`;
      x = end;
    }
  });
  return paths;
}

const plates = Object.fromEntries(Object.entries(marks).map(([id, sprite]) => [id, trace(sprite)]));

export function TicketMark({ id, ink = "#161d38", paper = "#fff1ca", accent = "#ffcf38", color = "#e83927" }) {
  const plate = plates[id] ?? plates.fortunaFlash;
  return (
    <svg aria-hidden="true" focusable="false" width="100%" height="100%"
      viewBox="0 0 24 24" shapeRendering="crispEdges">
      <path d={plate["#"]} fill={ink} />
      <path d={plate.o} fill={paper} />
      <path d={plate["+"]} fill={accent} />
      <path d={plate.x} fill={color} />
    </svg>
  );
}
