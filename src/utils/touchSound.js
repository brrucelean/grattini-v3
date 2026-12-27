// Timbro e altezza restano legati all'oggetto anche quando cambia posto.
// Tre registri della stessa pentatonica, da Do4 a La6.
const families = {
  bottone:"wood", ditale:"wood", bullone:"steel", unghiaFinta:"wood", plettro:"string", moneta_argento:"coin",
  moneta_oro:"coin", discoRotto:"glass", chiaveOttone:"steel", portaChiavi:"steel", gettoneLavaggio:"coin",
  monetaCinese:"coin", guantoBoss:"wood", coltelloAffilato:"steel", fasciaPolso:"string", guantoFerro:"steel",
};
const notes = [261.63,293.66,329.63,392,440];
export const toolSounds = Object.fromEntries(Object.entries(families).map(([id,family],i) =>
  [id,{family, hz:notes[i%5] * 2 ** Math.floor(i/5)}]));

// Rapporto del parziale, durata del corpo, attacco in frazione della nota,
// intensità dell'armonico e frequenza della componente di rumore.
const voices = {
  wood:   [2.67,.118,.72,.24,820],
  steel:  [2.76,.165,.93,.26,2400],
  string: [2,.225,.84,.32,1150],
  coin:   [2.13,.205,.96,.29,3000],
  glass:  [3,.236,.95,.24,3650],
  paper:  [1.50,.085,.67,.15,1400],
};

export function timbreFor(id) {
  return toolSounds[id]?.family || "paper";
}

export function playTouch(ac, master, sound, strength = 1, pan = 0) {
  const {hz, family} = sound;
  const [ratio, length, start, shine] = voices[family];
  const t = ac.currentTime;
  const out = ac.createStereoPanner?.() || master;
  if (out !== master) {
    out.pan.value = Math.max(-.55,Math.min(.55,pan));
    out.connect(master);
  }
  // Il piccolo glissato iniziale è il "blip". La coda non si innesca di nuovo
  // da sola, quindi si può suonare anche avanti e indietro sulla stessa fila.
  function strike(frequency, level, duration, glide, delay) {
    const source = ac.createOscillator(), envelope = ac.createGain();
    const at = t + delay;
    source.type = family === "string" && !delay ? "triangle" : "sine";
    source.frequency.setValueAtTime(frequency * glide, at);
    source.frequency.exponentialRampToValueAtTime(frequency, at + .022);
    envelope.gain.setValueAtTime(0,at);
    envelope.gain.linearRampToValueAtTime(level * strength,at+.004);
    envelope.gain.exponentialRampToValueAtTime(.0001,at+duration);
    source.connect(envelope);
    envelope.connect(out);
    source.start(at);
    source.stop(at+duration+.01);
  }
  strike(hz,.072,length,start,0);
  strike(hz*ratio,.072*shine,length*.59,1.04,.003);
}
export const noiseBand = family => voices[family][4];
