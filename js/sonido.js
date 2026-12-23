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
