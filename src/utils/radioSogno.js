// Un accordo ogni 4,8 s. Le code si sovrappongono all'accordo successivo.
// Nessun campione esterno e nessun tiro a carico del generatore della partita.
const voicings = [
  [41, 48, 57, 64, 67, 72],
  [45, 52, 60, 64, 67, 71],
  [38, 45, 57, 60, 65, 69],
  [34, 41, 53, 60, 62, 69],
  [41, 48, 55, 60, 64, 67],
  [36, 43, 55, 59, 62, 67],
  [34, 41, 53, 57, 60, 65],
  [36, 43, 55, 62, 65, 72],
];

export function dreamChord(ac, bus, at, index) {
  const notes = voicings[index % voicings.length];
  const voice = (note, offset, rise, length, level, cents=0) => {
    const osc = ac.createOscillator(), envelope = ac.createGain();
    const start = at + offset;
    osc.type = "sine";
    osc.frequency.value = 440 * 2 ** ((note-69+cents/100)/12);
    envelope.gain.setValueAtTime(0,start);
    envelope.gain.linearRampToValueAtTime(level,start+rise);
    envelope.gain.setTargetAtTime(0,start+rise,(length-rise)/4.5);
    envelope.gain.setValueAtTime(0,start+length);
    osc.connect(envelope);
    envelope.connect(bus);
    osc.start(start);
    osc.stop(start+length+.01);
  };
  // Tappeto morbido, leggero battimento al centro e due note di vetro.
  notes.slice(0,5).forEach((note,i)=>{
    voice(note,0,index===0 ? .32 : 1.65,8.6,[.028,.018,.024,.016,.012][i]);
    if(i===2 || i===3) voice(note,.07,1.15,7.8,.009,5);
  });
  voice(notes[5],.02,.08,4.7,.023);
  voice(notes[5]+12,.05,.22,2.4,.004,-3);
  voice(notes[4],2.65,.25,4,.013);
}
