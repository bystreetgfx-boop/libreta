// Divisas en pantalla: el selector, los campos «importe + divisa» y el cambio del día.
import * as P from './plan.js';

const $ = id => document.getElementById(id), esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const llano = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const N = new Intl.DisplayNames('es', { type: 'currency' });
export const nombre = c => { const n = N.of(c); return n[0].toUpperCase() + n.slice(1); };
export const num = n => String(Math.round(n * 100) / 100).replace('.', ',');
let fecha = null, usadas = [];
export const ponUsadas = l => { usadas = l; };

/** Cambio del día. Se guarda en el aparato; sin red, vale el último que se bajó. */
export async function cambioDelDia(alCambiar) {
  const K = 'libreta_cambio'; let g = null; try { g = JSON.parse(localStorage.getItem(K)); } catch { /* da igual */ }
  if (g?.t) { P.ponTasas(g.t); fecha = g.f; } if (g && Date.now() - g.f < 12 * 36e5) return;
  try {
    const j = await (await fetch('https://open.er-api.com/v6/latest/EUR')).json(); if (j.result !== 'success' || !(j.rates?.USD > 0)) return;
    fecha = Date.now(); P.ponTasas(j.rates); try { localStorage.setItem(K, JSON.stringify({ f: fecha, t: j.rates })); } catch { /* da igual */ } alCambiar();
  } catch { /* sin red: seguimos con lo que hay */ }
}

/* selector */
let alElegir = null;
export function elegir(actual, fn) {
  alElegir = fn; $('divQ').value = ''; lista(actual); $('dlgDiv').showModal(); $('dlgDiv').scrollTop = 0; $('divT').focus();
  $('divF').textContent = fecha ? `Cambio del ${P.fTxt(new Date(fecha))}, de ` : 'Cambio aproximado hasta que haya internet, de ';
}
function lista(actual) {
  const q = llano($('divQ').value.trim()), T = P.tasas(), pri = [...new Set([actual, ...usadas, 'EUR', 'NOK', 'USD', 'GBP'])], todas = [...pri, ...Object.keys(T).filter(c => !pri.includes(c)).sort((a, b) => nombre(a).localeCompare(nombre(b), 'es'))];
  const l = todas.filter(c => !q || llano(c + ' ' + nombre(c)).includes(q) || P.simbolo(c).toLowerCase() === q), m = P.moneda();
  $('divL').innerHTML = l.map(c => `<li><button type="button" data-c="${c}" aria-pressed="${c === actual}"><b>${P.simbolo(c)}</b><span>${esc(nombre(c))}<small>${c}</small></span><em>${c === m ? '' : `${P.dinero(1, m)} = ${P.dinero(T[c] / T[m] >= .1 ? T[c] / T[m] : Number((T[c] / T[m]).toPrecision(2)), c, true)}`}</em></button></li>`).join('') || '<li class="vacio">No hay ninguna divisa con ese nombre.</li>';
}
$('divQ').addEventListener('input', () => lista($('divL').querySelector('[aria-pressed=true]')?.dataset.c || P.moneda()));
$('divL').addEventListener('click', e => { const c = e.target.closest('[data-c]')?.dataset.c; if (c) { $('dlgDiv').close(); alElegir?.(c); } });

/* campos: <input data-m> pasa a llevar al lado el botón de su divisa */
for (const i of document.querySelectorAll('input[data-m]')) {
  const s = document.createElement('span'); s.className = 'conm'; i.replaceWith(s); s.append(i); const b = document.createElement('button'); b.type = 'button'; b.className = 'div'; s.append(b);
  b.addEventListener('click', e => { e.preventDefault(); elegir(divisaDe(i), c => { ponDivisa(i, c); i.dispatchEvent(new Event('input', { bubbles: true })); i.dispatchEvent(new CustomEvent('divisa', { bubbles: true })); i.focus(); }); });
}
export const divisaDe = i => i._c || P.moneda();
export function ponDivisa(i, c, fija = false) { i._c = c; const b = i.parentNode.querySelector('.div'); b.textContent = P.simbolo(c); b.setAttribute('aria-label', `Divisa: ${nombre(c)}. Cambiar`); b.disabled = fija; }
export function ponMonto(i, n = null, c = P.moneda(), fija = false) { i.value = n ? num(n) : ''; ponDivisa(i, c, fija); }
/** para guardar: el euro no se escribe */
export const conDivisa = (o, c) => { if (c !== 'EUR') o.mon = c; return o; };
