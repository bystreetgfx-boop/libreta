// Campanitas sintetizadas y la voz grabada de Don Remojo. Cada pago seguido sube un peldaño de la escala.
let ctx = null, salida = null, racha = 0, ultimo = 0;
const ESCALA = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
const hz = s => 587.33 * 2 ** (s / 12);
export let activo = (() => { try { return localStorage.getItem('libreta_sonido') !== 'no'; } catch { return true; } })();
export function alternar() { activo = !activo; if (!activo) callar(); try { localStorage.setItem('libreta_sonido', activo ? 'si' : 'no'); } catch { /* da igual */ } return activo; }

function lista() {
  if (!activo) return false;
  try {
    if (!ctx) { ctx = new (window.AudioContext || window.webkitAudioContext)(); salida = ctx.createGain(); salida.gain.value = .16; const k = ctx.createDynamicsCompressor(); salida.connect(k); k.connect(ctx.destination); }
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
    return true;
  } catch { return false; }
}
function campana(f, cuando = 0, dura = 1.1, vol = 1) {
  const t = ctx.currentTime + cuando;
  for (const [m, v, d] of [[1, 1, 1], [2.76, .35, .5], [5.4, .16, .25]]) {
    const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = f * m;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * vol, t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + dura * d);
    o.connect(g); g.connect(salida); o.start(t); o.stop(t + dura * d + .05);
  }
}
export function pago() { if (!lista()) return; const n = Date.now(); racha = n - ultimo < 9000 ? Math.min(racha + 1, ESCALA.length - 3) : 0; ultimo = n; campana(hz(ESCALA[racha]), 0); campana(hz(ESCALA[racha + 2]), .09); }
export function moneda(i) { if (lista()) campana(hz(24 + i % 3 * 3), 0, .22, .16); }
export function persona() { if (lista()) [0, 4, 7, 12].forEach((s, i) => campana(hz(s), .12 + i * .11, 1.6, .8)); }
export function mes() { if (lista()) [0, 7, 12, 16, 19, 24].forEach((s, i) => campana(hz(s - 5), .1 + i * .13, 2.4, .8)); }
export function final() { if (lista()) [-12, 0, 4, 7, 12, 7, 12, 16, 19, 24, 28, 31].forEach((s, i) => campana(hz(s - 5), .1 + i * .17, 3, .75)); }
export function gasto() { if (lista()) { campana(hz(-5), 0, .35, .35); campana(hz(-12), .05, .4, .3); } }
/** Rumor de agua mientras dure la piscina; devuelve cómo pararlo. */
export function agua() {
  if (!lista()) return () => {};
  const n = ctx.sampleRate * 3, b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0); let v = 0; for (let i = 0; i < n; i++) { v = v * .96 + (Math.random() * 2 - 1) * .3; d[i] = v; } for (let i = 0; i < 4000; i++) { d[i] *= i / 4000; d[n - 1 - i] *= i / 4000; }
  const o = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), l = ctx.createOscillator(), lg = ctx.createGain(); o.buffer = b; o.loop = true; f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = .5; l.frequency.value = .35; lg.gain.value = 260; l.connect(lg); lg.connect(f.frequency);
  g.gain.setValueAtTime(0, ctx.currentTime); g.gain.linearRampToValueAtTime(.5, ctx.currentTime + 2); o.connect(f); f.connect(g); g.connect(salida); o.start(); l.start();
  return () => { g.gain.cancelScheduledValues(ctx.currentTime); g.gain.setTargetAtTime(0, ctx.currentTime, .2); o.stop(ctx.currentTime + 1); l.stop(ctx.currentTime + 1); };
}
/* La voz de Don Remojo: grabaciones, nunca la voz robótica del aparato. Si una no llega, queda el bocadillo. */
const cintas = new Map(); let suena = null, turno = 0;
const canal = t => { try { if (navigator.audioSession) navigator.audioSession.type = t; } catch { /* no lo tiene */ } };   // en el iPhone, que hable aunque el interruptor esté en silencio
export function cinta(url) {
  if (!cintas.has(url)) cintas.set(url, fetch(url).then(r => { if (!r.ok) throw Error(r.status); return r.arrayBuffer(); }).then(b => new Promise((si, no) => ctx.decodeAudioData(b, si, no))).catch(e => { cintas.delete(url); throw e; }));
  return cintas.get(url);
}
/** Llamar dentro de un toque: el iPhone solo deja sonar si empieza ahí. */
export function despierta() { return lista(); }
/** Dice las grabaciones una detrás de otra. alEmpezar(segundos) avisa cuando de verdad arranca, para mover la boca. */
export async function voz(urls, alEmpezar, fondo) {   // fondo: público que arranca un segundo antes y suena por debajo
  callar(); if (!activo) return; canal('playback'); if (!lista()) return; const yo = turno;
  try {
    const b = await Promise.all(urls.map(cinta)), pub = fondo && await cinta(fondo).catch(() => null); if (yo !== turno || !activo) return;
    const g = ctx.createGain(); g.gain.value = 5.6; g.connect(salida); let t = ctx.currentTime + .03; suena = { g, o: [] };
    if (pub) { const o = ctx.createBufferSource(), v = ctx.createGain(); o.buffer = pub; o.connect(v); v.connect(g); v.gain.setValueAtTime(1, t); v.gain.setTargetAtTime(.42, t + .9, .15); o.start(t); suena.o.push(o); t += 1.15; }
    for (const x of b) { const o = ctx.createBufferSource(); o.buffer = x; o.connect(g); o.start(t); t += x.duration + .12; suena.o.push(o); }
    (pub && pub.duration > t - ctx.currentTime ? suena.o[0] : suena.o.at(-1)).onended = () => { if (yo === turno) { suena = null; canal('auto'); } }; { const s = b.reduce((a, x) => a + x.duration, 0); if (pub) setTimeout(() => yo === turno && alEmpezar?.(s), 1150); else alEmpezar?.(s); }
  } catch (e) { if (yo === turno) canal('auto'); console.info('Sin voz:', e.message); }
}
export function callar() { turno++; if (!suena) return; const { g, o } = suena; suena = null; try { g.gain.setTargetAtTime(0, ctx.currentTime, .03); for (const x of o) x.stop(ctx.currentTime + .15); } catch { /* ya había callado */ } canal('auto'); }
export function chapuzon() {
  if (!lista()) return; const n = ctx.sampleRate, b = ctx.createBuffer(1, n, n), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / n * 5.5); const o = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); o.buffer = b; f.type = 'lowpass'; f.frequency.setValueAtTime(4200, ctx.currentTime); f.frequency.exponentialRampToValueAtTime(380, ctx.currentTime + .8); g.gain.value = 2.4; o.connect(f); f.connect(g); g.connect(salida); o.start();
}
