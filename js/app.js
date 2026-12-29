import * as P from './plan.js';
import { abrirLibreta, abrirDemo, nuevaClave } from './datos.js';
import { crearEscena } from './escena.js';
import { crearFiesta } from './fiesta.js';
import * as Son from './sonido.js';
import { grabacion, RISA, WOW } from './remojo-voz.js';
import { enPlano } from './logo.js';
import { alPagar, elegir as eligeFrase, frases } from './remojo-dice.js';
import { crearBanca } from './banca-ui.js';
import { cambioDelDia, conDivisa, divisaDe, num, ponMonto } from './divisas.js';

const $ = id => document.getElementById(id), { eur, clave, cent } = P;
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const cap = s => s[0].toUpperCase() + s.slice(1);
const quieto = matchMedia('(prefers-reduced-motion:reduce)').matches;
const escena = crearEscena($('escena'), { quieto }), fiesta = crearFiesta($('fiesta'));

let L = { deudas: [], pagos: {}, ajustes: null }, R = null, V = {}, nube = null, claveActual = null;
const muestra = /^#muestra/.test(location.hash), esDemo = muestra || location.hash === '#demo';   // la muestra es para enseñar: nunca mira si hay una libreta guardada
let nombre = '', pablo = '', mia = false;                         // cada libreta guarda cómo llamar a su dueño; la primera, de antes de eso, es la de Pablo
function ponNombre() { const n = V.banca?.nombre; mia = !esDemo && n === undefined && !!V.deudas; nombre = mia ? 'Pablo' : String(n ?? '').trim(); pablo = nombre && !muestra ? ', ' + nombre : ''; const g = $('gracias'); if (g) g.hidden = !mia; if ($('miNombre') && document.activeElement !== $('miNombre')) $('miNombre').value = nombre; }
let firma = '', enCeremonia = false, mesVisto = null;

/* ───────── pintar ───────── */
const VISTO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.8 4.7L19 7.5"/></svg>';
const nomMes = m => m.fecha ? P.MESES[m.fecha.getMonth()] : 'mes ' + m.mes;
const linea = l => `<li class="lin" data-k="${esc(l.k)}"><button type="button" class="marca" role="checkbox" aria-checked="false"><span class="caja">${VISTO}</span><span class="nom"><span>${esc(l.nombre)}</span><small></small></span></button><button type="button" class="imp" aria-label="Cambiar importe de ${esc(l.nombre)}, ${eur(l.importe)}"><span>${eur(l.importe)}</span></button></li>`;
const COLUMNA = i => `<svg viewBox="0 0 48 150" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="og${i}" x1="0" x2="1"><stop offset="0" stop-color="#a86f1f"/><stop offset=".35" stop-color="#ffe6a8"/><stop offset="1" stop-color="#b57a26"/></linearGradient><clipPath id="oc${i}"><path d="M3 0h42v8l-5 7H8L3 8zM10 15h28l2 122H8zM5 137h38v13H5z"/></clipPath></defs><path class="piedra" d="M3 0h42v8l-5 7H8L3 8zM10 15h28l2 122H8zM5 137h38v13H5z"/><g clip-path="url(#oc${i})"><rect class="oro" width="48" height="150" fill="url(#og${i})"/><path class="estria" d="M16 17v118M24 17v118M32 17v118M5 8.500h38M8 15h32M6 137h36"/></g></svg>`;

function pintarEstructura() {
  $('templo').innerHTML = !R.meses.length ? '' : `<div class="tem"><div class="fronton"></div><div class="cols">${R.meses.map((m, i) => `<button type="button" class="col" data-mes="${m.mes}">${COLUMNA(i)}<b>${m.fecha ? P.MESES[m.fecha.getMonth()].slice(0, 3) : m.mes}</b><span>${P.soloCifra(m.suma)}</span></button>`).join('')}<div class="escalon"></div></div></div>`;
  $('pista').innerHTML = R.meses.map(m => `<article class="mes" data-mes="${m.mes}"><header><h3>${cap(nomMes(m))}${m.fecha && m.fecha.getFullYear() !== R.meses[0].fecha.getFullYear() ? ' ' + m.fecha.getFullYear() : ''}</h3><b class="gr"></b><p></p></header><ul>${m.lineas.map(linea).join('')}</ul></article>`).join('');
  $('personas').innerHTML = L.deudas.map(d => `<li class="per" data-id="${esc(d.id)}"><button type="button"><b>${esc(d.nombre)}</b><em></em><span class="segs">${d.cuotas.map((c, i) => cent(c) ? `<span class="seg" data-k="${esc(clave(d.id, i + 1))}" style="flex-grow:${c}" title="${eur(c)}"><span>${P.soloCifra(c)}</span></span>` : '').join('')}</span></button></li>`).join('');
}

function pintar(antes) {
  R = P.resumir(L);
  if (!$('estado').classList.contains('fijo')) $('estado').hidden = true; $('sinDeudas').hidden = !!L.deudas.length;
  $('app').hidden = $('cifra').hidden = $('barraTabs').hidden = false; $('llave').hidden = true;
  const f = JSON.stringify([L.deudas, L.ajustes, eur(1)]), nuevo = f !== firma;
  if (nuevo) { firma = f; pintarEstructura(); }

  $('libre').textContent = R.resta && R.fin ? `Serás libre el ${P.fTxt(R.fin)}` : R.total ? `Eres libre${pablo}` : '';

  // estado de cada pieza (las transiciones de CSS hacen el resto)
  for (const el of document.querySelectorAll('.lin')) {
    const p = L.pagos[el.dataset.k], ok = !!p; el.classList.toggle('ok', ok); if (!ok) el.classList.remove('recien');
    el.firstChild.setAttribute('aria-checked', ok);
    const peq = el.querySelector('small'); peq.textContent = ok && typeof p === 'string' ? `Pagado el ${P.fTxt(new Date(p + 'T12:00'), false)}` : '';
  }
  for (const el of document.querySelectorAll('.seg')) el.classList.toggle('ok', !!L.pagos[el.dataset.k]);
  for (const m of R.meses) {
    const c = $('templo').querySelector(`[data-mes="${m.mes}"]`), t = $('pista').querySelector(`[data-mes="${m.mes}"]`), hechos = m.lineas.filter(l => l.pago).length;
    c.style.setProperty('--p', m.pagado / m.suma); c.classList.toggle('lleno', m.listo); c.classList.toggle('tarde', m.tarde);
    c.setAttribute('aria-label', `${cap(nomMes(m))}: ${eur(m.suma)}, ${hechos} de ${m.lineas.length} pagados`);
    t.classList.toggle('listo', m.listo);
    const h = t.querySelector('header p'), d = m.fecha && P.diasHasta(m.fecha);
    h.textContent = !m.fecha ? 'Pon la fecha en Ajustes' : `El ${m.fecha.getDate()}` + (m.listo ? '' : m.tarde ? `, ${d === -1 ? 'fue ayer' : `hace ${-d} días`}` : d === 0 ? ', es hoy' : d === 1 ? ', es mañana' : `, faltan ${d} días`);
    h.classList.toggle('tarde', m.tarde); t.querySelector('.gr').textContent = m.listo ? 'Cumplido' : eur(m.resta);
  }
  for (const p of R.personas) { const el = [...$('personas').children].find(x => x.dataset.id === p.id); if (!el) continue; el.classList.toggle('saldado', p.saldado); el.querySelector('em').textContent = p.saldado ? 'Saldado' : p.total ? `Quedan ${eur(p.resta)}` : 'Sin cuotas'; }
  $('templo').firstChild?.classList.toggle('libre-ya', R.total > 0 && !R.resta);
  if (nuevo) irAMes(R.meses.some(m => m.mes === mesVisto) ? mesVisto : R.proximo?.mes ?? R.meses[0]?.mes, false);

  $('quedaT').textContent = R.total && !R.resta ? 'Deudas pendientes' : 'Te queda por pagar';
  $('pagadoTxt').textContent = `Pagado ${eur(R.pagado)} de ${eur(R.total)}`;
  $('barra').firstChild.style.width = $('miniB').style.width = R.parte * 100 + '%'; $('barra').setAttribute('aria-valuenow', Math.round(R.parte * 100));
$('premio').classList.toggle('abierta', R.total > 0 && !R.resta); $('preB').textContent = !R.total || !R.resta ? 'Ir a la piscina' : `Tu piscina, al ${Math.floor(R.parte * 100)} %`; $('preS').textContent = !R.total ? 'Don Remojo te espera dentro' : R.resta ? `Sube con cada pago. Quedan ${eur(R.resta)} para el chapuzón` : 'Don Remojo ya está en el agua'; $('premio').style.setProperty('--n', (R.total ? R.parte * 100 : 100) + '%'); cara();
  $('ajF').textContent = L.ajustes ? `Ahora, el día ${L.ajustes.dia} de cada mes` : 'Aún sin fecha';
  escena.luz(R.parte); ver3d(); verLogo();
  if (antes === undefined || !esperaMonedas) contar(R.resta);
}

/* 3D: se carga cuando ya se ve la página; si el aparato no puede, queda el templo dibujado */
let tres = null;
const ver3d = () => { tres?.humor(R.parte); tres?.poner(R.meses.map(m => m.pagado / m.suma), R.total > 0 && !R.resta); };
async function cargar3d() {
  try {
    const foto = new Image(); foto.src = 'img/atardecer.jpg';
    const [{ crearTres }] = await Promise.all([import('./tres.js'), foto.decode(), document.fonts.ready]);
    tres = crearTres({ cielo: document.querySelector('.cielo'), templo: $('templo'), corona: document.querySelector('.corona'), mascota: $('masc'), foto, quieto }); if (R) { ver3d(); cara(); }
  } catch (e) { console.info('Sin 3D:', e.message); document.documentElement.classList.remove('con3d'); }
}
setTimeout(cargar3d, 250);

/* ───────── tu logo: se construye con lo pagado y va contigo a todas las pantallas ───────── */
const EXITO = '¡Enhorabuena! ¡Has joseado con éxito!', TITULO = EXITO.replace('! ', '!\n');
let insignia = null, logoEn = -1;
const huecos = () => [...document.querySelectorAll('.insig')], huecoLogo = () => huecos().find(e => e.closest('#ceremonia')?.hidden === false) || huecos().find(e => e.offsetParent && !e.closest('#ceremonia'));
const mudarLogo = () => { const h = huecoLogo(); if (h) insignia?.en(h.querySelector('.hueco')); };
function verLogo() {
  const p = R.total ? R.parte : 0, n = Math.min(R.resta ? 99 : 100, Math.floor(p * 100 + 1e-6)), hecho = R.total > 0 && !R.resta; if (p !== logoEn) { for (const h of document.querySelectorAll('.plano')) h.innerHTML = enPlano(p); insignia?.poner(p, logoEn < 0); logoEn = p; }
  for (const b of document.querySelectorAll('.logoT')) b.textContent = hecho ? EXITO : `Tu logo, al ${n} %`; for (const b of document.querySelectorAll('.logoS')) b.textContent = hecho ? 'Lo has construido tú, pago a pago' : R.total ? 'Cada pago le pone un trozo' : 'Se construye al pagar tus deudas';
  for (const h of huecos()) h.setAttribute('aria-label', hecho ? `Tu logo, terminado. ${EXITO}` : `Tu logo, construido al ${n} %`); document.body.classList.toggle('joseado', hecho); mudarLogo();
}
setTimeout(async () => { try { const foto = new Image(); foto.src = 'img/atardecer.jpg'; const [{ crearInsignia }] = await Promise.all([import('./logo3d.js'), foto.decode()]); insignia = crearInsignia({ foto, quieto }); if (R) { insignia.poner(Math.max(0, logoEn), true); mudarLogo(); } } catch (e) { console.info('Sin logo 3D:', e.message); document.documentElement.classList.remove('con-logo'); } }, 400);
document.addEventListener('click', e => { if (e.target.closest('.insig')) { insignia?.repite(); Son.persona(); navigator.vibrate?.(18); } });

/* cifra grande: cuenta hasta el valor nuevo */
let cifraVista = null, cuenta = 0, esperaMonedas = false;
function contar(hasta, ms = 900) {
  cancelAnimationFrame(cuenta);
  const de = cifraVista ?? R.total, t0 = performance.now(), pon = v => { cifraVista = v; $('queda').textContent = $('miniN').textContent = eur(v); };
  if (quieto || de === hasta || document.hidden) return pon(hasta);
  const paso = t => { const k = Math.min((t - t0) / ms, 1), e = 1 - (1 - k) ** 4; if (k < 1) { pon(Math.round(de + (hasta - de) * e)); cuenta = requestAnimationFrame(paso); } else pon(hasta); };
  pon(de); cuenta = requestAnimationFrame(paso);
}
function decir(t, mal = false) { const e = $('estado'); e.hidden = false; e.textContent = t; e.classList.toggle('mal', mal); }

/* ───────── pagar ───────── */
const FRASES = () => [`Bien hecho${pablo}`, `Uno menos${pablo}`, `Así se hace${pablo}`, 'Palabra cumplida', `Grande${pablo}`, 'Yo trabajo, yo consigo', 'Un paso más cerca', `Eso es${pablo}`, 'Pesa menos, ¿verdad?', `Vas en serio${pablo}`];
let bolsa = [];
const frase = () => { if (!bolsa.length) bolsa = FRASES().slice(1).sort(() => Math.random() - .5); return bolsa.pop(); };
let primera = true, ultimaK = '', ultimaT = 0;

const destino = () => { const b = ($('mini').classList.contains('ve') ? $('miniN') : $('barra')).getBoundingClientRect(), m = $('mini').classList.contains('ve'); return { x: m ? b.left + b.width / 2 : b.left + Math.max(b.width * R.parte, 6), y: b.top + b.height / 2 }; };

/** lo que hay ahora en cada ruta, para poder volver atrás */
const inversa = u => Object.fromEntries(Object.keys(u).map(k => [k, structuredClone(k.split('/').reduce((o, x) => o?.[x], V) ?? null)]));
/** el pago tal como está guardado, con su cuenta, para poder devolverlo */
const crudo = k => structuredClone(V.pagos?.[k] ?? { pagado: true });
function alternarPago(k, origen) {
  const [, id, mes] = k.match(/^(.*)--(\d+)$/), d = L.deudas.find(x => x.id === id); if (!d || enCeremonia) return;
  const importe = d.cuotas[mes - 1], previo = L.pagos[k];
  if (k === ultimaK && Date.now() - ultimaT < 600) return;       // doble toque sin querer
  ultimaK = k; ultimaT = Date.now();
  if (previo) {
    const valor = crudo(k);
    nube.escribir({ ['pagos/' + k]: null }); navigator.vibrate?.(8);
    placa(`${d.nombre} vuelve a estar pendiente`, `${eur(importe)}. Te quedan ${eur(R.resta)}`, () => nube.escribir({ ['pagos/' + k]: valor }), true);
    return;
  }
  const caja = origen.querySelector('.caja').getBoundingClientRect(), x = caja.left + caja.width / 2, y = caja.top + caja.height / 2;
  const mesA = R.meses.find(m => m.mes === +mes), eraMes = mesA.listo;
  // ¿qué se cierra con este pago?
  const cierraPer = d.cuotas.every((c, i) => !cent(c) || i + 1 === +mes || L.pagos[clave(id, i + 1)]);
  const cierraMes = !eraMes && mesA.lineas.every(l => l.pago || l.k === k), cierraTodo = cent(R.resta) === cent(importe);
  const gorda = cierraTodo || cierraMes || cierraPer;
  enCeremonia = gorda;
  const deshacer = () => nube.escribir({ ['pagos/' + k]: null });

  esperaMonedas = !quieto;
  nube.escribir({ ['pagos/' + k]: { pagado: true, fecha: P.fechaLocal(), creado: Date.now(), ...(banca.cuentaPagos() && { cuenta: banca.cuentaPagos(), ...banca.enCuentaPago(d, mes - 1) }) } });
  document.querySelectorAll('.lin').forEach(el => { if (el.dataset.k === k) el.classList.add('recien'); });
  navigator.vibrate?.(gorda ? [20, 40, 30, 40, 60] : [14, 30, 22]);
  Son.pago(); escena.pulso(1); tres?.pago(gorda);
  const resta = R.resta;
  if (!quieto) {
    fiesta.chispas(x, y, 46);
    let falta = Math.min(18, 6 + Math.round(importe / 60)); const n = falta, soltar = setTimeout(() => { esperaMonedas = false; contar(R.resta); }, 2600);
    fiesta.monedas(x, y, destino, n, i => {
      if (i === 0) { esperaMonedas = false; clearTimeout(soltar); contar(R.resta, 250 + n * 55); }
      if (i % 2 === 0) Son.moneda(i); $('queda').classList.remove('late'); void $('queda').offsetWidth; $('queda').classList.add('late');
    });
  }
  if (!gorda) { placa(primera ? FRASES()[0] : frase(), `${eur(importe)} menos a ${d.nombre}. Te quedan ${eur(resta)}`, deshacer, false, true); remojoDice(alPagar(R.parte)); primera = false; return; }

  const total = P.resumir(L).personas.find(p => p.id === id).total;
  const c = cierraTodo ? { tipo: 'final', n: eur(0), t: TITULO, p: `Eres libre${pablo}. ${eur(R.total)} pagados con tu trabajo.${mia ? ' Gracias, Dios, por tanto.' : ''}`, b: 'A la piscina' }
    : cierraMes ? { tipo: 'mes', n: eur(mesA.suma), t: `${cap(nomMes(mesA))}, cumplido`, p: `Bien hecho${pablo}.${cierraPer ? ` Y ${d.nombre}, saldado.` : ''} Te quedan ${eur(resta)}.`, b: 'Seguir' }
    : { tipo: 'persona', n: eur(total), t: `${d.nombre}, saldado`, p: `Una deuda menos para siempre. Bien hecho${pablo}. Te quedan ${eur(resta)}.`, b: 'Seguir' };
  setTimeout(() => ceremonia(c, deshacer), quieto ? 0 : 1150);
}

/* mensaje de abajo */
let tPlaca = 0, alDeshacer = null;
function placa(t, s, deshacer, sobria = false, conCara = false) {
  const el = $('placa'); clearTimeout(tPlaca); el.classList.remove('ve'); void el.offsetWidth;
  $('plT').textContent = t; $('plS').textContent = s; $('plD').hidden = !deshacer; alDeshacer = deshacer;
  el.classList.toggle('sobria', sobria); $('plC').hidden = !conCara; el.classList.add('ve'); tPlaca = setTimeout(() => el.classList.remove('ve'), deshacer ? 5200 : 3400);
}
$('plD').onclick = () => { $('placa').classList.remove('ve'); alDeshacer?.(); alDeshacer = null; };

/* ceremonia */
let cierra = null;
function laurel() {
  let s = '';
  for (const lado of [-1, 1]) for (let i = 0; i < 13; i++) {
    const a = (164 - i * 11.6) * Math.PI / 180, r = 92, x = lado * Math.sin(a) * r, y = -Math.cos(a) * r, g = Math.atan2(y, x) * 180 / Math.PI - lado * 90, t = 1 - i * .035;
    for (const [dr, gi] of [[7, lado * 32], [-7, -lado * 32]]) s += `<g transform="translate(${(x * (1 + dr / r)).toFixed(1)} ${(y * (1 + dr / r)).toFixed(1)}) rotate(${(g + gi).toFixed(1)}) scale(${t.toFixed(2)})"><path class="h" style="--i:${i}" d="M0 0Q12-9 26 0 12 9 0 0Z" fill="${dr > 0 ? '#ffdc8f' : '#c98f38'}"/></g>`;
  }
  return s;
}
function ceremonia(c, deshacer) {
  $('cerN').textContent = c.n; $('cerT').textContent = c.t; $('cerP').textContent = c.p; $('cerOk').textContent = c.b; $('laurel').innerHTML = laurel();
  enCeremonia = true; $('ceremonia').hidden = false; $('ceremonia').classList.toggle('exito', c.tipo === 'final'); $('ceremonia').classList.toggle('sinlogo', !!c.banca); mudarLogo(); tres?.medalla(c.n); if (c.tipo === 'final') setTimeout(() => $('ceremonia').hidden || Son.voz([WOW]), quieto ? 0 : 500); $('placa').classList.remove('ve');
  for (const x of document.querySelectorAll('header.cielo,main,footer,#barraTabs')) x.inert = true;
  document.documentElement.style.overflow = 'hidden'; $('cerOk').focus({ preventScroll: true });
  const X = innerWidth / 2, Y = innerHeight * .36;
  if (!quieto) setTimeout(() => { if ($('ceremonia').hidden) return; fiesta.chispas(X, Y, c.tipo === 'persona' ? 90 : 140, 1.7); if (c.tipo !== 'persona') fiesta.lluvia(c.tipo === 'final' ? 7 : 2.2); if (c.tipo === 'final') fiesta.fuegos(8); }, 320);
  ({ persona: Son.persona, mes: Son.mes, final: Son.final })[c.tipo]();
  cierra = () => {
    cierra = null; Son.callar(); tres?.recoger(); $('ceremonia').hidden = true; mudarLogo(); enCeremonia = false; document.documentElement.style.overflow = '';
    for (const x of document.querySelectorAll('header.cielo,main,footer,#barraTabs')) x.inert = false;
    pintar(); if (c.tipo === 'mes' && !c.banca && R.proximo) { irAMes(R.proximo.mes); $('pista').scrollIntoView({ block: 'start', behavior: quieto ? 'instant' : 'smooth' }); }
    if (c.tipo === 'final') { scrollTo({ top: 0 }); irPiscina(); }
    if (!c.banca) placa('Guardado', `Te quedan ${eur(R.resta)}`, deshacer, true);
  };
}
$('cerOk').onclick = () => cierra?.();
addEventListener('keydown', e => { if (e.key === 'Escape') cierra?.(); if (e.key === 'Tab' && cierra) { e.preventDefault(); $('cerOk').focus(); } });

/* ───────── Don Remojo: siempre está, y su humor es lo que llevas pagado ───────── */
const recuerda = (k, v) => { if (!muestra) try { localStorage.setItem(k, v); } catch { /* da igual */ } }, recordado = k => { try { return muestra ? null : localStorage.getItem(k); } catch { return null; } };
let suCara = -1, suFrase = '', vistas = [], ultimaVez = 0;
function cara() { // sus retratos ya van hechos: salen aunque el aparato no pueda con el 3D
  const n = R.parte >= 1 ? 4 : R.parte >= .55 ? 3 : R.parte >= .25 ? 2 : R.parte >= .05 ? 1 : 0; if (n === suCara) return; suCara = n;
  $('masc').style.setProperty('--el', `url("img/remojo-${n}.webp")`); for (const i of document.querySelectorAll('img.cara')) { i.src = `img/cara-${n}.webp`; i.hidden = false; }
}
function situacion() {
  const p = R.proximo, k = 'libreta_visto_' + (claveActual || '').slice(0, 6), [n0, e0] = (recordado(k) ?? 'x').split('|').map(Number), n = Object.keys(L.pagos).length, dif = n0 >= 0 && n > n0 ? cent(R.pagado) - cent(P.convertir(e0 || 0, 'EUR')) : 0; recuerda(k, `${n}|${P.convertir(R.pagado, P.moneda(), 'EUR')}`);
  return { parte: R.parte, total: R.total, resta: eur(R.resta), desdeAntes: dif > 100 ? eur(dif / 100) : null, fin: R.fin && R.resta ? P.fTxt(R.fin) : null, proximo: p?.fecha ? { importe: eur(p.resta), dias: P.diasHasta(p.fecha), tarde: p.tarde } : null };
}
function remojoDice(txt, conVoz = false) {
  suFrase = txt ?? eligeFrase(frases(situacion()), vistas); vistas = [suFrase, ...vistas].slice(0, 6); for (const b of document.querySelectorAll('.suya')) { b.textContent = suFrase; b.classList.remove('nueva'); void b.offsetWidth; b.classList.add('nueva'); }
  tres?.hablar(.7 + suFrase.length * .05); ultimaVez = Date.now(); if (conVoz) Son.voz([grabacion(suFrase), ...(R.total && !R.resta ? [RISA] : [])], s => tres?.hablar(s));
}
for (const b of document.querySelectorAll('[data-remojo]')) b.addEventListener('click', () => remojoDice(null, true));

/* ───────── su piscina ───────── */
const DICE = ['¡Enhorabuena! ¡Has joseado con éxito!', 'Bien hecho, chaval', 'Lo que pagabas, ahora es tuyo', 'El agua está a 38 grados. Te lo has ganado', '¡Otra! Mira esta'];
let pisc = null, dice = 0, calla = 0, sinAgua = null, yaVoy = false;
function bocadillo(t, seg = 0) {
  const b = $('boc'); clearTimeout(calla); b.classList.remove('ve'); void b.offsetWidth; b.textContent = t; const c = () => { if (!pisc) return; const p = pisc.boca(), an = b.offsetWidth / 2 + 12; b.style.left = Math.max(an, Math.min(innerWidth - an, p.x)) + 'px'; const bajo = innerHeight > innerWidth; b.classList.toggle('bajo', bajo); b.style.top = (bajo ? Math.min(p.bajo, $('piscX').getBoundingClientRect().top - b.offsetHeight - 12) : Math.max(b.offsetHeight + 80, p.y)) + 'px'; }; c(); b.classList.add('ve');
  clearInterval(bocadillo.i); bocadillo.i = setInterval(c, 60); calla = setTimeout(() => { b.classList.remove('ve'); clearInterval(bocadillo.i); }, seg || 3600 + t.length * 35);
}
function habla() {
  const llena = !R.resta && R.total > 0, t = llena ? DICE[dice++ % DICE.length] : eligeFrase(frases(situacion()), vistas); vistas = [t, ...vistas].slice(0, 6); bocadillo(t); pisc.hablar(.7 + t.length * .055); Son.voz([grabacion(t)], s => pisc?.hablar(s)); navigator.vibrate?.([14, 30, 22]);
}
async function irPiscina() {
  if (pisc || yaVoy) return; yaVoy = true; const alto = scrollY, llena = R.total > 0 && !R.resta; dice = 0; if (Son.despierta() && llena) for (const v of [RISA, WOW, grabacion(EXITO)]) Son.cinta(v).catch(() => {});         // el iPhone solo deja hablar si empieza en un toque
  const caja = $('pisc'), relojes = []; caja.hidden = false; document.body.classList.add('en-piscina'); caja.classList.toggle('exito', llena); $('piscT').textContent = llena ? TITULO : `Piscina al ${Math.floor(R.parte * 100)} %`; $('piscP').textContent = llena ? `Eres libre${pablo}. Toca a Don Remojo y se tira otra vez` : 'Cada pago echa agua. Cada sexta parte abre un chorro'; $('piscX').focus({ preventScroll: true });
  $('piscX').onclick = () => { relojes.forEach(clearTimeout); clearTimeout(calla); clearInterval(bocadillo.i); Son.callar(); sinAgua?.(); sinAgua = null; pisc?.cerrar(); pisc = null; yaVoy = false; fiesta.parar(); $('boc').classList.remove('ve'); caja.hidden = true; document.body.classList.remove('en-piscina'); scrollTo({ top: alto, behavior: 'instant' }); pintar(); remojoDice(); };
  try {
    const foto = new Image(); foto.src = 'img/atardecer.jpg'; const [{ abrirPiscina }] = await Promise.all([import('./piscina.js'), foto.decode()]); if (caja.hidden) return;
    const reir = () => { Son.chapuzon(); setTimeout(() => { if (!pisc) return; Son.voz([RISA], s => pisc?.hablar(s)); bocadillo('¡JA, JA, JA, JA, JA!', 2600); }, 420); navigator.vibrate?.([30, 60, 20, 60, 20, 60, 20]); if (!quieto) escena.pulso(1); };
    pisc = abrirPiscina({ caja, foto, quieto, nivel: R.total ? R.parte : 1, logo: R.total ? R.parte : 0, alTocarCoco: () => { if (llena && !quieto && dice++ % 2 === 0) pisc.zambullir(); else habla(); }, alReir: reir }); if (R.parte > .15) sinAgua = Son.agua();
    if (llena && !quieto) { fiesta.fuegos(4); fiesta.lluvia(2); } if (llena) relojes.push(setTimeout(() => { if (!pisc) return; dice = 1; pisc.logra(); bocadillo(EXITO, 5200); Son.voz([grabacion(EXITO)], s => pisc?.hablar(s), WOW); navigator.vibrate?.([40, 40, 40, 40, 120]); if (!quieto) { fiesta.fuegos(5); fiesta.chispas(innerWidth / 2, innerHeight * .3, 140, 1.7); } }, quieto ? 100 : 1700));
    else relojes.push(setTimeout(() => pisc && habla(), quieto ? 100 : 1900)); if (llena && !quieto) relojes.push(setTimeout(() => pisc?.zambullir(), 9000));
  } catch (e) { console.info('Sin piscina 3D:', e.message); $('piscT').textContent = llena ? TITULO : 'Este aparato no puede mostrar la piscina'; }
}
addEventListener('keydown', e => { if (e.key === 'Escape' && !$('pisc').hidden) $('piscX').click(); });
for (const b of document.querySelectorAll('[data-piscina]')) b.onclick = () => irPiscina();

/* ───────── moverse por los meses ───────── */
function marcarMes(mes) {
  mesVisto = mes;
  for (const c of $('templo').querySelectorAll('.col')) c.setAttribute('aria-current', +c.dataset.mes === mes);
}
function irAMes(mes, suave = true) {
  const t = $('pista').querySelector(`[data-mes="${mes}"]`); if (!t) return;
  saltando = Date.now() + (suave ? 700 : 100); marcarMes(mes);
  $('pista').scrollTo({ left: t.offsetLeft - $('pista').firstChild.offsetLeft, behavior: suave && !quieto ? 'smooth' : 'instant' });
  const c = $('templo').querySelector(`[data-mes="${mes}"]`), z = $('templo'); z.scrollTo({ left: c.offsetLeft - z.clientWidth / 2 + c.offsetWidth / 2, behavior: 'smooth' });
}
let saltando = 0;
$('templo').onclick = e => { const c = e.target.closest('.col'); if (c) irAMes(+c.dataset.mes); };
$('pista').addEventListener('scroll', () => {
  if (Date.now() < saltando) return;
  const p = $('pista'), tope = p.scrollLeft + p.clientWidth >= p.scrollWidth - 4, ms = [...p.children], x0 = ms[0]?.offsetLeft;
  const visto = p.scrollLeft < 4 ? ms[0] : tope && ms.length ? ms[ms.length - 1] : ms.reduce((a, b) => Math.abs(b.offsetLeft - x0 - p.scrollLeft) < Math.abs(a.offsetLeft - x0 - p.scrollLeft) ? b : a, ms[0]);
  if (visto && +visto.dataset.mes !== mesVisto) marcarMes(+visto.dataset.mes);
}, { passive: true });
new IntersectionObserver(([e]) => $('mini').classList.toggle('ve', !e.isIntersecting && !$('app').hidden && document.body.dataset.vista === 'deudas')).observe($('barra'));

/* ───────── tocar filas ───────── */
document.querySelector('main').addEventListener('click', e => {
  const li = e.target.closest('.lin');
  if (li) return e.target.closest('.imp') ? dlgImporte(li.dataset.k) : e.target.closest('.marca') && alternarPago(li.dataset.k, li);
  const per = e.target.closest('.per'); if (per) return dlgDeuda(per.dataset.id);
  const a = e.target.closest('[data-abre]')?.dataset.abre;
  if (a === 'deuda') dlgDeuda(); if (a === 'plan') dlgPlan(); if (a === 'fechas') dlgFechas();
});
for (const d of document.querySelectorAll('dialog')) d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-cierra]')) d.close(); });
const conBoton = (b, fn) => $(b).addEventListener('click', e => { e.preventDefault(); if (fn() !== false) e.target.closest('dialog').close(); });
const falla = (id, t, campo) => { $(id).textContent = t; campo?.setAttribute('aria-invalid', 'true'); campo?.focus(); return false; };
const limpia = (...ids) => { ids.forEach(i => { $(i).textContent = ''; }); document.querySelectorAll('[aria-invalid]').forEach(x => x.removeAttribute('aria-invalid')); };
/** cuotas nuevas + limpieza de pagos que se quedan sin cuota */
const updCuotas = (d, cuotas) => {
  const u = { [`deudas/${d.id}/cuotas`]: P.recortar(cuotas) };
  for (const k of Object.keys(L.pagos)) { const m = k.match(/^(.*)--(\d+)$/); if (m && m[1] === d.id && !cent(cuotas[m[2] - 1] || 0)) u['pagos/' + k] = null; }
  return u;
};

let impK = null;
function dlgImporte(k) {
  const [, id, mes] = k.match(/^(.*)--(\d+)$/), d = L.deudas.find(x => x.id === id), m = R.meses.find(x => x.mes === +mes); if (!d) return;
  impK = [id, +mes]; limpia('impE'); $('impT').textContent = `${d.nombre}, ${nomMes(m)}`; ponMonto($('impV'), d.nat[mes - 1], d.mon, true);
  $('dlgImporte').showModal(); $('impV').select();
}
conBoton('impOk', () => {
  limpia('impE'); const v = P.leerImporte($('impV').value), d = L.deudas.find(x => x.id === impK[0]); if (!d) return;
  if (!(v >= 0)) return falla('impE', 'Escribe un número, por ejemplo 97,50.', $('impV'));
  const c = d.nat.slice(), antes = c[impK[1] - 1]; if (cent(v) === cent(antes)) return; c[impK[1] - 1] = v;
  if (!P.recortar(c).length) return falla('impE', 'Es su única cuota. Para quitarla, borra la deuda en «Por persona».', $('impV'));
  const u = updCuotas(d, c), vuelta = inversa(u); nube.escribir(u); placa('Importe cambiado', `${d.nombre}: de ${P.en(antes, d.mon)} a ${P.en(v, d.mon)}`, () => nube.escribir(vuelta), true);
});

/* deuda: cuánto y en cuántos meses; las cuotas salen solas y, si quieres, se retocan a mano */
let deuId = null, deuSeguro = false, deuN = 6, deuAj = null;
const pagada = i => !!(deuId && L.pagos[clave(deuId, i + 1)]);
const etiqueta = i => { const f = P.fechaMes(deuAj, i + 1); return `${cap(P.MESES[f.getMonth()].slice(0, 3))} ${f.getFullYear()}`; };
const casilla = (c, i) => `<label class="${pagada(i) ? 'pagada' : ''}">${etiqueta(i)}<input type="text" inputmode="decimal" autocomplete="off"${pagada(i) ? ' aria-description="Pagado"' : ''} value="${c ? num(c) : ''}" placeholder="0"></label>`;
function dlgDeuda(id = null) {
  const d = L.deudas.find(x => x.id === id), hoy = P.fechaLocal(); deuId = d?.id ?? null; deuSeguro = false; limpia('deuE');
  deuAj = L.ajustes ?? { inicio: hoy.slice(0, 7), dia: 1 }; $('deuDL').hidden = !!L.ajustes; $('deuD').value = 1;
  $('deuT').textContent = d ? d.nombre : 'Añadir una deuda'; $('deuN').value = d?.nombre ?? ''; $('deuB').hidden = !d; $('deuB').textContent = 'Borrar deuda'; $('deuMano').open = false;
  const c = d ? d.nat.slice() : [], libres = c.map((x, i) => cent(x) && !pagada(i) ? i : -1).filter(i => i >= 0); let k0 = 0; while (P.fechaLocal(P.fechaMes(deuAj, k0 + 1)) < hoy) k0++;
  if (!d && R?.proximo && R.proximo.mes - 1 > k0) k0 = R.proximo.mes - 1;             // si el plan empieza en febrero, la deuda nueva también
  const ini = libres[0] ?? k0, desde = Math.min(ini, k0); $('deuI').innerHTML = Array.from({ length: 24 }, (_, i) => desde + i).filter(i => !pagada(i)).map(i => `<option value="${i}">${etiqueta(i)}</option>`).join(''); $('deuI').value = ini;
  deuN = libres.length || 6; $('deuXT').textContent = d ? 'Lo que queda por pagar' : '¿Cuánto debes?'; ponMonto($('deuX'), libres.reduce((s, i) => s + cent(c[i]), 0) / 100 || null, d?.mon, !!d);
  $('deuC').innerHTML = c.map(casilla).join(''); verDeuda(); $('dlgDeuda').showModal(); $('dlgDeuda').scrollTop = 0; if (d) $('deuT').focus(); else $('deuN').focus();
}
const leerCuotas = () => [...$('deuC').querySelectorAll('input')].map(i => i.value.trim() ? P.leerImporte(i.value) : 0);
function verDeuda() {
  $('deuNum').textContent = deuN === 1 ? '1 mes' : `${deuN} meses`; $('deuMenos').disabled = deuN <= 1; $('deuMasM').disabled = deuN >= 120;
  for (const b of $('deuR').children) b.setAttribute('aria-pressed', +b.dataset.n === deuN);
  const c = leerCuotas(), l = c.map((x, i) => [x, i]).filter(([x, i]) => x && !pagada(i)), mon = divisaDe($('deuX')); if (c.some(Number.isNaN) || !l.length) { $('deuS').innerHTML = ''; return; }
  const a = etiqueta(l[0][1]), b = etiqueta(l.at(-1)[1]), v = l.map(x => cent(x[0])), igual = Math.max(...v) - Math.min(...v) <= 100;
  $('deuS').innerHTML = `<b>${igual ? `${l.length === 1 ? '1 cuota' : `${l.length} cuotas`} de ${v.every(x => x === v[0]) ? '' : 'unos '}${P.en(v.every(x => x === v[0]) ? v[0] / 100 : Math.round(v.reduce((x, y) => x + y) / v.length / 100) || v[0] / 100, mon)}` : `${l.length} cuotas, ${P.en(v.reduce((x, y) => x + y) / 100, mon)} en total`}</b><span>${l.length === 1 ? cap(a) : `De ${a.toLowerCase()} a ${b.toLowerCase()}`}${mon !== P.moneda() ? `. Son ${eur(P.convertir(v.reduce((x, y) => x + y) / 100, mon))}` : ''}</span>`;
}
/** rehace las cuotas pendientes: el total, en deuN meses, saltándose lo ya pagado */
function repartirDeuda() {
  const t = $('deuX').value.trim() ? P.leerImporte($('deuX').value) : 0, viejas = leerCuotas().map((x, i) => pagada(i) ? x : 0); limpia('deuE');
  if (t > 0) { let k = +$('deuI').value; for (const x of P.enPartes(t, deuN)) { while (pagada(k)) k++; while (viejas.length <= k) viejas.push(0); viejas[k++] = x; } }
  $('deuC').innerHTML = P.recortar(viejas).map(casilla).join(''); verDeuda();
}
const meses = n => { deuN = Math.min(120, Math.max(1, n)); repartirDeuda(); };
$('deuMenos').onclick = () => meses(deuN - 1); $('deuMasM').onclick = () => meses(deuN + 1); $('deuR').onclick = e => { const n = e.target.closest('[data-n]')?.dataset.n; if (n) meses(+n); };
$('deuX').addEventListener('input', repartirDeuda); $('deuI').addEventListener('change', repartirDeuda);
$('deuD').addEventListener('input', () => { deuAj = { ...deuAj, dia: Math.min(31, Math.max(1, Math.round(+$('deuD').value) || 1)) }; });
$('deuC').addEventListener('input', () => { const c = leerCuotas(); if (!c.some(Number.isNaN)) { const l = c.filter((x, i) => x && !pagada(i)); $('deuX').value = l.length ? num(l.reduce((s, x) => s + cent(x), 0) / 100) : ''; deuN = l.length || deuN; } verDeuda(); });
$('deuMas').onclick = () => { const n = $('deuC').children.length; $('deuC').insertAdjacentHTML('beforeend', casilla(0, n)); $('deuC').lastChild.querySelector('input').focus(); };
conBoton('deuOk', () => {
  limpia('deuE'); const nombre = $('deuN').value.trim(), c = leerCuotas(), mala = c.findIndex(Number.isNaN), mon = divisaDe($('deuX'));
  if (!nombre) return falla('deuE', 'Pon a quién se lo debes, o qué es.', $('deuN'));
  if (mala >= 0) { $('deuMano').open = true; return falla('deuE', 'Hay un importe que no se entiende. Usa números, por ejemplo 97,50.', $('deuC').querySelectorAll('input')[mala]); }
  if (!P.recortar(c).length) return falla('deuE', 'Escribe cuánto debes, por ejemplo 600.', $('deuX'));
  const d = L.deudas.find(x => x.id === deuId), u = {}; let id = d?.id;
  if (d) Object.assign(u, { [`deudas/${id}/nombre`]: nombre, ...updCuotas(d, c) });
  else { let n = 2; const b = id = P.idDe(nombre); while (L.deudas.some(x => x.id === id)) id = `${b}-${n++}`; u['deudas/' + id] = conDivisa({ nombre, cuotas: P.recortar(c), orden: Math.max(0, ...L.deudas.map(x => x.orden)) + 1 }, mon); if (!L.ajustes) u.ajustes = deuAj; }
  const vuelta = inversa(u); nube.escribir(u); if (!d) ver('deudas');
  placa('Deuda guardada', `${nombre}. ${$('deuS').querySelector('b')?.textContent ?? ''}`, () => nube.escribir(vuelta), true);
});
$('deuB').onclick = () => {
  const d = L.deudas.find(x => x.id === deuId); if (!d) return;
  if (!deuSeguro) { deuSeguro = true; $('deuB').textContent = '¿Seguro? Borrar'; return; }
  const u = { ['deudas/' + d.id]: null }; for (const k of Object.keys(L.pagos)) if (k.replace(/--\d+$/, '') === d.id) u['pagos/' + k] = null;
  const v = inversa(u); nube.escribir(u); $('dlgDeuda').close(); placa('Deuda borrada', d.nombre, () => nube.escribir(v), true);
};

let plan = null;
function dlgPlan() {
  const px = R.proximo; if (!px) return placa('No hay nada que mover', 'Ya está todo pagado', null, true);
  limpia('plaE'); const max = Math.ceil(px.resta / 10) * 10;
  $('plaQ').textContent = px.fecha ? `¿Cuánto puedes pagar el ${P.fTxt(px.fecha, false)}?` : '¿Cuánto puedes pagar este mes?';
  $('plaR').max = max; $('plaR').value = Math.round(max / 20) * 10; ponMonto($('plaC'), Math.max(...R.meses.map(m => m.suma)), P.moneda(), true); calcula(); $('dlgPlan').showModal();
}
function calcula() {
  limpia('plaE'); plan = null; const px = R.proximo, puedo = Math.min(+$('plaR').value, px.resta), tope = P.leerImporte($('plaC').value);
  $('plaV').textContent = eur(puedo); $('plaR').setAttribute('aria-valuetext', eur(puedo));
  if (!(tope > 0) || tope < R.resta / 600) { $('plaS').textContent = ''; return falla2('Pon un máximo más alto.'); }
  const cuotas = P.reajustar(L, px.mes, puedo, tope), r = P.resumir({ ...L, deudas: L.deudas.map(d => ({ ...d, cuotas: cuotas[d.id] })) });
  plan = cuotas; const alto = Math.max(...r.meses.map(m => m.suma));
  $('plaB').innerHTML = r.meses.map(m => `<i class="${m.mes > R.meses[R.meses.length - 1].mes ? 'nuevo' : ''}" style="height:${m.suma / alto * 100}%"></i>`).join('');
  const mas = r.meses[r.meses.length - 1].mes - R.meses[R.meses.length - 1].mes;
  $('plaS').textContent = `${puedo ? '' : 'Todo se corre un mes. '}${r.fin ? `Serás libre el ${P.fTxt(r.fin)}` : 'Plan recalculado'}${mas > 0 ? `, ${mas === 1 ? 'un mes' : mas + ' meses'} después` : ', igual que ahora'}. Debes lo mismo: ${eur(r.resta)}.`;
}
const falla2 = t => { $('plaE').textContent = t; $('plaB').innerHTML = ''; };
$('plaR').oninput = calcula; $('plaC').oninput = calcula;
conBoton('plaOk', () => {
  if (!plan) return false; const u = {};
  for (const d of L.deudas) { const n = P.aNativa(d, plan[d.id]); if (JSON.stringify(n) !== JSON.stringify(d.nat)) u[`deudas/${d.id}/cuotas`] = n; }
  if (!Object.keys(u).length) return; const v = inversa(u); mesVisto = null; nube.escribir(u);
  placa('Plan reajustado', $('libre').textContent, () => { mesVisto = null; nube.escribir(v); }, true);
});

$('fecM').innerHTML = P.MESES.map((m, i) => `<option value="${i + 1}">${cap(m)}</option>`).join('');
function dlgFechas() {
  const a = L.ajustes ?? { inicio: P.fechaLocal().slice(0, 7), dia: 6 }, [y, m] = a.inicio.split('-').map(Number), y0 = Math.min(y, new Date().getFullYear());
  $('fecA').innerHTML = Array.from({ length: Math.max(6, y - y0 + 3) }, (_, i) => `<option>${y0 + i}</option>`).join('');
  $('fecM').value = m; $('fecA').value = y; $('fecD').value = a.dia; vistaFechas(); $('dlgFechas').showModal();
}
const leerFechas = () => ({ inicio: `${$('fecA').value}-${String($('fecM').value).padStart(2, '0')}`, dia: Math.min(31, Math.max(1, Math.round(+$('fecD').value) || 1)) });
const vistaFechas = () => { const r = P.resumir({ ...L, ajustes: leerFechas() }); $('fecS').textContent = r.fin ? `Del ${P.fTxt(r.meses[0].fecha)} al ${P.fTxt(r.fin)}.` : ''; };
for (const i of ['fecM', 'fecA', 'fecD']) $(i).addEventListener('input', vistaFechas);
conBoton('fecOk', () => { const v = L.ajustes, n = leerFechas(); nube.escribir({ ajustes: n }); placa('Fechas guardadas', `El día ${n.dia} de cada mes`, v && (() => nube.escribir({ ajustes: v })), true); });

/* ───────── ajustes sueltos ───────── */
$('ics').onclick = () => {
  if (!R.proximo?.fecha) return placa('No hay pagos con fecha', 'Nada que añadir', null, true);
  const u = URL.createObjectURL(new Blob([P.calendario(R)], { type: 'text/calendar;charset=utf-8' })), a = document.createElement('a');
  a.href = u; a.download = 'mis-pagos.ics'; a.click(); setTimeout(() => URL.revokeObjectURL(u), 6e4);
  placa('Calendario listo', 'Abre el archivo para añadir los avisos', null, true);
};
const miEnlace = () => location.origin + location.pathname + '#k=' + claveActual;
$('copiar').onclick = async () => {
  if (esDemo) return placa('Esto es una demostración', 'Tu enlace está en tu libreta', null, true);
  const u = miEnlace();
  try { await navigator.clipboard.writeText(u); placa('Enlace copiado', 'Mándatelo a ti mismo y guárdalo', null, true); } catch { prompt('Copia tu enlace:', u); }
};
const verSonido = () => { $('sonido').setAttribute('aria-pressed', Son.activo); $('sonidoT').textContent = Son.activo ? 'Activado. Toca para silenciar' : 'Silenciado. Toca para activar'; };
$('sonido').onclick = () => { if (Son.alternar()) Son.pago(); verSonido(); }; verSonido();
if ($('demo')) $('demo').onclick = () => { location.hash = esDemo ? guardada() ? 'k=' + guardada() : '' : 'demo'; };

$('vacila')?.addEventListener('click', async () => {
  const u = new URL('demo/', location.origin + location.pathname).href, d = { title: 'Libreta', text: 'Mira esta app de finanzas', url: u };
  try { if (navigator.share && matchMedia('(pointer:coarse)').matches) return void await navigator.share(d); await navigator.clipboard.writeText(u); placa('Enlace de muestra copiado', 'Lleva datos inventados, nada tuyo', null, true); } catch (e) { if (e.name !== 'AbortError') prompt('Copia el enlace:', u); }
});

/* ───────── pestañas ───────── */
const TIT = { inicio: 'Mi banca', deudas: 'Mis deudas' }, alturas = {};
function ver(v, sinSubir) {
  const de = document.body.dataset.vista; if (de && de !== v) fiesta.parar(); if (de) alturas[de] = scrollY; document.body.dataset.vista = v;
  for (const s of document.querySelectorAll('[data-v]')) s.hidden = !s.dataset.v.split(' ').includes(v);
  for (const b of $('barraTabs').querySelectorAll('[data-tab]')) b.dataset.tab === v ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current');
  if (TIT[v]) $('titulo').textContent = TIT[v]; $('mini').classList.remove('ve');
  if (!sinSubir) scrollTo({ top: de === v ? 0 : alturas[v] || 0, behavior: de === v && !quieto ? 'smooth' : 'instant' });
  if (R) { mudarLogo(); banca.entra(v); if (v === 'deudas') { ver3d(); irAMes(mesVisto ?? R.proximo?.mes ?? R.meses[0]?.mes, false); } }
}
$('barraTabs').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.tab) ver(b.dataset.tab); else banca.abrirMov(); });
function celebra(importe, sonar = true) {
  if (sonar) Son.pago(); escena.pulso(1); tres?.pago(false); navigator.vibrate?.([14, 30, 22]); if (quieto || !(importe > 0)) return;
  const b = $('barraTabs').querySelector('.mas-b').getBoundingClientRect(), d = () => { const q = banca.destino(); return q.width ? { x: q.left + q.width / 2, y: Math.max(q.top + q.height / 2, 20) } : { x: innerWidth / 2, y: innerHeight * .3 }; };
  fiesta.chispas(b.left + b.width / 2, b.top, 26); fiesta.monedas(b.left + b.width / 2, b.top, d, Math.min(20, 6 + Math.round(importe / 60)), i => { if (i % 2 === 0) Son.moneda(i); });
}
const banca = crearBanca({ escribir: u => nube.escribir(u), placa, ceremonia: c => setTimeout(() => ceremonia(c), quieto ? 0 : 900), celebra, muestra, deuda: () => { ver('deudas'); dlgDeuda(); }, sonar: s => Son[s]?.(), ver, quieto });
function discreto(v) { P.ocultar(v); $('placa').classList.remove('ve'); if (!muestra) try { localStorage.setItem('libreta_discreto', v ? 'si' : 'no'); } catch { /* da igual */ } $('ojo').setAttribute('aria-pressed', v); $('ojo').setAttribute('aria-label', v ? 'Mostrar las cifras' : 'Ocultar las cifras'); document.body.classList.toggle('discreto', v); if (R) { remojoDice(); pintar(); banca.pintar(V); } }
$('ojo').onclick = () => discreto($('ojo').getAttribute('aria-pressed') !== 'true');
if (!muestra) try { if (localStorage.getItem('libreta_discreto') === 'si') discreto(true); } catch { /* da igual */ }
ver('inicio');
cambioDelDia(() => { if (R) { L = P.normalizar(V); firma = ' '; cifraVista = null; pintar(); banca.pintar(V); } });

/* ───────── abrir ───────── */
const guardada = () => { try { return localStorage.getItem('libreta_k'); } catch { return null; } };
const deEnlace = t => t.match(/(?:^|k=)([A-Za-z0-9]{24,64})(?:$|[^A-Za-z0-9])/)?.[1] ?? null;
let monVista = null;
const oyentes = {
  datos(v, deNube) { const p = firma !== ''; V = v || {}; ponNombre(); P.ponMoneda(P.divisa(V.banca?.moneda)); if (monVista !== P.moneda()) { monVista = P.moneda(); cifraVista = null; suFrase = ''; } L = P.normalizar(v); pintar(p || undefined); banca.pintar(V, deNube); if (!suFrase) remojoDice(); },
  estado(tipo, x) {
    const e = $('estado'); e.classList.toggle('fijo', tipo === 'error' || tipo === 'pendiente' || (tipo === 'demo' && !muestra));
    if (tipo === 'error') return decir(/permission/i.test(x) ? 'No se pudo guardar o leer: la libreta ha rechazado el acceso. Comprueba que el enlace está entero.' : 'No llego a los datos. Revisa internet y vuelve a abrir la página.', true);
    if (!firma) return tipo === 'sinred' ? lento() : undefined;
    if (tipo === 'demo') return muestra ? (e.hidden = true) : decir('Demostración con datos inventados.');
    if (tipo === 'pendiente') return decir(`Sin conexión: ${x === 1 ? 'un cambio se guardará' : x + ' cambios se guardarán'} al volver.`);
    e.hidden = true;
  },
};
let tLento = 0; const lento = () => { clearTimeout(tLento); tLento = setTimeout(() => { if (!firma) decir('Está tardando. Revisa internet; en cuanto vuelva, se abre sola.', true); }, 10000); };
function abrir(k) {
  claveActual = k; try { localStorage.setItem('libreta_k', k); } catch { /* modo privado */ }
  if (deEnlace(location.hash) !== k) history.replaceState(null, '', '#k=' + k);
  $('llave').hidden = true; decir('Cargando tus datos…'); nube = abrirLibreta(k, oyentes);
}
/* libreta nueva: nombre, y antes de seguir, guardar el enlace (es la única llave) */
$('crear').onclick = () => pideNombre();
function pideNombre() { $('estado').hidden = true; $('llave').hidden = $('yaHay').hidden = true; $('nace').hidden = false; $('naceN').focus(); }
$('nace').onsubmit = e => {
  e.preventDefault(); const n = $('naceN').value.trim().slice(0, 24); $('nace').hidden = true; abrir(nuevaClave()); nube.escribir({ 'banca/nombre': n });
  $('enlT').textContent = `Tu libreta está lista${n ? ', ' + n : ''}`; $('enlOk').disabled = true; $('dlgEnlace').showModal(); $('enlT').focus();
};
$('dlgEnlace').addEventListener('cancel', e => { if ($('enlOk').disabled) e.preventDefault(); });
$('enlG').onclick = async () => {
  const u = miEnlace(); $('enlOk').disabled = false; $('enlU').hidden = false; $('enlU').value = u;
  try { if (navigator.share && matchMedia('(pointer:coarse)').matches) return void await navigator.share({ title: 'Mi libreta', url: u }); await navigator.clipboard.writeText(u); $('enlG').textContent = 'Copiado. Pégalo en un sitio seguro'; } catch { $('enlU').select(); }
};
$('miNombre')?.addEventListener('change', () => { const n = $('miNombre').value.trim().slice(0, 24); if (n !== nombre) nube.escribir({ 'banca/nombre': n }); });
$('invita')?.addEventListener('click', async () => {
  const u = new URL('nueva/', location.origin + location.pathname).href, d = { title: 'Libreta', text: 'Créate tu libreta para llevar tus cuentas', url: u };
  try { if (navigator.share && matchMedia('(pointer:coarse)').matches) return void await navigator.share(d); await navigator.clipboard.writeText(u); placa('Invitación copiada', 'Crea una libreta vacía, sin nada tuyo', null, true); } catch (e) { if (e.name !== 'AbortError') prompt('Copia el enlace:', u); }
});
$('fCod').onsubmit = e => { e.preventDefault(); const k = deEnlace($('codigo').value.trim()); if (!k) { $('codMsg').textContent = 'Ese enlace no vale. Pégalo entero, con todo lo que va después de #k=.'; return; } abrir(k); };
addEventListener('hashchange', () => { if (location.hash === '#demo' || muestra || esDemo || deEnlace(location.hash) !== claveActual) location.reload(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden && firma && !enCeremonia) { pintar(); banca.pintar(V); if (Date.now() - ultimaVez > 9e5) remojoDice(); } });   // «faltan N días» al día, y saludo nuevo si has estado un rato fuera

if (muestra) for (const x of document.querySelectorAll('[data-privado]')) x.remove();
if (esDemo) { if (!muestra) { $('demoT').textContent = 'Volver a mi libreta'; $('demoS').textContent = 'Salir de la demostración'; } nube = abrirDemo(oyentes); }
else if (location.hash === '#nueva') { // una invitación nunca abre sola la libreta que ya hubiera en este aparato
  $('estado').hidden = true; if (guardada()) { $('yaHay').hidden = false; $('yaAbre').onclick = () => { $('yaHay').hidden = true; abrir(guardada()); }; $('yaCrea').onclick = pideNombre; } else pideNombre();
}
else { const k = deEnlace(location.hash) ?? guardada(); if (k) abrir(k); else { $('estado').hidden = true; $('llave').hidden = false; } }

if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
