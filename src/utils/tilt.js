// ─── LUCE E INCLINAZIONE (2.5D) ─────────────────────────────────
// Un solo ascoltatore per tutto il gioco. Ogni elemento con `data-tilt`
// riceve tre variabili CSS mosse da una molla:
//   --tx, --ty  posizione del puntatore, da -1 a 1
//   --tl        quanto è sollevato dal piano, da 0 a 1 (supera e rientra)
// Il CSS decide cosa farne (kit.css, ticket.css): qui non si tocca il layout.
// Con "riduci movimento" attivo non succede nulla.

const STIFF = 260, DAMP = 17;
const springs = new Map();
let active = null, rect = null, raf = 0, last = 0;

const still = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const clamp = n => Math.min(1, Math.max(-1, n));

function springOf(el) {
  let s = springs.get(el);
  if (!s) {
    s = { x: 0, y: 0, l: 0, vx: 0, vy: 0, vl: 0, tx: 0, ty: 0, tl: 0 };
    springs.set(el, s);
  }
  return s;
}

function tick(now) {
  const dt = Math.min(0.032, (now - last) / 1000 || 0.016);
  last = now;
  let moving = false;
  for (const [el, s] of springs) {
    if (!el.isConnected) { if (active === el) active = null; springs.delete(el); continue; }
    for (const [p, v, t] of [["x", "vx", "tx"], ["y", "vy", "ty"], ["l", "vl", "tl"]]) {
      s[v] += ((s[t] - s[p]) * STIFF - s[v] * DAMP) * dt;
      s[p] += s[v] * dt;
    }
    const resting = Math.abs(s.x-s.tx) + Math.abs(s.y-s.ty) + Math.abs(s.l-s.tl) < 0.003
      && Math.abs(s.vx) + Math.abs(s.vy) + Math.abs(s.vl) < 0.05;
    if (resting && el !== active) {
      ["--tx", "--ty", "--tl"].forEach(k => el.style.removeProperty(k));
      delete el.dataset.lit;
      springs.delete(el);
      continue;
    }
    if (resting) Object.assign(s, { x: s.tx, y: s.ty, l: s.tl, vx: 0, vy: 0, vl: 0 });
    else moving = true;
    el.style.setProperty("--tx", s.x.toFixed(3));
    el.style.setProperty("--ty", s.y.toFixed(3));
    el.style.setProperty("--tl", s.l.toFixed(3));
    el.dataset.lit = "1";
  }
  raf = moving ? requestAnimationFrame(tick) : 0;
}
function wake() {
  if (raf) return;
  last = performance.now();
  raf = requestAnimationFrame(tick);
}

function release() {
  if (!active) return;
  Object.assign(springOf(active), { tx: 0, ty: 0, tl: 0 });
  active = null;
  wake();
}

function move(e) {
  if (still()) return;
  const el = e.target.closest?.("[data-tilt]");
  if (el !== active) {
    // Il bordo che si inclina può scivolare via da sotto il puntatore:
    // finché si resta nel rettangolo di partenza non si cambia elemento.
    const inside = active && active.isConnected && rect
      && e.clientX >= rect.left && e.clientX <= rect.right && e.clientY >= rect.top && e.clientY <= rect.bottom;
    if (inside && !el && active.parentElement?.contains(e.target)) { /* resta */ }
    else {
      release();
      if (!el) return;
      active = el;
      rect = el.getBoundingClientRect();
    }
  }
  if (!active) return;
  const s = springOf(active);
  s.tx = clamp((e.clientX - rect.left) / rect.width * 2 - 1);
  s.ty = clamp((e.clientY - rect.top) / rect.height * 2 - 1);
  s.tl = 1;
  wake();
}

let installed = false;
export function installTilt() {
  if (installed || typeof document === "undefined") return;
  installed = true;
  document.addEventListener("pointermove", move, { passive: true });
  document.addEventListener("pointerdown", e => {
    move(e);
    if (active) { springOf(active).vl = -14; wake(); }   // colpo verso il piano, poi rimbalza
  }, { passive: true });
  document.addEventListener("pointerup", e => { if (e.pointerType !== "mouse") release(); }, { passive: true });
  document.addEventListener("pointercancel", release, { passive: true });
  document.documentElement.addEventListener("pointerleave", release);
  // Se la pagina scorre o cambia misura il rettangolo in memoria non vale più.
  document.addEventListener("scroll", release, { passive: true, capture: true });
  window.addEventListener("resize", release);
  window.addEventListener("blur", release);
  window.matchMedia("(prefers-reduced-motion: reduce)").addEventListener?.("change", release);
}
