import { dreamChord } from "./utils/radioSogno.js";
import {createMiniCassa} from "./utils/miniCassa.js";
import { musicClock } from "./utils/musicClock.js";
import { toolSounds, playTouch, noiseBand, timbreFor } from "./utils/touchSound.js";
import { prefersReducedMotion } from "./utils/motion.js";
import { emitFx } from "./utils/fx.js";

// ─── AUDIO ENGINE ────────────────────────────────────────────
export const AudioEngine = (() => {
  let hushed = false;
  let ctx = null;
  let masterGain = null;        // nodo gain globale — volume istantaneo su tutto
  let masterLimiter = null;     // contiene jackpot/impatti senza alzare gli hover
  let bgIntervalId = null;
  let musicBus = null;
  let sleeping = false;
  let speaker=false, drumBus=null, beatBox=null;
  const releaseBus=(bus,fade=.012)=>{
    if(!bus)return;
    const now=bus.context.currentTime;
    bus.gain.setValueAtTime(bus.gain.value,now);
    bus.gain.linearRampToValueAtTime(0,now+fade);
    setTimeout(()=>bus.disconnect(),fade*1000+20);
  };
  const releaseDrums=()=>{
    releaseBus(drumBus);
    drumBus=null;
    beatBox=null;
  };
  const releaseMusic=(fade)=>{
    releaseDrums();
    releaseBus(musicBus,fade);
    musicBus=null;
  };
  const clearMusic = () => {
    clearInterval(bgIntervalId);
    bgIntervalId=null;
    releaseMusic();
  };
  let switchTimeoutId = null;
  let currentTheme = null;
  let pendingTheme = null;      // tema in attesa nel debounce (fix race A→B→A)
  let masterVolume = 0.7;
  let uiCleanup = null;
  const lastPlayed = new Map();

  const mayPlay = (key, cooldownMs) => {
    const now = performance.now();
    const last = lastPlayed.get(key) || 0;
    if (now - last < cooldownMs) return false;
    lastPlayed.set(key, now);
    return true;
  };

  const getCtx = () => {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === "suspended") ctx.resume().catch(() => {});
    return ctx;
  };

  // Pool di buffer di rumore per lo scratch — generato una sola volta invece di
  // riempire ~3500 campioni con Math.random() ad ogni singolo mousemove/touchmove
  // (misurato: 205 GainNode + 12 AudioBuffer creati in 4s di scratch continuo).
  let scratchBufferPool = null;
  const getScratchBuffer = () => {
    const ac = getCtx();
    if (!scratchBufferPool || scratchBufferPool.length === 0 || scratchBufferPool[0].sampleRate !== ac.sampleRate) {
      const bufSize = Math.floor(ac.sampleRate * 0.08);
      scratchBufferPool = Array.from({ length: 6 }, () => {
        const buf = ac.createBuffer(1, bufSize, ac.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < bufSize; i++) data[i] = (Math.random()*2-1) * 0.25;
        return buf;
      });
    }
    return scratchBufferPool[Math.floor(Math.random() * scratchBufferPool.length)];
  };

  // Tutti i suoni passano per questo nodo — cambiare gain = volume immediato
  const getMaster = () => {
    const ac = getCtx();
    if (!masterGain || masterGain.context.state === "closed") {
      masterGain = ac.createGain();
      masterGain.gain.value = masterVolume;
      masterLimiter = ac.createDynamicsCompressor();
      masterLimiter.threshold.value = -20;
      masterLimiter.knee.value = 16;
      masterLimiter.ratio.value = 5;
      masterLimiter.attack.value = 0.004;
      masterLimiter.release.value = 0.16;
      masterGain.connect(masterLimiter); masterLimiter.connect(ac.destination);
    }
    return masterGain;
  };

  // Suona un tono — il volume individuale è relativo, masterGain gestisce il livello globale
  const playTone = (freq, dur, type="square", vol=0.08, startTime=0, beat=null) => {
    if (masterVolume === 0) return;
    try {
      const ac = getCtx();
      const t = beat?.at ?? (ac.currentTime + startTime);
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.connect(gain); gain.connect(beat?.bus ?? getMaster());
      osc.type = type; osc.frequency.value = freq;
      gain.gain.setValueAtTime(vol, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.start(t);
      osc.stop(t + dur + 0.01);
    } catch(e) {}
  };

  // Zelda-style harp pluck: attacco istantaneo, decay risonante, shimmer all'ottava
  const playHarp = (freq, vol = 0.05, startTime = 0, beat = null) => {
    if (masterVolume === 0) return;
    try {
      const ac = getCtx();
      const t = beat?.at ?? (ac.currentTime + startTime);
      // Corpo principale — triangle (caldo, armonico)
      const osc = ac.createOscillator();
      const g = ac.createGain();
      osc.type = "triangle"; osc.frequency.value = freq;
      osc.connect(g); g.connect(beat?.bus ?? getMaster());
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(vol, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
      osc.start(t); osc.stop(t + 0.55);
      // Shimmer ottava — sine tenue, ritardo 40ms (effetto riverbero naturale)
      const osc2 = ac.createOscillator();
      const g2 = ac.createGain();
      osc2.type = "sine"; osc2.frequency.value = freq * 2;
      osc2.connect(g2); g2.connect(beat?.bus ?? getMaster());
      g2.gain.setValueAtTime(0, t + 0.04);
      g2.gain.linearRampToValueAtTime(vol * 0.2, t + 0.06);
      g2.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
      osc2.start(t + 0.04); osc2.stop(t + 0.55);
    } catch(e) {}
  };

  // Fruscio breve e filtrato. Un solo generatore serve carta, CRT e impatti,
  // ma ogni famiglia ha banda e inviluppo propri: il mix resta coerente.
  const playNoise = ({ duration=.05, volume=.03, frequency=1800, q=.7, type="bandpass", startTime=0 } = {}) => {
    if (masterVolume === 0) return;
    try {
      const ac = getCtx();
      const length = Math.max(1, Math.floor(ac.sampleRate * duration));
      const buffer = ac.createBuffer(1, length, ac.sampleRate);
      const channel = buffer.getChannelData(0);
      for (let i=0; i<length; i++) {
        const env = Math.sin(Math.PI * i / length);
        channel[i] = (Math.random() * 2 - 1) * env;
      }
      const source = ac.createBufferSource(); source.buffer = buffer;
      const filter = ac.createBiquadFilter(); filter.type = type; filter.frequency.value = frequency; filter.Q.value = q;
      const gain = ac.createGain(); const t = ac.currentTime + startTime;
      gain.gain.setValueAtTime(.0001, t);
      gain.gain.exponentialRampToValueAtTime(volume, t + Math.min(.012, duration * .25));
      gain.gain.exponentialRampToValueAtTime(.0001, t + duration);
      source.connect(filter); filter.connect(gain); gain.connect(getMaster());
      source.start(t); source.stop(t + duration + .01);
    } catch {}
  };

  // Le entrate in una fila hanno attacchi corti, con meno volume se ravvicinate.
  let lastStrike = -Infinity;
  function strike(sound, pan = 0, level = 1) {
    if (!masterVolume || !sound) return;
    try {
      const ac = getCtx();
      // Un browser può richiedere un clic prima di riprodurre audio.
      // Evita di accodare hover che partirebbero insieme allo sblocco.
      if (ac.state !== "running") return;
      const gap = ac.currentTime - lastStrike;
      if (gap < .018) return;
      lastStrike = ac.currentTime;
      const intensity = level * (gap < .085 ? .76 : 1);
      playTouch(ac, getMaster(), sound, intensity, pan);
      playNoise({duration:.026, volume:.018*intensity, frequency:noiseBand(sound.family)});
    } catch { /* Il gioco funziona anche senza Web Audio. */ }
  }

  return {
    hush(value) { hushed=value; if(value)releaseMusic(); },
    radioStatic(value) {
      if (masterVolume && mayPlay("radio", 62))
        playNoise({duration:.083, volume:.032, frequency:440+value*14, q:.65});
    },
    breath() { playNoise({duration:1.24,volume:.085,frequency:230,q:1.8}); playTone(57,.92,"sine",.05); },
    ember() { playNoise({duration:.19,volume:.035,frequency:3100}); },
    snapJaw() { playNoise({duration:.25,volume:.17,frequency:430}); playTone(54,.32,"sawtooth",.08); },
    stamp() {
      playNoise({duration:.09,volume:.15,frequency:720});
      playTone(104,.095,"triangle",.09);
    },
    scratch: (speed = .5, toolId) => {
      if (!mayPlay("scratch", 38)) return;
      if (masterVolume === 0) return;
      try {
        const ac = getCtx();
        const src = ac.createBufferSource();
        src.buffer = getScratchBuffer();
        const filt = ac.createBiquadFilter();
        filt.type = "bandpass"; const energy = Math.max(0, Math.min(1, speed));
        filt.frequency.value = 1150 + noiseBand(timbreFor(toolId)) * .64 + 1700 * energy + Math.random()*240;
        filt.Q.value = 0.6;
        const gain = ac.createGain(); gain.gain.setValueAtTime(.085 + .14 * energy, ac.currentTime);
        gain.gain.exponentialRampToValueAtTime(.001, ac.currentTime + .075);
        src.connect(filt); filt.connect(gain); gain.connect(getMaster());
        src.start(); src.stop(ac.currentTime + 0.09);
      } catch(e) {}
    },
    win: () => {
      emitFx("powerup", 0.6); // lente liquida e aura (utils/fx.js)
      [523,659,784,1047].forEach((f,i) => setTimeout(()=>playTone(f,0.24,"triangle",0.058), i*105));
    },
    lose: () => {
      [330,220,150].forEach((f,i) => setTimeout(()=>playTone(f,0.22,"sawtooth",0.06), i*115));
    },
    // UI tattile: carta/plastica morbida, non bleeps da menu generico.
    almost: () => {
      if (!masterVolume || !mayPlay("almost", 240)) return;
      playTone(523.25,.12,"sine",.044);
      playTone(783.99,.18,"sine",.038,.073);
    },
    toolNote: (id, pan = 0) => strike(toolSounds[id], pan),
    clink: strength=>{
      if(!masterVolume || !mayPlay("pocket",90))return;
      strike({hz:620+strength*510,family:"coin"},0,.14+strength*.26);
    },
    catArrive: column => {
      if (!masterVolume) return;
      const pan=(column-1)*.65;
      strike({hz:570, family:"paper"},pan,.56);
      playNoise({duration:.16,volume:.026,frequency:1740,q:.55});
      playTone(1040,.11,"sine",.043,.08);
      playTone(1390,.21,"sine",.039,.18);
    },
    catStep: (caught, column) => {
      if (!masterVolume) return;
      const pan=(column-1)*.65;
      strike({hz:caught ? 780 : 220, family:"paper"},pan,.52);
      playNoise({duration:.09,volume:.028,frequency:1200,q:.6});
      playNoise({duration:.064,volume:.022,frequency:1640,q:.55,startTime:.115});
      if (caught) playTone(1550,.14,"sine",.025,.055);
    },
    // Martelletto sordo, scatto della lamina, denti del totalizzatore.
    lastKnock: (index=0) => {
      if(!masterVolume||!mayPlay("lastKnock",340))return;
      playTone(79+index*3,.16,"sine",.102);
      playTone(113,.093,"triangle",.047,.118);
      playNoise({duration:.035,volume:.052,frequency:345,q:.62});
    },
    foilClick:()=>{
      if(!masterVolume||!mayPlay("foil",220))return;
      playNoise({duration:.05,volume:.055,frequency:2200});
      playTone(240,.085,"triangle",.052);
    },
    boltImpact(magnetic=false){
      if(!masterVolume)return;
      playNoise({duration:.07,frequency:625,volume:.085,q:.65});
      playTone(99,.12,"triangle",.085);
      playTone(1740,.125,"sine",.038,.017);
      playTone(2655,.13,"sine",.012,.025);
      if(magnetic)playTone(367,.16,"triangle",.037,.088);
    },
    registerStep:(index,positive,kind)=>{
      if(!masterVolume)return;
      if(positive && kind==="gold"){
        // Tre colpi corti, uno per timbro.
        for(let i=0;i<3;i++){
          playNoise({duration:.038,frequency:1170,volume:.046,startTime:i*.073});
          playTone(160+i*24,.055,"triangle",.062,i*.073);
        }
        playTone(2060,.27,"sine",.029,.15);
        return;
      }
      if(positive && kind==="seal"){
        playNoise({duration:.14,frequency:670,volume:.085});
        playTone(86,.14,"triangle",.083);
        playNoise({duration:.042,frequency:2100,volume:.04,startTime:.088});
        return;
      }
      if(positive && kind==="cat"){
        playTone(1160,.24,"sine",.046);
        playTone(2324,.18,"sine",.021,.009);
        playTone(1168,.14,"sine",.026,.111);
        return;
      }
      if(positive && kind==="serial"){
        playNoise({duration:.092,frequency:3400,volume:.039});
        playTone(635,.057,"triangle",.051);
        playTone(1250,.125,"sine",.035,.053);
        return;
      }
      const hz=positive?615*Math.pow(1.16,Math.min(index,7)):218;
      playNoise({duration:.041,volume:.075,frequency:970});
      playTone(109,.105,"triangle",.077);
      playTone(hz,.209,"sine",.062,.019);
      playTone(hz*2.03,.138,"sine",.019,.034);
      if(positive)playNoise({duration:.033,volume:.027,frequency:3100,startTime:.085});
    },
    paperNote: (index = 0) => {
      if (!mayPlay("paper", 48)) return;
      strike({hz:[392,440,523,587,659][index % 5], family:"paper"}, 0, .66);
      if (ctx?.state === "running") playNoise({duration:.065,volume:.017,frequency:1360,q:.45});
    },
    hover: () => {
      if (!mayPlay("hover", 85)) return;
      playTone(1180 + Math.random()*90, .018, "sine", .018);
      playNoise({duration:.018, volume:.007, frequency:2800});
    },
    click: () => {
      if (!mayPlay("click", 32)) return;
      playTone(540 + Math.random()*35, .035, "triangle", .055);
      playTone(260, .045, "sine", .025, .008);
      playNoise({duration:.025, volume:.016, frequency:1450});
    },
    nailTap: (variant = null) => {
      if (!mayPlay("nail", 55)) return;
      const profiles = [
        {f:330,type:"sine",noise:720}, {f:410,type:"triangle",noise:930},
        {f:505,type:"sine",noise:1180}, {f:620,type:"triangle",noise:1460},
        {f:760,type:"sine",noise:1780},
      ];
      const index = Number.isFinite(Number(variant))
        ? Math.abs(Number(variant)) % profiles.length
        : Math.floor(Math.random() * profiles.length);
      const p = profiles[index];
      const detune = .975 + Math.random() * .05;
      playTone(p.f * detune, .04, p.type, .04);
      playTone(p.f * 1.5 * detune, .025, "sine", .013, .008);
      playNoise({duration:.02, volume:.011, frequency:p.noise, q:.9});
    },
    dealCards: count => {
      for(let i=0;i<count;i++){
        const at=.06+i*.074;
        playNoise({duration:.049,volume:.063,frequency:1800+(i%3)*250,q:.67,startTime:at});
        playTone(235+i*7,.043,"triangle",.047,at+.013);
      }
    },
    cardTap: () => {
      if (!mayPlay("card", 55)) return;
      playNoise({duration:.06, volume:.027, frequency:1150 + Math.random()*260, q:.55});
      playTone(235 + Math.random()*24, .055, "sine", .026);
    },
    itemTap: () => {
      if (!mayPlay("item", 60)) return;
      playTone(760 + Math.random()*65, .035, "triangle", .035);
      playNoise({duration:.028, volume:.014, frequency:2100, q:1.1});
    },
    select: () => {
      playTone(720 + Math.random()*30, .045, "triangle", .045);
      playTone(1080, .055, "sine", .025, .025);
    },
    panelOpen: () => {
      if (!mayPlay("panel", 180)) return;
      playNoise({duration:.09, volume:.022, frequency:1050});
      playTone(190, .11, "sine", .035);
      playTone(430, .07, "triangle", .025, .04);
    },
    bagToggle: (opening = true) => {
      if (!mayPlay("bag", 140)) return;
      playNoise({duration:.11, volume:.035, frequency:opening ? 1750 : 1250, q:.45});
      playTone(opening ? 285 : 220, .10, "triangle", .038);
      playTone(opening ? 690 : 510, .045, "sine", .024, .055);
    },
    // Motore a passi, aghi e fine corsa della stampante dello sportello.
    duelCue: (boss,speed=1) => {
      if(boss==="boss")return AudioEngine.brokerFeed(speed);
      if(boss==="romanaccio"){
        playTone(1040,.068,"square",.021);
        playNoise({duration:.09,volume:.07,frequency:770,q:.7,startTime:.09});
      }else if(boss==="napoletano"){
        for(let i=0;i<4;i++) playNoise({duration:.055,volume:.065,frequency:1570+i*220,q:1.3,startTime:i*.081/speed});
      }else{
        playTone(53,.66,"triangle",.085);
        playNoise({duration:.71,volume:.074,frequency:390,q:1.9});
        playNoise({duration:.52,volume:.049,frequency:990,q:1.4,startTime:.25});
      }
    },
    duelParry: boss => {
      if(boss==="boss")return AudioEngine.brokerStall();
      playTone(boss==="drago"?118:236,.19,"triangle",.065);
      playNoise({duration:.15,volume:.065,frequency:820,q:1.1});
    },
    brokerFeed: (speed = 1) => {
      if (!mayPlay("brokerFeed", 100)) return;
      playTone(104*speed,.18/speed,"sawtooth",.025);
      for (let i=0;i<6;i++) {
        const t=i*.025/speed;
        playNoise({duration:.017,volume:.027,frequency:i%2?1750:980,q:1.9,startTime:t});
        playTone((i%2?530:470)*speed,.019,"square",.018,t);
      }
      playTone(88,.09,"triangle",.047,.16/speed);
    },
    brokerStall: () => {
      playNoise({duration:.10,volume:.06,frequency:780,q:.75});
      playTone(73,.32,"sawtooth",.044);
      playTone(62,.12,"square",.034,.21);
      playNoise({duration:.05,volume:.044,frequency:2100,startTime:.24});
    },
    slotStart: () => {
      playNoise({duration:.12, volume:.035, frequency:760, q:.45});
      playTone(105, .16, "sawtooth", .04);
      playTone(420, .055, "square", .035, .05);
    },
    slotTick: (step=0) => {
      if (!mayPlay("slotTick", 42)) return;
      const lift = Math.min(180, step * 7);
      playTone(260 + lift + Math.random()*25, .025, "square", .035);
      playNoise({duration:.018, volume:.012, frequency:1250 + lift*2, q:1});
    },
    slotStop: (reel=0) => {
      playTone(210 + reel*85, .065, "triangle", .052);
      playTone(520 + reel*130, .045, "square", .025, .018);
    },
    slotResult: (kind="lose") => {
      if (kind === "jackpot" || kind === "superjackpot") emitFx("powerup", kind === "superjackpot" ? 1.3 : 1);
      if (kind === "superjackpot") {
        [659,784,988,1318].forEach((f,i) => playTone(f,.22,"triangle",.062,i*.075));
        playNoise({duration:.22, volume:.035, frequency:2600, startTime:.08});
      } else if (kind === "jackpot") {
        [523,659,784].forEach((f,i) => playTone(f,.18,"triangle",.052,i*.08));
      } else if (kind === "small") {
        playTone(660,.09,"triangle",.045); playTone(880,.12,"sine",.035,.07);
      } else {
        playTone(185,.08,"square",.035); playTone(125,.12,"sawtooth",.025,.06);
      }
    },
    transition: () => {
      if (!mayPlay("transition", 260)) return;
      playNoise({duration:.12, volume:.018, frequency:820, q:.5});
      playTone(155, .14, "sine", .025);
    },
    reveal: () => {
      if (!mayPlay("reveal", 75)) return;
      playNoise({duration:.045, volume:.025, frequency:2350});
      playTone(880 + Math.random()*75, .06, "triangle", .04, .015);
    },
    error: () => {
      if (!mayPlay("error", 220)) return;
      playTone(155, .08, "square", .06);
      playTone(112, .10, "sawtooth", .045, .055);
    },
    purchase: () => {
      playNoise({duration:.055, volume:.025, frequency:1900});
      playTone(880, .055, "triangle", .055);
      playTone(1320, .09, "sine", .04, .055);
    },
    // Gettone inserito nella slot: tintinnio d'ottone, scivolata nella
    // fessura, fermo della camma. Firma "Oggetto" (vedi AUDIO-DESIGN-SYSTEM).
    tokenInsert: () => {
      emitFx("powerup", 0.35);
      if (!mayPlay("token", 180)) return;
      playTone(1480, .05, "triangle", .04);
      playTone(2220, .07, "sine", .026, .018);
      playNoise({duration:.09, volume:.02, frequency:3200, q:.8, startTime:.05});
      playTone(240, .07, "square", .035, .15);
      playTone(560, .035, "triangle", .022, .17);
    },
    crtGlitch: () => {
      if (!mayPlay("crt", 5000)) return;
      playNoise({duration:.18, volume:.055, frequency:1550, q:.7});
      playTone(73, .14, "sawtooth", .018);
    },
    // "Voce" a blip degli NPC mentre il testo si scrive
    talkBlip: (freq) => playTone(freq, 0.04, "square", 0.05),
    // Scatto meccanico della mappa — "slot reel stop"
    mapTick: () => {
      playTone(300, 0.022, "square", 0.11);
      playTone(620, 0.012, "square", 0.05, 0.008);
    },
    dialogueTick: () => playTone(520 + Math.random()*160, 0.018, "square", 0.018),
    cash: () => {
      // Ka-ching! coin drop + register bell
      playTone(1200, 0.06, "triangle", 0.055);
      playTone(1800, 0.08, "triangle", 0.045, 0.06);
      playTone(2400, 0.12, "sine", 0.035, 0.12);
      playHarp(1568, 0.04, 0.10); // G6 shimmer
    },
    // ─── SFX COMBATTIMENTO ─────────────────────────────────────
    heal: () => {
      emitFx("powerup", 0.5);
      // Cura: chime caldo ascendente + sparkle — sensazione positiva
      [523, 659, 880].forEach((f, i) => playHarp(f, 0.06, i * 0.07));
      playTone(1760, 0.18, "sine", 0.05, 0.14);
    },
    hitEnemy: () => {
      emitFx("impact", 0.55);
      // Colpo inflitto: impatto secco "thud" + crack corto (diverso dal dolore player)
      playTone(180, 0.07, "square", 0.16);
      playTone(95, 0.13, "sawtooth", 0.13, 0.02);
      if (masterVolume === 0) return;
      try {
        const ac = getCtx();
        const bufSize = Math.floor(ac.sampleRate * 0.05);
        const buf = ac.createBuffer(1, bufSize, ac.sampleRate);
        const d = buf.getChannelData(0);
        for (let i = 0; i < bufSize; i++) d[i] = (Math.random() * 2 - 1) * 0.35 * (1 - i / bufSize);
        const src = ac.createBufferSource(); src.buffer = buf;
        const g = ac.createGain(); g.gain.value = 0.5;
        src.connect(g); g.connect(getMaster()); src.start();
      } catch {}
    },
    perfectHit: () => {
      emitFx("impact", 1);
      // Colpo PERFETTO: doppio ding brillante + shimmer
      playTone(1320, 0.08, "triangle", 0.12);
      playTone(1980, 0.14, "triangle", 0.09, 0.06);
      playHarp(2637, 0.06, 0.02);
    },
    parry: () => {
      emitFx("impact", 0.45);
      // Parata riuscita: "cling" metallico acuto e corto
      playTone(2400, 0.05, "square", 0.10);
      playTone(3300, 0.10, "triangle", 0.07, 0.03);
      playTone(1600, 0.06, "square", 0.05, 0.01);
    },
    nailCrack: () => {
      emitFx("impact", 0.9);
      // Crack secco + eco quando un'unghia si rompe
      playTone(80, 0.15, "sawtooth", 0.20);
      playTone(60, 0.25, "square", 0.12, 0.08);
      playTone(40, 0.4, "sawtooth", 0.06, 0.15);
    },
    china: () => {
      // Melodia pentatonica cinese — scale Do Re Mi Sol La
      const notes = [523, 587, 659, 784, 880, 784, 659, 523];
      notes.forEach((f, i) => playHarp(f, 0.08, i * 0.15));
      // Gong finale
      playTone(130, 1.5, "triangle", 0.12, notes.length * 0.15);
    },
    bossEntrance: () => {
      emitFx("impact", 1.3);
      // Chord drammatico — minore, pesante
      [130, 156, 196, 262].forEach((f, i) => playTone(f, 0.8, "sawtooth", 0.10, i * 0.08));
      playTone(65, 1.2, "square", 0.08, 0.3); // sub bass
    },
    achievementJingle: () => {
      emitFx("powerup", 0.7);
      // 4 note ascendenti brillanti
      [523, 659, 784, 1047].forEach((f, i) => playHarp(f, 0.10, i * 0.12));
      playTone(1047, 0.4, "triangle", 0.06, 0.5); // sustain finale
    },
    scratchVariant: () => {
      // 3 varianti random di grattata
      if (masterVolume === 0) return;
      try {
        const ac = getCtx();
        const dur = 0.06 + Math.random() * 0.04;
        const bufSize = Math.floor(ac.sampleRate * dur);
        const buf = ac.createBuffer(1, bufSize, ac.sampleRate);
        const data = buf.getChannelData(0);
        const pitch = 0.8 + Math.random() * 0.4;
        for (let i = 0; i < bufSize; i++) data[i] = (Math.random()*2-1) * 0.20 * pitch;
        const src = ac.createBufferSource();
        src.buffer = buf; src.connect(getMaster()); src.start();
      } catch {}
    },
    painScream: () => {
      emitFx("impact", 0.8);
      if (masterVolume === 0) return;
      try {
        const ac = getCtx();
        const osc = ac.createOscillator();
        const gain = ac.createGain();
        osc.connect(gain); gain.connect(getMaster());
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(520, ac.currentTime);
        osc.frequency.exponentialRampToValueAtTime(140, ac.currentTime + 0.55);
        gain.gain.setValueAtTime(0.28, ac.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.65);
        osc.start(ac.currentTime); osc.stop(ac.currentTime + 0.7);
        const bufSize = Math.floor(ac.sampleRate * 0.12);
        const buf = ac.createBuffer(1, bufSize, ac.sampleRate);
        const d = buf.getChannelData(0);
        for (let i = 0; i < bufSize; i++) d[i] = (Math.random()*2-1) * 0.5;
        const src = ac.createBufferSource(); src.buffer = buf;
        const ng = ac.createGain();
        ng.gain.setValueAtTime(0.4, ac.currentTime);
        ng.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.12);
        src.connect(ng); ng.connect(getMaster());
        src.start(); src.stop(ac.currentTime + 0.15);
      } catch(e) {}
    },
    // ── Ambient music ─────────────────────────────────────────
    // La radio prende temporaneamente il posto del tema corrente, anche con la Cassa.
    sleepRadio() {
      releaseMusic(.16);
      sleeping=true;
      return () => {
        sleeping=false;
        releaseMusic(.55);
      };
    },
    setSpeaker: enabled=>{
      speaker=enabled;
      if(!speaker)releaseDrums();
    },
    playMusic: (theme) => {
      // Guard doppio: stessa pending O stesso tema già attivo → non ripartire
      if (theme === pendingTheme || (theme === currentTheme && pendingTheme === null)) return;
      pendingTheme = theme;
      clearTimeout(switchTimeoutId);
      switchTimeoutId = setTimeout(() => {
        clearMusic();
        currentTheme = theme;
        pendingTheme = null;
        if (theme) AudioEngine._startTheme(theme);
      }, 180);
    },
    _startTheme: (theme) => {
      // Bug fix: assicura che nessun interval precedente sopravviva (zombie fix)
      clearMusic();

      // ── 6 temi con atmosfera distinta ──────────────────────────
      // Note: tutte le frequenze in Hz, scala temperata
      const T = {
        // ESPLORAZIONE — C pentatonica, 75 BPM, calmo e curioso (mappa, pre-scratch)
        explore: {
          mel: [523,659,784,659, 523,440,392,440, 587,659,523,440, 392,523,440,392],
          har: [329,440,523,440, 329,277,261,277, 392,440,329,277, 261,329,277,261],
          bas: [130,196,130,196, 146,220,146,220],
          mv:0.030, hv:0.013, bv:0.022, t:400,
        },
        // CONCENTRAZIONE — D minore, 90 BPM, leggera tensione (durante la grattata)
        scratch: {
          mel: [587,659,698,659, 587,523,494,523, 587,698,784,698, 659,587,523,494],
          har: [349,392,440,392, 349,311,294,311, 349,440,523,440, 392,349,311,294],
          bas: [146,220,146,220, 123,185,123,185],
          mv:0.028, hv:0.012, bv:0.020, t:333,
        },
        // TABACCHERIA — Sol maggiore, 65 BPM, caldo e commerciale (shop)
        shop: {
          mel: [392,440,494,440, 392,330,294,330, 440,494,523,587, 523,494,440,392],
          har: [196,261,294,261, 196,196,196,196, 261,294,329,392, 329,294,261,220],
          bas: [98,146,98,146, 98,146,98,146],
          mv:0.026, hv:0.012, bv:0.020, t:462,
        },
        // LOCANDA — Fa maggiore, 60 BPM, rilassato e caldo (locanda, riposo)
        locanda: {
          mel: [349,392,440,392, 349,311,261,311, 392,440,523,440, 392,349,311,349],
          har: [220,246,277,246, 220,196,164,196, 246,277,329,277, 246,220,196,220],
          bas: [87,130,87,130, 87,130,87,130],
          mv:0.024, hv:0.011, bv:0.018, t:500,
        },
        // COMBATTIMENTO — La minore, 110 BPM, teso e ritmico (sfide, eventi)
        combat: {
          mel: [440,440,494,523, 440,392,330,349, 440,392,349,330, 294,330,349,392],
          har: [220,220,294,329, 220,196,164,174, 220,196,174,164, 147,164,174,196],
          bas: [110,110,165,110, 110,165,110,110],
          mv:0.036, hv:0.017, bv:0.028, t:272,
        },
        // BOSS — La frigio, 130 BPM, epico e inevitabile (Il Broker)
        boss: {
          mel: [440,392,349,294, 330,349,392,440, 494,440,392,349, 330,294,261,220],
          har: [220,196,174,147, 165,174,196,220, 247,220,196,174, 165,147,130,110],
          bas: [110,110,165,110, 110,146,110,110],
          mv:0.040, hv:0.020, bv:0.030, t:230,
        },
        // 🇨🇳 Quartiere Cinese — pentatonica C-D-E-G-A, arpa lenta, atmosfera zen
        chinaTown: {
          mel: [523,659,784,880,784, 659,523,440, 523,587,659,784, 880,784,659,523],
          har: [261,329,392,440,392, 329,261,220, 261,294,329,392, 440,392,329,261],
          bas: [130,196,130,196, 110,165,110,165],
          mv:0.028, hv:0.012, bv:0.020, t:420,
        },
        // 🐲 Boss Drago d'Oro — pentatonica minore aggressiva
        bossDrago: {
          mel: [440,523,587,659,784, 659,587,523, 440,392,349,440, 523,587,659,784],
          har: [220,261,294,329,392, 329,294,261, 220,196,174,220, 261,294,329,392],
          bas: [110,130,110,146, 110,130,110,98],
          mv:0.045, hv:0.022, bv:0.035, t:200,
        },
      };

      const th = T[theme] || T.explore;
      // La musica è il fondale, non il feedback: -4.7 dB circa rispetto agli
      // SFX. Vale soprattutto per explore, che parte nelle prime schermate.
      const MUSIC_MIX = 0.58;
      let i = 0;
      const ensureBus=()=>{
        if(!musicBus){
          musicBus=ctx.createGain();
          musicBus.connect(getMaster());
        }
        return musicBus;
      };
      let chord=0;
      const ambient=musicClock(4.8,at=>dreamChord(ctx,ensureBus(),at,chord++));
      const schedule=musicClock(th.t/1000,(at)=>{
        ensureBus();
        if(speaker){
          if(!beatBox){
            drumBus=ctx.createGain();
            drumBus.connect(getMaster());
            beatBox=createMiniCassa(ctx,drumBus,th.t/1000,theme==="boss" || theme==="bossDrago");
          }
          beatBox(i,at);
        }
        const beat={at,bus:musicBus};
        playHarp(th.mel[i % th.mel.length], th.mv * MUSIC_MIX, 0, beat);
        playTone(th.har[i % th.har.length], th.t / 1000 * 0.50, "sine", th.hv * MUSIC_MIX, 0, beat);
        if (i % 2 === 0) playHarp(th.bas[Math.floor(i / 2) % th.bas.length], th.bv * MUSIC_MIX, 0, beat);
        // Sparkle ogni 8 step — solo sui temi calmi (non combat/boss/china)
        if (i % 8 === 0 && (theme === "explore" || theme === "shop" || theme === "locanda" || theme === "chinaTown")) {
          playTone(th.mel[i % th.mel.length] * 2, 0.10, "sine", th.mv * 0.22 * MUSIC_MIX, 0, beat);
        }
        i++;
      });
      const step=()=>{
        const active=sleeping ? ambient : schedule;
        if (sleeping) schedule(null);
        else { ambient(null); chord=0; }
        if(hushed || masterVolume===0)return active(null);
        let ac;
        try { ac=ctx || getCtx(); } catch { return; }
        active(ac.state==="running"?ac.currentTime:null);
      };
      step();
      bgIntervalId = setInterval(step, 40);
    },
    stopMusic: () => {
      clearTimeout(switchTimeoutId); switchTimeoutId = null;
      clearMusic();
      currentTheme = null; pendingTheme = null;
    },
    // Volume: assegnazione diretta — effetto immediato, niente race conditions
    setVolume: (v) => {
      masterVolume = Math.max(0, Math.min(1, v));
      if (masterGain) {
        masterGain.gain.cancelScheduledValues(getCtx().currentTime);
        masterGain.gain.value = masterVolume;
      }
    },
    getVolume: () => masterVolume,
    init: () => { try { getCtx(); } catch(e) {} },
    // Copre anche i molti <button> nativi delle schermate storiche. Hover/focus
    // sono delegati, con cooldown globale: attraversare una griglia non produce
    // una mitragliata. I Btn gestiscono già il proprio click e vengono esclusi.
    bindUI: () => {
      if (uiCleanup || typeof document === "undefined") return uiCleanup;
      const interactive = 'button:not(:disabled), [role="button"], [data-audio-interactive="true"]';
      const unlock = () => AudioEngine.init();
      const soundFor = (el, clientX) => {
        if (el.dataset.tool) {
          const pan = Number.isFinite(clientX) ? clientX / window.innerWidth - .5 : 0;
          AudioEngine.toolNote(el.dataset.tool, pan);
        } else if (el.dataset.audio === "card") AudioEngine.paperNote(+el.dataset.series || 0);
        else if (el.dataset.audio === "nail") AudioEngine.nailTap(el.dataset.audioVariant);
        else if (el.dataset.audio === "coin") strike({hz:880, family:"coin"},0,.55);
        else if (el.dataset.audio !== "none") AudioEngine.hover();
      };
      const over = (e) => {
        if (e.pointerType === "touch" || (navigator.userActivation?.hasBeenActive === false && ctx?.state !== "running")) return;
        const el = e.target.closest?.(interactive + ",[data-tool]");
        if (!el || el.contains(e.relatedTarget)) return;
        soundFor(el,e.clientX);
      };
      const focus = (e) => {
        const el = e.target.closest?.(interactive);
        if (el?.matches(":focus-visible")) soundFor(el);
      };
      const down = (e) => {
        unlock();
        const el = e.target.closest?.(interactive);
        if (!el || el.classList.contains("btn-ui")) return;
        const family = el.dataset.audio;
        if (el.dataset.tool) {
          if (e.pointerType === "touch" || el.dataset.audition !== undefined) soundFor(el,e.clientX);
          else AudioEngine.itemTap();
          return;
        }
        if (family === "none") return;
        if (family === "nail") AudioEngine.nailTap(el.dataset.audioVariant);
        else if (family === "card") AudioEngine.cardTap();
        else if (family === "item") AudioEngine.itemTap();
        else AudioEngine.click();
      };
      document.addEventListener("pointerover", over, true);
      document.addEventListener("focusin", focus, true);
      document.addEventListener("pointerdown", down, true);
      document.addEventListener("keydown", unlock, {once:true});
      uiCleanup = () => {
        document.removeEventListener("pointerover", over, true);
        document.removeEventListener("focusin", focus, true);
        document.removeEventListener("pointerdown", down, true);
        uiCleanup = null;
      };
      return uiCleanup;
    },
  };
})();

// ─── PARTICLE SYSTEM (glitter silver dust) ───────────────────
export const ParticleSystem = (() => {
  let canvas = null;
  let ctx = null;
  let particles = [];
  let animId = null;
  const COLORS = ["#c8c8c8","#e8e8e8","#ffffff","#d4af37","#f0f0f0","#fffacd","#aaaaaa","#b8b8b8"];

  const init = () => {
    if (canvas) return;
    canvas = document.createElement("canvas");
    canvas.style.cssText = "position:fixed;top:0;left:0;width:100%;height:100%;pointer-events:none;z-index:9998;";
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    document.body.appendChild(canvas);
    ctx = canvas.getContext("2d");
    const onResize = () => { canvas.width = window.innerWidth; canvas.height = window.innerHeight; };
    window.addEventListener("resize", onResize);
  };

  const tick = () => {
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    particles = particles.filter(p => p.alpha > 0.02);
    for (const p of particles) {
      p.vy += p.gravity;
      p.vx *= 0.98;
      p.x += p.vx;
      p.y += p.vy;
      p.rotation += p.rotSpeed;
      p.alpha -= 0.018 + Math.random() * 0.012;
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.alpha);
      ctx.fillStyle = p.color;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotation);
      if (p.rect) {
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    if (particles.length > 0) {
      animId = requestAnimationFrame(tick);
    } else {
      animId = null;
    }
  };

  const BLOOD_COLORS = ["#ff0000","#cc0000","#8b0000","#ff2222","#dd0011","#aa0000","#ff4444"];
  const MAX_PARTICLES = 300; // cap — con scratch molto rapido su più celle l'array cresceva senza limite
  return {
    spawn(x, y, count = 10, bloodMode = false) {
      // prefers-reduced-motion: niente coriandoli/glitter. È un layer puramente
      // decorativo su canvas, quindi il CSS non può spegnerlo: va fermato qui.
      if (prefersReducedMotion()) return;
      init();
      const palette = bloodMode ? BLOOD_COLORS : COLORS;
      for (let i = 0; i < count; i++) {
        const rect = Math.random() > 0.4;
        particles.push({
          x: x + (Math.random() - 0.5) * 24,
          y: y + (Math.random() - 0.5) * 12,
          vx: (Math.random() - 0.5) * 4.5,
          vy: -(Math.random() * 3 + 1),
          gravity: 0.08 + Math.random() * 0.1,
          rotation: Math.random() * Math.PI * 2,
          rotSpeed: (Math.random() - 0.5) * 0.25,
          color: palette[Math.floor(Math.random() * palette.length)],
          alpha: 0.85 + Math.random() * 0.15,
          rect,
          w: rect ? Math.random() * 5 + 2 : 0,
          h: rect ? Math.random() * 3 + 1 : 0,
          r: rect ? 0 : Math.random() * 2 + 1,
        });
      }
      // Le più vecchie sono anche le più sbiadite (alpha più basso) — rimuoverle
      // per prime è il taglio meno visibile.
      if (particles.length > MAX_PARTICLES) {
        particles.splice(0, particles.length - MAX_PARTICLES);
      }
      if (!animId) animId = requestAnimationFrame(tick);
    },
  };
})();
