// Campanitas sintetizadas: ni un archivo de audio. Cada pago seguido sube un peldaño de la escala.
let ctx = null, salida = null, racha = 0, ultimo = 0;
const ESCALA = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
const hz = s => 587.33 * 2 ** (s / 12);
export let activo = (() => { try { return localStorage.getItem('libreta_sonido') !== 'no'; } catch { return true; } })();
export function alternar() { activo = !activo; try { localStorage.setItem('libreta_sonido', activo ? 'si' : 'no'); } catch { /* da igual */ } return activo; }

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
export function voz(txt) { try { const s = window.speechSynthesis; if (!activo || !s) return; s.cancel(); const u = new SpeechSynthesisUtterance(txt); u.lang = 'es-ES'; u.voice = s.getVoices().find(v => v.lang === 'es-ES') || s.getVoices().find(v => v.lang.startsWith('es')) || null; u.pitch = .3; u.rate = .92; s.speak(u); } catch { /* sin voz, queda el bocadillo */ } }
export function callar() { try { window.speechSynthesis?.cancel(); } catch { /* da igual */ } }
/** «Ja, ja, ja», grave: una garganta sintética (zumbido de 90 Hz por los formantes de la «a») con su soplo de «j». */
export function risa(n = 6) {
  if (!lista()) return; const t0 = ctx.currentTime + .05, m = ctx.createGain(); m.gain.value = 2.6; m.connect(salida);
  const nb = ctx.createBuffer(1, ctx.sampleRate * .12, ctx.sampleRate), d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  for (let i = 0; i < n; i++) {
    const t = t0 + i * .235 + (i > 3 ? (i - 3) * .03 : 0), dur = i === n - 1 ? .34 : .17, f0 = (i === 0 ? 104 : 98 - i * 3.2), v = 1 - i * .07;
    const j = ctx.createBufferSource(), jf = ctx.createBiquadFilter(), jg = ctx.createGain(); j.buffer = nb; jf.type = 'bandpass'; jf.frequency.value = 1300; jf.Q.value = .8; jg.gain.setValueAtTime(.16 * v, t); jg.gain.exponentialRampToValueAtTime(.001, t + .07); j.connect(jf); jf.connect(jg); jg.connect(m); j.start(t);
    const e = ctx.createGain(); e.gain.setValueAtTime(0, t + .035); e.gain.linearRampToValueAtTime(v, t + .06); e.gain.setValueAtTime(v, t + dur * .6); e.gain.exponentialRampToValueAtTime(.001, t + dur + .05); e.connect(m);
    for (const [tipo, k, g] of [['sawtooth', 1, .5], ['square', .5, .16]]) { const o = ctx.createOscillator(), og = ctx.createGain(); o.type = tipo; o.frequency.setValueAtTime(f0 * k * 1.12, t); o.frequency.exponentialRampToValueAtTime(f0 * k * .86, t + dur + .05); og.gain.value = g; o.connect(og); for (const [f, q, a] of [[640, 5, 1], [1050, 7, .55], [2350, 9, .16], [180, 1, .5]]) { const b = ctx.createBiquadFilter(), bg = ctx.createGain(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; bg.gain.value = a; og.connect(b); b.connect(bg); bg.connect(e); } o.start(t); o.stop(t + dur + .08); }
  }
}
export function chapuzon() {
  if (!lista()) return; const n = ctx.sampleRate, b = ctx.createBuffer(1, n, n), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / n * 5.5); const o = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); o.buffer = b; f.type = 'lowpass'; f.frequency.setValueAtTime(4200, ctx.currentTime); f.frequency.exponentialRampToValueAtTime(380, ctx.currentTime + .8); g.gain.value = 2.4; o.connect(f); f.connect(g); g.connect(salida); o.start();
}
