// Cerebro de las finanzas: saldos, fijos, previsión, avisos, lectura de frases y de extractos. Sin DOM ni red.
import { cent, clave, eur, eurReal, fechaLocal, fechaMes, diasHasta, fTxt, leerImporte, normalizar, resumir, idDe } from './plan.js';

/* ───────── fechas en texto AAAA-MM-DD ───────── */
export const aFecha = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
export const masDias = (s, n) => { const d = aFecha(s); d.setDate(d.getDate() + n); return fechaLocal(d); };
export const masMeses = (s, n, dia = +s.slice(8)) => { const [y, m] = s.split('-').map(Number); const u = new Date(y, m + n, 0).getDate(); return fechaLocal(new Date(y, m - 1 + n, Math.min(dia, u))); };
export const entre = (a, b) => diasHasta(aFecha(b), aFecha(a));
export const llano = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();

/* ───────── categorías ───────── */
const c = (id, t, nombre, pal) => ({ id, t, nombre, pal: pal.split(' ') });
export const CATS = [
  c('super', 'g', 'Supermercado', 'super supermercado mercadona lidl aldi carrefour dia eroski consum alcampo ahorramas hipercor spar tesco penny compra fruteria carniceria panaderia pescaderia comida'),
  c('bares', 'g', 'Bares y comer fuera', 'bar bares cafe cafeteria restaurante cena desayuno almuerzo menu cerveza cervezas birra copas copa pizza burger hamburguesa kebab glovo ubereats telepizza mcdonalds kfc starbucks tapas'),
  c('casa', 'g', 'Casa y alquiler', 'casa alquiler hipoteca piso habitacion comunidad ikea leroy muebles ferreteria'),
  c('suministros', 'g', 'Luz, agua e internet', 'luz agua gas internet wifi fibra telefono movil endesa iberdrola naturgy movistar vodafone orange digi yoigo'),
  c('transporte', 'g', 'Transporte', 'transporte gasolina gasoil diesel parking peaje bus autobus metro tren renfe taxi uber cabify bolt blablacar coche moto taller itv repsol cepsa'),
  c('salud', 'g', 'Salud', 'salud farmacia medico dentista gafas psicologo fisio hospital gimnasio gym'),
  c('ropa', 'g', 'Ropa y cuidado', 'ropa zapatillas zapatos zara primark hm bershka decathlon peluqueria barberia barbero'),
  c('ocio', 'g', 'Ocio', 'ocio cine concierto fiesta discoteca juego videojuego steam libro libros entrada entradas'),
  c('subs', 'g', 'Suscripciones', 'suscripcion suscripciones netflix spotify hbo max disney prime icloud youtube chatgpt claude adobe canva patreon dazn'),
  c('viajes', 'g', 'Viajes', 'viaje viajes vuelo avion ryanair vueling hotel airbnb booking hostal'),
  c('trabajo', 'g', 'Trabajo', 'herramientas material autonomo autonomos gestor gestoria oficina'),
  c('regalos', 'g', 'Regalos', 'regalo regalos cumple cumpleanos donacion'),
  c('banco', 'g', 'Banco e impuestos', 'comision comisiones impuesto impuestos multa seguro hacienda interes'),
  c('otros', 'g', 'Otros gastos', ''),
  c('nomina', 'i', 'Nómina', 'nomina sueldo salario paga payroll'),
  c('extra', 'i', 'Trabajos y encargos', 'encargo encargos cliente factura propina propinas bolo curro horas'),
  c('ventas', 'i', 'Ventas', 'venta ventas vendido vendi wallapop vinted ebay cardmarket'),
  c('ayudas', 'i', 'Ayudas y regalos', 'ayuda beca paro prestacion subsidio regalo regalan'),
  c('devol', 'i', 'Devoluciones', 'devolucion reembolso devuelto devuelven'),
  c('otrosi', 'i', 'Otros ingresos', ''),
];
/** Categorías que pone la app; no se eligen a mano. */
export const FIJAS = { deudas: { id: 'deudas', t: 'g', nombre: 'Deudas' }, ajuste: { id: 'ajuste', nombre: 'Ajuste de saldo' } };

/* ───────── leer la libreta ───────── */
export function leerBanca(v) {
  v = v || {};
  const L = normalizar(v), lista = (o, f) => Object.entries(o || {}).filter(([, x]) => x && typeof x === 'object').map(([id, x]) => f({ ...x, id }));
  const ok = s => /^\d{4}-\d\d-\d\d$/.test(s);
  const cuentas = lista(v.cuentas, x => ({ id: x.id, nombre: String(x.nombre || 'Cuenta'), inicial: +x.inicial || 0, desde: ok(x.desde) ? x.desde : '1970-01-01', orden: +x.orden || 0 })).sort((a, b) => a.orden - b.orden);
  const propias = lista(v.categorias, x => ({ id: x.id, t: x.t === 'i' ? 'i' : 'g', nombre: String(x.nombre || 'Sin nombre'), pal: [llano(x.nombre || '')], propia: true }));
  const cats = [...CATS, ...propias], cat = Object.fromEntries([...cats, FIJAS.deudas, FIJAS.ajuste].map(x => [x.id, x]));
  const movs = lista(v.movimientos, x => ({ id: x.id, t: ['g', 'i', 't', 'm'].includes(x.t) ? x.t : 'g', importe: +x.importe || 0, cat: x.cat || null, nota: String(x.nota || ''), fecha: x.fecha, cuenta: x.cuenta || null, destino: x.destino || null, meta: x.meta || null, fijo: x.fijo || null, creado: +x.creado || 0 })).filter(m => ok(m.fecha));
  for (const [k, p] of Object.entries(v.pagos || {})) {
    const m = k.match(/^(.*)--(\d+)$/), d = m && L.deudas.find(x => x.id === m[1]), imp = d?.cuotas[m[2] - 1];
    if (p?.pagado && imp && ok(p.fecha)) movs.push({ id: 'pago:' + k, pago: k, t: 'g', importe: imp, cat: 'deudas', nota: d.nombre, fecha: p.fecha, cuenta: p.cuenta || null, creado: +p.creado || 0 });
  }
  movs.sort((a, b) => a.fecha < b.fecha ? 1 : a.fecha > b.fecha ? -1 : b.creado - a.creado || (a.id < b.id ? 1 : -1));
  return { L, cuentas, cats, cat, movs,
    fijos: lista(v.fijos, x => ({ id: x.id, t: x.t === 'i' ? 'i' : 'g', nombre: String(x.nombre || ''), importe: +x.importe || 0, cat: x.cat || (x.t === 'i' ? 'otrosi' : 'otros'), cada: CADA[x.cada] ? x.cada : 'mes', desde: x.desde, cuenta: x.cuenta || null, auto: !!x.auto })).filter(f => ok(f.desde)),
    saltos: v.saltos || {}, presupuestos: Object.fromEntries(Object.entries(v.presupuestos || {}).filter(([, n]) => +n > 0).map(([k, n]) => [k, +n])),
    metas: lista(v.metas, x => ({ id: x.id, nombre: String(x.nombre || 'Meta'), objetivo: +x.objetivo || 0, inicial: +x.inicial || 0, fecha: ok(x.fecha) ? x.fecha : null, orden: +x.orden || 0 })).sort((a, b) => a.orden - b.orden),
    vivir: +v.banca?.vivir > 0 ? +v.banca.vivir : null, reserva: +v.banca?.reserva >= 0 ? +v.banca.reserva : null, cuentaPagos: cuentas.some(x => x.id === v.banca?.cuentaPagos) ? v.banca.cuentaPagos : cuentas[0]?.id || null };
}

/* ───────── saldos ───────── */
/** Lo anterior a la fecha en que se dijo el saldo ya está dentro de él, así que no vuelve a contar. */
export function saldos(B, hoy) {
  const s = Object.fromEntries(B.cuentas.map(x => [x.id, cent(x.inicial)])), desde = Object.fromEntries(B.cuentas.map(x => [x.id, x.desde]));
  const mete = (id, m, n) => { if (id in s && m.fecha >= desde[id] && m.fecha <= hoy) s[id] += n; };
  for (const m of B.movs) { const n = cent(m.importe); if (m.t === 'i') mete(m.cuenta, m, n); else mete(m.cuenta, m, -n); if (m.t === 't') mete(m.destino, m, n); }
  const por = {}; let total = 0; for (const k in s) { por[k] = s[k] / 100; total += s[k]; }
  return { por, total: total / 100 };
}
export const ahorrado = (B, id) => (cent(B.metas.find(m => m.id === id)?.inicial || 0) + B.movs.reduce((s, m) => s + (m.t === 'm' && m.meta === id ? cent(m.importe) : 0), 0)) / 100;

/* ───────── fijos ───────── */
export const CADA = { semana: { d: 7, txt: 'cada semana', ano: 52 }, quincena: { d: 14, txt: 'cada dos semanas', ano: 26 }, mes: { m: 1, txt: 'cada mes', ano: 12 }, trimestre: { m: 3, txt: 'cada tres meses', ano: 4 }, ano: { m: 12, txt: 'cada año', ano: 1 } };
export function veces(f, hasta) {
  const p = CADA[f.cada], out = [], dia = +f.desde.slice(8);
  for (let i = 0; i < 2000; i++) { const d = p.d ? masDias(f.desde, i * p.d) : masMeses(f.desde, i * p.m, dia); if (d > hasta) break; out.push(d); }
  return out;
}
export const idVez = (f, fecha) => `${f.id}_${fecha}`;
/** Ocurrencias aún sin apuntar hasta una fecha. */
export function pendientes(B, hasta) {
  const hechas = new Set(B.movs.map(m => m.fijo).filter(Boolean)), out = [];
  for (const f of B.fijos) for (const fecha of veces(f, hasta)) { const id = idVez(f, fecha); if (!hechas.has(id) && !B.saltos[id]) out.push({ id, f, fecha }); }
  return out.sort((a, b) => a.fecha < b.fecha ? -1 : a.fecha > b.fecha ? 1 : 0);
}
export const siguiente = (B, f, hoy) => pendientes({ ...B, fijos: [f] }, masMeses(hoy, 13)).find(p => p.fecha >= hoy)?.fecha ?? null;
export const movDeVez = (p, importe = p.f.importe, fecha = p.fecha) => ({ t: p.f.t, importe, cat: p.f.cat, nota: p.f.nombre, fecha, cuenta: p.f.cuenta, fijo: p.id });

/* ───────── previsión ───────── */
export const HORIZONTE = 92;
/** Hasta dónde hay que mirar para no prometer de más: un mes después de la última cuota de deudas (entre 3 meses y 3 años). */
export const hastaDonde = (B, hoy) => { const f = resumir(B.L, aFecha(hoy)).fin; return Math.min(1100, Math.max(HORIZONTE, f ? entre(hoy, fechaLocal(f)) + 31 : 0)); };
/** Saldo al final de cada día, contando solo lo comprometido: fijos, cuotas de deudas y movimientos con fecha futura. */
export function prever(B, hoy, dias = HORIZONTE, sinDeudas = false) {
  const fin = masDias(hoy, dias), ev = {}, pon = (fecha, e) => (ev[fecha < hoy ? hoy : fecha] ??= []).push(e), activa = id => B.cuentas.some(x => x.id === id);
  for (const p of pendientes(B, fin)) if (p.f.t === 'g' || p.fecha >= hoy) pon(p.fecha, { t: p.f.t, nombre: p.f.nombre, importe: p.f.importe, fijo: p });
  for (const m of B.movs) if (m.fecha > hoy && m.fecha <= fin && m.t !== 't' && activa(m.cuenta)) pon(m.fecha, { t: m.t === 'i' ? 'i' : 'g', nombre: m.nota || B.cat[m.cat]?.nombre || 'Movimiento', importe: m.importe });
  if (!sinDeudas) for (const m of resumir(B.L, aFecha(hoy)).meses) if (m.resta > 0 && m.fecha) { const f = fechaLocal(m.fecha); if (f <= fin) pon(f, { t: 'g', nombre: 'Deudas', importe: m.resta, deuda: m.mes, fechaReal: f }); }
  let s = cent(saldos(B, hoy).total); const out = [];
  for (let d = 0; d <= dias; d++) { const fecha = masDias(hoy, d), e = ev[fecha] || []; for (const x of e) s += (x.t === 'i' ? 1 : -1) * cent(x.importe); out.push({ fecha, saldo: s / 100, ev: e }); }
  return out;
}
export const esVariable = m => m.t === 'g' && !m.fijo && !m.pago && m.cat !== 'ajuste';
export function gastadoHoy(B, hoy) { return B.movs.reduce((s, m) => s + (esVariable(m) && m.fecha === hoy && B.cuentas.some(x => x.id === m.cuenta) ? cent(m.importe) : 0), 0) / 100; }
/** El mayor gasto diario constante con el que el saldo nunca baja de cero en todo el horizonte. */
export function ritmo(prev, yaHoy = 0) {
  let r = Infinity, donde = null, roja = null, falta = 0;
  prev.forEach((p, d) => { const x = (p.saldo + yaHoy) / (d + 1); if (x < r) { r = x; donde = p.fecha; } if (p.saldo < -.004 && !roja) roja = p.fecha; });
  if (roja) { // el hueco que hay que tapar antes de que vuelva a entrar dinero
    const i = prev.findIndex(p => p.fecha === roja); let j = i;
    for (; j < prev.length && (j === i || !prev[j].ev.some(e => e.t === 'i')); j++) falta = Math.max(falta, -prev[j].saldo);
  }
  const dia = Math.floor(r * 100) / 100;
  return { dia, hoy: Math.max(0, Math.floor((r - yaHoy) * 100) / 100), pasado: Math.max(0, yaHoy - Math.max(0, r)), donde, roja, falta: Math.round(falta * 100) / 100 };
}
/** Media diaria de gasto variable de los últimos 30 días (null si aún no hay datos para fiarse: una semana y diez gastos). */
export function mediaDiaria(B, hoy) {
  const v = B.movs.filter(m => esVariable(m) && m.fecha <= hoy), d0 = masDias(hoy, -29); if (!v.length) return null;
  const n = Math.min(30, entre(v[v.length - 1].fecha, hoy) + 1); const u = v.filter(m => m.fecha >= d0); if (n < 7 || u.length < 10) return null;
  return u.reduce((s, m) => s + cent(m.importe), 0) / 100 / n;
}
/** «¿Me lo puedo permitir?» */
export function permitir(B, hoy, importe) {
  const ya = gastadoHoy(B, hoy), p = prever(B, hoy, Math.max(183, hastaDonde(B, hoy))), antes = ritmo(p, ya), media = mediaDiaria(B, hoy);
  const con = d => ritmo(p.map((x, i) => i >= d ? { ...x, saldo: x.saldo - importe } : x), ya).dia;
  const luego = con(0), minimo = Math.max(0, Math.min(media ?? 0, Math.max(antes.dia, 0)));
  if (luego >= minimo && luego >= 0) return { r: 'si', antes: antes.dia, luego, media };
  let cuando = null; for (let d = 1; d <= 183 - 30; d++) if (con(d) >= minimo && con(d) >= 0) { cuando = p[d].fecha; break; }
  return { r: luego >= 0 ? 'justo' : 'no', antes: antes.dia, luego, media, cuando };
}

/* ───────── estructurar: el dinero que hay y lo que se puede pagar ───────── */
/** Lo que hace falta al día para vivir: lo que digas tú, o tu media real, o 10 € mientras no se sepa. */
export const paraVivir = (B, hoy) => B.vivir ?? Math.max(1, Math.round(mediaDiaria(B, hoy) ?? 10));
/** Cómo se reparte lo que tienes ahora: fijos, deudas y vivir hasta el próximo ingreso; lo que hay que guardar para más adelante; y lo libre. */
export function repartir(B, hoy) {
  const v = paraVivir(B, hoy), p = prever(B, hoy, hastaDonde(B, hoy)), i = p.findIndex((x, d) => d > 0 && x.ev.some(e => e.t === 'i')), n = i < 0 ? 31 : i, hasta = i < 0 ? null : p[i].fecha, T = Math.max(0, cent(saldos(B, hoy).total)), out = { total: T / 100, hasta, dias: n, vivirDia: v };
  let q = T, deu = 0, fij = 0; for (const x of p.slice(0, n)) for (const e of x.ev) if (e.t === 'g') { if (e.deuda) deu += cent(e.importe); else fij += cent(e.importe); }
  const toma = c => { const x = Math.min(q, c); q -= x; return { importe: x / 100, falta: (c - x) / 100 }; };
  out.fijos = toma(fij); out.vivir = toma(cent(v) * n); out.deudas = toma(deu);
  const libre = Math.max(0, Math.min(q, ...p.map((x, d) => cent(x.saldo) - cent(v) * (d + 1) - cent(B.reserva || 0)))); out.libre = libre / 100; out.reserva = (q - libre) / 100; return out;
}
/** Lo máximo que se puede haber pagado de deudas en cada fecha sin tocar los fijos ni lo de vivir, ni entonces ni después. */
export function capacidad(B, hoy, fechas, vivir, conDeudas = false, reserva = B.reserva || 0) {
  const fin = Math.max(0, entre(hoy, fechas[fechas.length - 1])) + 62, p = prever(B, hoy, fin, !conDeudas), c = Array(fin + 1); let m = Infinity;
  for (let d = fin; d >= 0; d--) { m = Math.min(m, cent(p[d].saldo) - cent(vivir) * (d + 1) - cent(reserva)); c[d] = m; }
  return fechas.map(f => Math.max(0, c[Math.max(0, entre(hoy, f))]));
}
const redondo = (x, tope) => x >= tope ? tope : Math.floor(x / 500) * 500;  // de 5 en 5 €, salvo para rematar
/** Plan de deudas a medida. adelantar: usar también lo que sobra para acabar antes. → {cuotas, pagos:[{mes, fecha, importe}], cabe, falta} */
export function planMedida(B, hoy, { vivir = paraVivir(B, hoy), reserva = B.reserva || 0, adelantar = false } = {}) {
  const L = B.L, R = resumir(L, aFecha(hoy)), ini = R.proximo?.mes; if (!ini || !L.ajustes) return null;
  const pagada = (d, k) => !!L.pagos[clave(d.id, k)], N = 48, f = k => fechaLocal(fechaMes(L.ajustes, k)), cap = capacidad(B, hoy, Array.from({ length: N }, (_, i) => f(ini + i)), vivir, false, reserva);
  const out = {}, debe = {}; let queda = 0, dado = 0; const pagos = [];
  for (const d of L.deudas) { out[d.id] = d.cuotas.map((c, i) => i + 1 < ini || pagada(d, i + 1) ? cent(c) : 0); debe[d.id] = d.cuotas.reduce((s, c, i) => s + (i + 1 >= ini && !pagada(d, i + 1) ? cent(c) : 0), 0); queda += debe[d.id]; }
  const total = queda, toca = Object.fromEntries(L.deudas.map(d => [d.id, 0]));
  for (let i = 0; i < N && queda > 0; i++) {
    const k = ini + i; for (const d of L.deudas) if (!pagada(d, k)) toca[d.id] += cent(d.cuotas[k - 1] || 0);
    const quiere = adelantar ? queda : L.deudas.reduce((s, d) => s + (pagada(d, k) ? 0 : toca[d.id]), 0); let hueco = Math.min(quiere, redondo(cap[i] - dado, quiere)), suma = 0;
    const da = (d, x) => { x = Math.min(x, hueco, debe[d.id]); if (x <= 0 || pagada(d, k)) return; const a = out[d.id]; while (a.length < k) a.push(0); a[k - 1] += x; debe[d.id] -= x; toca[d.id] = Math.max(0, toca[d.id] - x); hueco -= x; suma += x; };
    for (const d of L.deudas) da(d, toca[d.id]);
    if (adelantar) for (const d of [...L.deudas].sort((a, b) => debe[a.id] - debe[b.id])) da(d, debe[d.id]);
    dado += suma; queda -= suma; if (suma) pagos.push({ mes: k, fecha: f(k), importe: suma / 100 });
  }
  const cuotas = {}; for (const id in out) { const a = out[id].map(x => x / 100); while (a.length && !a[a.length - 1]) a.pop(); cuotas[id] = a; }
  return { cuotas, pagos, cabe: queda === 0, falta: queda / 100, total: total / 100, fin: queda ? null : pagos[pagos.length - 1]?.fecha || null, vivir, reserva };
}
/** Reparte una deuda nueva en los huecos que dejan las demás. → {cuotas, cabe, falta} */
export function repartirNueva(B, hoy, importe, vivir = paraVivir(B, hoy)) {
  if (!B.L.ajustes) return null; const R = resumir(B.L, aFecha(hoy)); let k0 = 1; while (fechaLocal(fechaMes(B.L.ajustes, k0)) < hoy) k0++; if (R.proximo && R.proximo.mes > k0 && R.meses.some(m => m.mes === k0)) k0 = R.proximo.mes;
  const N = 48, cap = capacidad(B, hoy, Array.from({ length: N }, (_, i) => fechaLocal(fechaMes(B.L.ajustes, k0 + i))), vivir, true), cuotas = Array(k0 - 1).fill(0); let q = cent(importe), dado = 0;
  for (let i = 0; i < N && q > 0; i++) { const x = Math.min(q, redondo(cap[i] - dado, q)); cuotas.push(x / 100); dado += x; q -= x; }
  while (cuotas.length && !cuotas[cuotas.length - 1]) cuotas.pop(); return { cuotas, cabe: q === 0, falta: q / 100 };
}

/* ───────── meses y categorías ───────── */
export function mes(B, ym, hastaDia = 31) {
  const por = {}, porI = {}; let g = 0, i = 0, d = 0;
  for (const m of B.movs) {
    if (m.fecha.slice(0, 7) !== ym || +m.fecha.slice(8) > hastaDia || m.cat === 'ajuste') continue;
    const n = cent(m.importe);
    if (m.t === 'g') { g += n; por[m.cat] = (por[m.cat] || 0) + n; if (m.cat === 'deudas') d += n; } else if (m.t === 'i') { i += n; porI[m.cat] = (porI[m.cat] || 0) + n; }
  }
  const orden = o => Object.entries(o).map(([id, n]) => ({ id, nombre: B.cat[id]?.nombre || 'Otros', importe: n / 100 })).sort((a, b) => b.importe - a.importe);
  return { ym, gastos: g / 100, ingresos: i / 100, neto: (i - g) / 100, deudas: d / 100, cats: orden(por), catsI: orden(porI) };
}
export const mesesVistos = (B, hoy, n = 6) => { const a = hoy.slice(0, 7), prim = B.movs.length ? B.movs[B.movs.length - 1].fecha.slice(0, 7) : a, out = []; for (let k = 0; k < 120; k++) { const ym = masMeses(a + '-01', -k).slice(0, 7); if (k >= (ym < prim ? 4 : n) && ym < prim) break; out.unshift(ym); } return out; };
export const suscripciones = B => B.fijos.filter(f => f.t === 'g' && f.cat === 'subs').reduce((s, f) => s + f.importe * CADA[f.cada].ano, 0);
export const porMes = f => f.importe * CADA[f.cada].ano / 12;

/* ───────── avisos: cada problema, con su arreglo ───────── */
export function avisos(B, hoy) {
  const out = [], P = prever(B, hoy, hastaDonde(B, hoy)), r = ritmo(P, gastadoHoy(B, hoy)), hayIng = B.fijos.some(f => f.t === 'i') || B.movs.some(m => m.t === 'i' && m.fecha > hoy);
  for (const p of pendientes(B, hoy)) if (!p.f.auto) out.push({ tipo: 'confirma', nivel: 1, p, t: p.f.t === 'i' ? `¿Ha entrado «${p.f.nombre}»?` : `¿Has pagado «${p.f.nombre}»?`, s: `${eur(p.f.importe)}, tocaba el ${fTxt(aFecha(p.fecha), false)}` });
  const R = resumir(B.L, aFecha(hoy));
  for (const m of R.meses) if (m.tarde) out.push({ tipo: 'deudas', nivel: 2, mes: m.mes, t: `Pago atrasado: ${eur(m.resta)}`, s: `Era para el ${fTxt(m.fecha, false)}`, b: 'Ver deudas' });
  if (B.cuentas.length && !hayIng) out.push({ tipo: 'ingreso', nivel: 1, t: 'Falta lo que cobras', s: 'Con eso calculo cuánto puedes gastar cada día', b: 'Añadir ingreso fijo' });
  if (B.cuentas.length && hayIng && r.roja) {
    const ms = R.meses.filter(m => m.resta > 0 && m.fecha && fechaLocal(m.fecha) <= r.roja), m = ms[ms.length - 1], puedo = m && Math.max(0, Math.floor((m.resta - r.falta) / 10) * 10);
    out.push({ tipo: m ? 'medida' : 'prevision', nivel: 3, mes: m?.mes, puedo, t: `Te faltarán ${eur(r.falta)} el ${fTxt(aFecha(r.roja), r.roja.slice(0, 4) !== hoy.slice(0, 4) && entre(hoy, r.roja) > 300)}`, s: m ? 'Puedo repartir tus deudas según lo que de verdad te entra' : 'Mira qué día se tuerce y ajusta algún gasto', b: m ? 'Arreglarlo' : 'Ver previsión' });
  }
  const M = mes(B, hoy.slice(0, 7)), dia = +hoy.slice(8), dm = aFecha(masMeses(hoy.slice(0, 7) + '-01', 1)).getTime(), dias = Math.round((dm - aFecha(hoy.slice(0, 7) + '-01')) / 864e5);
  for (const [id, tope] of Object.entries(B.presupuestos)) {
    const va = M.cats.find(x => x.id === id)?.importe || 0, n = B.cat[id]?.nombre || 'Otros';
    if (va > tope) out.push({ tipo: 'cat', cat: id, nivel: 2, t: `${n}: te has pasado ${eur(va - tope)}`, s: `Llevas ${eur(va)} de ${eur(tope)} este mes`, b: 'Ver gastos' });
    else if (va > tope * .8 && dia / dias < .8) out.push({ tipo: 'cat', cat: id, nivel: 1, t: `${n}: te quedan ${eur(tope - va)}`, s: `Y ${dias - dia === 1 ? 'un día' : `${dias - dia} días`} de mes`, b: 'Ver gastos' });
  }
  return out.sort((a, b) => b.nivel - a.nivel);
}

/* ───────── aprender y adivinar ───────── */
export function aprender(B) {
  const frase = {}, palabra = {}, suma = (o, k, id) => { (o[k] ??= {})[id] = (o[k][id] || 0) + 1; };
  for (const m of B.movs) { if (!m.nota || !m.cat || m.pago || m.cat === 'ajuste') continue; const n = llano(m.nota); suma(frase, m.t + n, m.cat); for (const w of n.split(/[^a-z0-9ñ]+/)) if (w.length > 3) suma(palabra, m.t + w, m.cat); }
  const mejor = o => o && Object.entries(o).sort((a, b) => b[1] - a[1])[0][0];
  return (nota, t) => {
    const n = llano(nota); if (!n) return null; const f = mejor(frase[t + n]); if (f && B.cat[f]) return f;
    const ws = n.split(/[^a-z0-9ñ]+/).filter(Boolean);
    for (const w of ws) { const p = mejor(palabra[t + w]); if (p && B.cat[p]) return p; }
    for (const x of B.cats) if (x.t === t && x.propia && n.includes(x.pal[0])) return x.id;
    for (const w of ws) for (const x of B.cats) if (x.t === t && (x.pal.includes(w) || (w.length > 6 && x.pal.some(k => k.length > 5 && w.startsWith(k))))) return x.id;
    return null;
  };
}

/** «12,50 mercadona ayer», «me han pagado 300 de un encargo», «netflix 12,99 cada mes» → movimiento, o {error}. */
export function leerFrase(txt, hoy, adivina = () => null) {
  let s = ' ' + txt.trim().replace(/\s+/g, ' ') + ' ', fecha = hoy, cada = null; if (!txt.trim()) return null;
  const quita = (re, f) => { const m = s.match(re) || null; if (m && f(m) !== false) s = s.replace(m[0], ' '); return m; };
  if (/\d\s*(ft|huf|usd|gbp|\$|£|libras?|d[oó]lar(es)?|florines|forints?)(?![a-zñ])/i.test(s) || /[$£]\s*\d/.test(s)) return { error: 'Solo entiendo euros. Pon el importe ya cambiado.' };
  quita(/ (?:cada|al|todos los|por) mes(?:es)?(?= )| mensual(?:es)?(?= )/i, () => { cada = 'mes'; }) || quita(/ (?:cada|a la|todas las|por) semanas?(?= )| semanal(?:es)?(?= )/i, () => { cada = 'semana'; }) || quita(/ (?:cada|al|todos los|por) años?(?= )| anual(?:es)?(?= )/i, () => { cada = 'ano'; });
  const valida = (y, m, d) => { const f = new Date(y, m - 1, d); return m >= 1 && m <= 12 && f.getMonth() === m - 1 && f.getDate() === d ? fechaLocal(f) : null; };
  const DIAS = ['domingo', 'lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado'], [Y, M] = hoy.split('-').map(Number);
  quita(/ (?:el )?(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?(?= )/, m => { let y = m[3] ? +m[3] + (m[3].length < 4 ? 2000 : 0) : Y, f = valida(y, +m[2], +m[1]); if (!f) return false; if (!m[3] && f > hoy) f = valida(Y - 1, +m[2], +m[1]) || f; fecha = f; })
    || quita(/ (?:hoy|ahora)(?= )/i, () => {}) || quita(/ (?:anteayer|antes de ayer)(?= )/i, () => { fecha = masDias(hoy, -2); }) || quita(/ ayer(?= )/i, () => { fecha = masDias(hoy, -1); }) || quita(/ hace (\d+) d[ií]as?(?= )/i, m => { fecha = masDias(hoy, -m[1]); })
    || quita(/ (?:el )?(?:pasado )?(domingo|lunes|martes|mi[eé]rcoles|jueves|viernes|s[aá]bado)(?: pasado)?(?= )/i, m => { const k = DIAS.indexOf(llano(m[1])), n = (aFecha(hoy).getDay() - k + 7) % 7 || 7; fecha = masDias(hoy, -n); })
    || quita(/ (?:el d[ií]a|d[ií]a|el) (\d{1,2})(?= )(?! ?(?:€|euros?|eur))/i, m => { const d = +m[1]; let f = valida(Y, M, d); if (!f || f > hoy) { const a = masMeses(hoy.slice(0, 7) + '-01', -1); f = valida(+a.slice(0, 4), +a.slice(5, 7), d); } if (!f) return false; fecha = f; });
  const N = '(\\d{1,3}(?:\\.\\d{3})+(?:,\\d{1,2})?|\\d+(?:[.,]\\d{1,2})?)';
  let signo = '', m = s.match(new RegExp(`([+-]?)\\s?${N}\\s?(?:€|euros?|eur|pavos|leuros)(?![a-zñ])`, 'i')) || s.match(new RegExp(`(?<= )([+-]?)\\s?${N}(?= )`));
  if (!m) return { falta: 'importe' }; signo = m[1]; const importe = leerImporte(m[2]); s = s.replace(m[0], ' ');
  if (!(importe > 0)) return { falta: 'importe' }; if (importe > 1e8) return { error: 'Ese importe es demasiado grande.' };
  const ing = signo === '+' || (signo !== '-' && / (?:cobro|cobr[eé]|cobrado|ingreso|ingresos|ingresan|ingresado|n[oó]mina|sueldo|salario|vend[ií]|vendido|venta|devoluci[oó]n|reembolso|me (?:han?|dan?|devuelven?|pagan?|ingresan?|pag[oó]|dio|devolvi[oó])(?: pagado| dado| devuelto| ingresado)?|propinas?|gan[eé]|ganado)(?= )/i.test(s)), t = ing ? 'i' : 'g';
  const cat = adivina(s, t);
  let nota = s.trim(), v; do { v = nota; nota = nota.replace(/^(?:he |me (?:han?|dan?|devuelven?|pagan?|ingresan?|pag[oó]|dio|devolvi[oó])(?: pagado| dado| devuelto| ingresado)?(?= |$)|gast[eé]|gastado|gasto|pagu[eé]|pagado|compr[eé]|comprado|cobr[oeé]|cobrado|gan[eé]|ganado|ingreso(?= )|en |de |del |por |un |una |unos |unas |el |la |los |las |al |a )\s*/i, '').replace(/\s+(?:en|de|del|por|el|la|a|y)$/i, '').replace(/^[,.;:\s]+|[,;:\s]+$/g, '').trim(); } while (nota !== v);
  return { t, importe, fecha, cada, nota: nota ? nota[0].toUpperCase() + nota.slice(1, 80) : '', cat: cat || (t === 'i' ? 'otrosi' : 'otros'), seguro: !!cat };
}
/** Importe con cuentas dentro: «12,50+3» */
export function leerCuenta(txt) {
  const p = String(txt).replace(/[\s€]/g, '').replace(/−/g, '-').match(/[+-]?[^+-]+/g); if (!p) return NaN;
  let s = 0; for (const x of p) { const n = leerImporte(x.replace(/^[+-]/, '')); if (Number.isNaN(n)) return NaN; s += (x[0] === '-' ? -1 : 1) * cent(n); } return s / 100;
}

/* ───────── extractos del banco (CSV) ───────── */
export function filasCSV(txt) {
  txt = txt.replace(/^\ufeff/, ''); const cab = txt.split(/\r?\n/).slice(0, 25).join('\n'), sep = [';', '\t', ',', '|'].map(x => [x, cab.split(x).length]).sort((a, b) => b[1] - a[1])[0][0];
  const out = []; let f = [], v = '', q = false;
  for (let i = 0; i < txt.length; i++) { const ch = txt[i]; if (q) { if (ch === '"') { if (txt[i + 1] === '"') { v += '"'; i++; } else q = false; } else v += ch; } else if (ch === '"' && !v.trim()) { q = true; v = ''; } else if (ch === sep) { f.push(v.trim()); v = ''; } else if (ch === '\n') { f.push(v.trim()); v = ''; if (f.some(Boolean)) out.push(f); f = []; } else if (ch !== '\r') v += ch; }
  f.push(v.trim()); if (f.some(Boolean)) out.push(f); return out;
}
function fechaCSV(s) {
  let m = s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/), y, mo, d; if (m) [, y, mo, d] = m.map(Number); else if ((m = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})/))) { [, d, mo, y] = m.map(Number); if (y < 100) y += 2000; } else return null;
  const f = new Date(y, mo - 1, d); return f.getMonth() === mo - 1 && f.getDate() === d ? fechaLocal(f) : null;
}
export function numCSV(s) {
  s = String(s).replace(/[\s\u00a0€']|EUR/gi, '').replace(/−/g, '-'); if (!s) return NaN; let g = 1; if (/^\(.*\)$/.test(s)) { g = -1; s = s.slice(1, -1); } if (/-$/.test(s)) s = '-' + s.slice(0, -1);
  const co = s.lastIndexOf(','), pu = s.lastIndexOf('.'); if (co > pu) s = s.replace(/\./g, '').replace(',', '.'); else if (pu > co && co >= 0) s = s.replace(/,/g, ''); else if (/^[+-]?\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
  return /^[+-]?\d+(\.\d+)?$/.test(s) ? g * Math.round(s * 100) / 100 : NaN;
}
const huella = s => { let a = 2166136261, b = 5381; for (const ch of s) { const k = ch.codePointAt(0); a = Math.imul(a ^ k, 16777619); b = Math.imul(b, 33) ^ k; } return (a >>> 0).toString(36) + (b >>> 0).toString(36); };
/** Extracto → {nuevos:[{id, mov}], repetidos, moneda, malos} o {error} */
export function leerExtracto(txt, B, cuenta) {
  const F = filasCSV(txt), es = (...r) => r;   // por orden de preferencia
  const K = { fecha: es(/^f(echa)?\.? ?(de )?(la )?(oper|contab|mov)/, /^completed date/, /^(booking|transaction) date/, /^started date/, /^fecha$/, /^date$/, /^fecha/, /date$/), nota: es(/^concepto/, /^descrip/, /^description/, /^(payee|partner name|beneficiario|comercio|nombre|name|movimiento|detalle|reference)/), importe: es(/^importe/, /^amount/, /^cantidad/, /^monto/, /^valor$/), debe: es(/^(cargo|debe|debito|debit|gasto|salida)/), haber: es(/^(abono|haber|credito|credit|ingreso|entrada)/), divisa: es(/^(divisa|moneda|currency)/), estado: es(/^(state|estado|status)/) };
  let ini = -1, col; for (let i = 0; i < Math.min(F.length, 30); i++) { const h = F[i].map(llano); col = {}; for (const k in K) { for (const r of K[k]) { const j = h.findIndex(x => r.test(x)); if (j >= 0) { col[k] = j; break; } } } if ('fecha' in col && ('importe' in col || 'debe' in col || 'haber' in col)) { ini = i; break; } }
  if (ini < 0) return { error: 'No encuentro las columnas de fecha e importe. Descarga el extracto en formato CSV desde la web de tu banco.' };
  const hay = {}, adivina = aprender(B), vistos = {}, out = { nuevos: [], repetidos: 0, moneda: 0, malos: 0 }, ids = new Set(B.movs.map(m => m.id)), firma = m => `${m.fecha}|${m.t}|${cent(m.importe)}`;
  for (const m of B.movs) if (m.t === 'g' || m.t === 'i') hay[firma(m)] = (hay[firma(m)] || 0) + 1;
  for (const f of F.slice(ini + 1)) {
    const fecha = fechaCSV(f[col.fecha] || ''), a = 'importe' in col ? numCSV(f[col.importe] || '') : (Math.abs(numCSV(f[col.haber] ?? '')) || 0) - (Math.abs(numCSV(f[col.debe] ?? '')) || 0);
    if (!fecha || !Number.isFinite(a)) { if (f.length > 2) out.malos++; continue; } if (!a) continue;
    if ('estado' in col && /revert|declin|fail|pend|cancel|rechaz|anulad/i.test(f[col.estado] || '')) continue;
    if ('divisa' in col && f[col.divisa] && !/^(eur|€|euros?)$/i.test(f[col.divisa])) { out.moneda++; continue; }
    const t = a > 0 ? 'i' : 'g', nota = (f[col.nota] || '').replace(/\s+/g, ' ').slice(0, 80), b = `${fecha}|${a}|${llano(nota)}`, n = vistos[b] = (vistos[b] || 0) + 1, id = 'x' + huella(`${cuenta}|${b}|${n}`), m = { t, importe: Math.abs(a), nota, fecha, cuenta };
    if (ids.has(id)) { out.repetidos++; if (hay[firma(m)]) hay[firma(m)]--; continue; }
    if (hay[firma(m)]) { hay[firma(m)]--; out.repetidos++; continue; }
    m.cat = adivina(nota, t) || (t === 'i' ? 'otrosi' : 'otros'); out.nuevos.push({ id, mov: m });
  }
  return out;
}
export function exportar(B) {
  const q = s => { s = String(s); if (/^[=+\-@\t]/.test(s)) s = "'" + s; return /[";\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; }, cu = Object.fromEntries(B.cuentas.map(x => [x.id, x.nombre])), T = { g: 'Gasto', i: 'Ingreso', t: 'Traspaso', m: 'Ahorro' };
  return '\ufeff' + ['Fecha;Tipo;Categoría;Concepto;Importe;Cuenta', ...B.movs.map(m => [m.fecha, T[m.t], q(B.cat[m.cat]?.nombre || B.metas.find(x => x.id === m.meta)?.nombre || (m.t === 't' ? 'A ' + (cu[m.destino] || 'otra cuenta') : '')), q(m.nota), ((m.t === 'i' ? 1 : -1) * m.importe).toFixed(2).replace('.', ','), q(cu[m.cuenta] || '')].join(';'))].join('\r\n') + '\r\n';
}
export { eur, eurReal, clave, idDe, fechaMes };
