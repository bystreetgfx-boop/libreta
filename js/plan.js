// Lógica del plan de pagos. Sin DOM ni red: todo lo que toca dinero vive aquí y se prueba con `node --test`.
// Una deuda es {id, nombre, orden, cuotas:[importe del mes 1, del mes 2, …]}; pagos es {"id--mes": {pagado, fecha}}.

import { TASAS } from './cambios.js';

export const MESES = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
export const cent = n => Math.round(Number(n) * 100);          // las sumas van en céntimos: 0,1 + 0,2 no perdona
export const clave = (id, mes) => `${id}--${mes}`;
const NBSP = '\u00a0';

/* ───────── divisas ─────────
   Cada importe se guarda en la suya. Al leer la libreta todo pasa a la divisa principal, y las cuentas se hacen en ella. */
let MON = 'EUR', T = { ...TASAS }, oculto = false;
const r2 = n => Math.round(n * 100) / 100, simbolos = {}, cifras = {};
export const moneda = () => MON;
export const ponMoneda = c => { if (T[c]) MON = c; };
export const tasas = () => T;
export const ponTasas = t => { for (const c in T) if (Number.isFinite(t[c]) && t[c] > 0) T[c] = t[c]; T.EUR = 1; };
export const divisa = c => T[c] ? c : 'EUR';
/** tc: unidades de `de` por euro el día en que se apuntó, si se sabe */
export const convertir = (n, de = 'EUR', a = MON, tc) => de === a ? r2(+n) : r2(n / (tc > 0 ? tc : T[de] || 1) * (T[a] || 1));
export const simbolo = c => simbolos[c] ??= (() => { const s = new Intl.NumberFormat('es-ES', { style: 'currency', currency: c, currencyDisplay: 'narrowSymbol' }).formatToParts(1).find(p => p.type === 'currency').value; return ({ $: 'USD', '£': 'GBP', '¥': 'JPY', kr: 'NOK' })[s] && ({ $: 'USD', '£': 'GBP', '¥': 'JPY', kr: 'NOK' })[s] !== c ? c : s; })();
const decimales = c => cifras[c] ??= Math.min(2, new Intl.NumberFormat('es', { style: 'currency', currency: c }).resolvedOptions().maximumFractionDigits);
/** Importe con su divisa. Sin `exacto`, en divisas de poco valor no se pintan céntimos en cifras grandes: 1.060 kr, no 1.060,35 kr. */
export function dinero(n, c = MON, exacto = false) {
  const x = r2(Number(n)), d = Number.isInteger(x) || (!exacto && Math.abs(x) >= 100 && T[c] >= 5) ? 0 : decimales(c);
  return x.toLocaleString('es-ES', { minimumFractionDigits: d, maximumFractionDigits: d, useGrouping: 'always' }) + NBSP + simbolo(c);
}
export const ocultar = v => { oculto = v; };                    // modo discreto: ninguna cifra en pantalla
export const en = (n, c, exacto = true) => oculto ? '•••' + NBSP + simbolo(c) : dinero(n, c, exacto);
export const eurReal = n => dinero(n);
export const eur = n => en(n, MON, false);
export const soloCifra = n => eur(n).split(NBSP)[0];

/** "1.234,50", "97,5", "97.5" o "1.000" → número (NaN si no se entiende). */
export function leerImporte(txt) {
  let s = String(txt).replace(/[\s€]/g, '');
  if (!s) return NaN;
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
  return /^\d+(\.\d+)?$/.test(s) ? Math.round(Number(s) * 100) / 100 : NaN;
}

/** Firebase devuelve objetos en vez de listas cuando hay huecos: aquí todo sale como lista limpia. */
export function normalizar(v) {
  v = v || {};
  const deudas = Object.entries(v.deudas || {}).filter(([, d]) => d && d.nombre).map(([id, d]) => {
    const src = d.cuotas || [], cuotas = [];
    for (const i of Object.keys(src)) cuotas[Number(i)] = Number(src[i]) || 0;
    for (let i = 0; i < cuotas.length; i++) cuotas[i] = cuotas[i] || 0;
    const nat = recortar(cuotas), mon = divisa(d.mon); return { id, nombre: String(d.nombre), orden: d.orden || 0, mon, nat, cuotas: nat.map(c => convertir(c, mon)) };
  }).sort((a, b) => a.orden - b.orden);
  const pagos = {};
  for (const [k, p] of Object.entries(v.pagos || {})) if (p && p.pagado) pagos[k] = p.fecha || true;
  const a = v.ajustes;
  return { deudas, pagos, ajustes: a && a.inicio && a.dia ? { inicio: a.inicio, dia: Number(a.dia) } : null };
}

/** Reparte un total en n cuotas iguales: números redondos y el pico en la última. */
export function enPartes(total, n) {
  const T0 = cent(total), u = T0 >= n * 1000 ? 100 : 1, base = Math.floor(T0 / n / u) * u; let r = T0 - base * n;
  const c = Array(n).fill(base); for (let i = 0; i < n && r >= u; i++) { c[i] += u; r -= u; } c[n - 1] += r; return c.map(x => x / 100);
}
/** Cuotas calculadas en la divisa principal → cuotas en la divisa de la deuda, sin que cambie lo que se debe. */
export function aNativa(d, cuotas) {
  if (d.mon === MON) return recortar(cuotas); const out = [], sum = a => a.reduce((s, x) => s + cent(x), 0); let ult = -1;
  cuotas.forEach((c, i) => { if (cent(c) === cent(d.cuotas[i] || 0)) out.push(d.nat[i] || 0); else { const x = convertir(c, MON, d.mon); out.push(T[d.mon] >= 5 || x >= 20 ? Math.round(x) : x); if (c) ult = i; } });
  if (ult >= 0 && Math.abs(sum(cuotas) - sum(d.cuotas)) <= 1) out[ult] = Math.max(0, (cent(out[ult]) + sum(d.nat) - sum(out)) / 100);
  return recortar(out);
}

export function recortar(c) { c = c.slice(); while (c.length && !c[c.length - 1]) c.pop(); return c; }

export function fechaMes(ajustes, mes) {
  if (!ajustes) return null;
  const [y, m] = ajustes.inicio.split('-').map(Number);
  const ultimo = new Date(y, m - 1 + mes, 0).getDate();
  return new Date(y, m - 1 + mes - 1, Math.min(ajustes.dia, ultimo));
}
export const fechaLocal = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const fTxt = (d, conAnyo = true) => `${d.getDate()} de ${MESES[d.getMonth()]}` + (conAnyo ? ` de ${d.getFullYear()}` : '');
export function diasHasta(d, hoy = new Date()) {
  const a = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
  const b = Date.UTC(hoy.getFullYear(), hoy.getMonth(), hoy.getDate());
  return Math.round((a - b) / 864e5);
}

/** Resumen completo: totales, meses con pagos y estado de cada persona. */
export function resumir({ deudas, pagos, ajustes }, hoy = new Date()) {
  let total = 0, pagado = 0;
  const n = Math.max(0, ...deudas.map(d => d.cuotas.length)), meses = [];
  for (let k = 1; k <= n; k++) {
    const lineas = deudas.filter(d => cent(d.cuotas[k - 1] || 0) > 0)
      .map(d => ({ id: d.id, k: clave(d.id, k), nombre: d.nombre, importe: d.cuotas[k - 1], pago: pagos[clave(d.id, k)] || null }));
    if (!lineas.length) continue;                                // un mes sin pagos no se pinta
    const suma = lineas.reduce((s, l) => s + cent(l.importe), 0);
    const hecho = lineas.reduce((s, l) => s + (l.pago ? cent(l.importe) : 0), 0);
    const fecha = fechaMes(ajustes, k), listo = lineas.every(l => l.pago);
    total += suma; pagado += hecho;
    meses.push({ mes: k, lineas, suma: suma / 100, pagado: hecho / 100, resta: (suma - hecho) / 100, fecha, listo,
      tarde: !listo && !!fecha && diasHasta(fecha, hoy) < 0 });
  }
  const personas = deudas.map(d => {
    const t = d.cuotas.reduce((s, c) => s + cent(c), 0);
    const p = d.cuotas.reduce((s, c, i) => s + (pagos[clave(d.id, i + 1)] ? cent(c) : 0), 0);
    return { id: d.id, nombre: d.nombre, total: t / 100, pagado: p / 100, resta: (t - p) / 100, saldado: t > 0 && p >= t };
  });
  return { total: total / 100, pagado: pagado / 100, resta: (total - pagado) / 100, parte: total ? pagado / total : 0,
    meses, personas, proximo: meses.find(m => !m.listo) || null, fin: meses.length ? meses[meses.length - 1].fecha : null };
}

/**
 * «Este mes cobro menos»: recoloca lo pendiente desde `mes`, pagando `puedo` ese mes y sin pasar de `tope` en los siguientes.
 * Lo ya pagado no se mueve y la suma de cada deuda no cambia. Con 0 € el plan entero se corre un mes.
 * Lo que no cabe pasa al mes siguiente; se atiende por el orden de la lista. Devuelve {id: cuotas}.
 */
export function reajustar({ deudas, pagos }, mes, puedo, tope) {
  const out = {}, esPago = (d, k) => !!pagos[clave(d.id, k)];
  const n = Math.max(0, ...deudas.map(d => d.cuotas.length));
  let X = cent(puedo); const C = Math.max(cent(tope), 100);
  for (const d of deudas) out[d.id] = d.cuotas.map((c, i) => (i + 1 < mes || esPago(d, i + 1)) ? cent(c) : 0);
  const pon = (d, k, v) => { const a = out[d.id]; while (a.length < k) a.push(0); a[k - 1] += v; };
  if (X <= 0) {
    for (const d of deudas) d.cuotas.forEach((c, i) => {
      if (i + 1 < mes || esPago(d, i + 1) || !cent(c)) return;
      let k = i + 2; while (esPago(d, k)) k++;
      pon(d, k, cent(c));
    });
  } else {
    const debe = Object.fromEntries(deudas.map(d => [d.id, 0]));
    for (let k = mes; ; k++) {
      let hueco = k === mes ? X : C, queda = 0;
      for (const d of deudas) {
        const pag = esPago(d, k);
        if (!pag) debe[d.id] += cent(d.cuotas[k - 1] || 0);
        const v = pag ? 0 : Math.min(debe[d.id], hueco);
        if (v) { pon(d, k, v); debe[d.id] -= v; hueco -= v; }
        queda += debe[d.id];
      }
      if (k >= n && !queda) break;
      if (k > n + 1200) throw new Error('El tope mensual es demasiado bajo');
    }
  }
  for (const id in out) out[id] = recortar(out[id].map(c => c / 100));
  return out;
}

export const idDe = nombre => nombre.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'deuda';

/** Aplica un update multirruta de Firebase ({"a/b": v}) sobre una copia. */
export function aplicar(base, upd) {
  const r = structuredClone(base || {});
  for (const [ruta, v] of Object.entries(upd)) {
    const p = ruta.split('/'), fin = p.pop(); let o = r;
    for (const x of p) o = o[x] = (o[x] && typeof o[x] === 'object') ? o[x] : {};
    if (v === null) delete o[fin]; else o[fin] = structuredClone(v);
  }
  return r;
}

/** Calendario (.ics) con un aviso por cada mes pendiente. */
export function calendario(res, ahora = new Date()) {
  const esc = s => s.replace(/([\\;,])/g, '\\$1').replace(/\n/g, '\\n');
  const dia = d => fechaLocal(d).replace(/-/g, ''), sello = ahora.toISOString().replace(/[-:]|\.\d+/g, '');
  const doblar = l => { const o = []; let s = '', b = 0; for (const ch of l) { const w = new TextEncoder().encode(ch).length; if (b + w > 73) { o.push(s); s = ' '; b = 1; } s += ch; b += w; } o.push(s); return o.join('\r\n'); };
  const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Libreta//Mis deudas//ES', 'CALSCALE:GREGORIAN'];
  for (const m of res.meses) {
    if (m.listo || !m.fecha) continue;
    const sig = new Date(m.fecha); sig.setDate(sig.getDate() + 1);
    const pend = m.lineas.filter(l => !l.pago);
    L.push('BEGIN:VEVENT', `UID:libreta-mes-${m.mes}@mis-deudas`, `DTSTAMP:${sello}`, `DTSTART;VALUE=DATE:${dia(m.fecha)}`, `DTEND;VALUE=DATE:${dia(sig)}`,
      `SUMMARY:${esc('Pagar ' + eurReal(m.resta))}`, `DESCRIPTION:${esc(pend.map(l => `${l.nombre}: ${eurReal(l.importe)}`).join('\n'))}`,
      'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Mañana toca pagar', 'TRIGGER:-PT12H', 'END:VALARM', 'END:VEVENT');
  }
  L.push('END:VCALENDAR');
  return L.map(doblar).join('\r\n') + '\r\n';
}
