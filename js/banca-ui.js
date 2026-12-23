// Pantallas de finanzas: Inicio, Movimientos, Previsión y sus formularios. Las cuentas las hace banca.js.
import * as F from './banca.js';
import { MESES, eur, eurReal, cent, fTxt, fechaLocal, resumir, leerImporte } from './plan.js';

const $ = id => document.getElementById(id), cap = s => s ? s[0].toUpperCase() + s.slice(1) : s;
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const pon = (el, h) => { if (el._h !== h) { el._h = h; el.innerHTML = h; } };
const red = n => n >= 10 ? Math.floor(n) : n;                       // «39 €» se lee mejor que «39,19 €», y por debajo siempre se queda corto
const num = n => String(Math.round(n * 100) / 100).replace('.', ',');
const id9 = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const ICO = {
  super: 'M3 4h3l2.5 11h10L21 7H7M9.500 19.500h.01M17.500 19.500h.01', bares: 'M5 8h12v5a5 5 0 0 1-5 5h-2a5 5 0 0 1-5-5zM17 9h1.500a2.500 2.500 0 0 1 0 5H17M8 2.500v2.500M12 2.500v2.500M4 21h14', casa: 'M3 11.500 12 4l9 7.500M6 10v10h12V10M10 20v-6h4v6', suministros: 'M13 2 5 13.500h6L10 22l9-12h-6.500z', transporte: 'M5 16V9l2-5h10l2 5v7zM5 10h14M7.500 16v3M16.500 16v3M8 13h.01M16 13h.01',
  salud: 'M12 20.500S3.500 15 3.500 9A4.500 4.500 0 0 1 12 7a4.500 4.500 0 0 1 8.500 2c0 6-8.500 11.500-8.500 11.500z', ropa: 'M8 3 3 6.500 5 11l2-1v11h10V10l2 1 2-4.500L16 3a4 4 0 0 1-8 0z', ocio: 'M4 7h16v4a2 2 0 0 0 0 3v4H4v-4a2 2 0 0 0 0-3zM14 7v11', subs: 'M4 12a8 8 0 0 1 14-5.300M20 12a8 8 0 0 1-14 5.300M18 2.500v4.500h-4.500M6 21.500V17h4.500', viajes: 'M2.500 14 21 6.500c1-.4.8 1.500 0 2L8 16.500l-3 .500zM9 11 5 6.500l2-.700 6 3.500M13 13.500l-1 6 2-.800 3-7',
  trabajo: 'M3.500 8h17v12h-17zM8.500 8V5h7v3M3.500 13h17', regalos: 'M4 11h16v9.500H4zM3 7.500h18V11H3zM12 7.500v13M12 7.500S7.500 7.500 7.500 5 11 3 12 7.500c1-4.500 4.500-5 4.500-2.500S12 7.500 12 7.500', banco: 'M3 9.500 12 4l9 5.500zM5.500 10v8M10 10v8M14 10v8M18.500 10v8M3 20.500h18', otros: 'M5 12h.01M12 12h.01M19 12h.01', nomina: 'M3 6.500h18v11H3zM12 14.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5M6 12h.01M18 12h.01', extra: 'M14.500 5.500a4.500 4.500 0 0 0-5.500 6L3.500 17l3.500 3.500 5.500-5.500a4.500 4.500 0 0 0 6-5.500L15.500 12.500 12 11.500 11.500 8z',
  ventas: 'M3.500 12.500V4H12l8.500 8.500-8 8zM8 8h.01', ayudas: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18M12 8v8M8 12h8', devol: 'M8 5 3.500 9.500 8 14M4 9.500h10a5.500 5.500 0 0 1 0 11h-4', otrosi: 'M12 5v14M5 12h14', deudas: 'M4 20.500h16M6 17.500V9M10 17.500V9M14 17.500V9M18 17.500V9M3 8.500 12 3l9 5.500z', ajuste: 'M4 8h16M4 16h16M9 5v6M15 13v6', t: 'M4 8h15l-4-4M20 16H5l4 4', m: 'M6 21V4M6 5h12l-3 4 3 4H6',
};
const ico = k => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICO[k] || 'M12 4l2.400 5 5.600.700-4.100 3.800 1.100 5.500-5-2.800-5 2.800 1.100-5.500L4 9.700 9.600 9z'}"/></svg>`;
let efimero = false;
const guarda = (k, v) => { if (!efimero) try { localStorage.setItem(k, v); } catch { /* da igual */ } }, lee = k => { try { return localStorage.getItem(k); } catch { return null; } };

export function crearBanca(A) {                                   // A: {escribir, placa, ceremonia, celebra, sonar, ver, plan, muestra, quieto}
  efimero = !!A.muestra;
  let V = {}, B = null, hoy = fechaLocal(), adivina = () => null, S = null, ymVisto = null, filtro = null, todas = false, gastoDia = null, prev = null, larga = null, R = null;

  /* escribe y prepara la vuelta atrás con lo que había en cada ruta */
  const antes = ruta => ruta.split('/').reduce((o, k) => o?.[k], V) ?? null;
  function hacer(upd, t, s, sobria = true) {
    const vuelta = Object.fromEntries(Object.keys(upd).map(k => [k, structuredClone(antes(k))])); A.escribir(upd);
    if (t) A.placa(t, s, () => A.escribir(vuelta), sobria);
  }
  const nomCuenta = id => B.cuentas.find(x => x.id === id)?.nombre;
  const dia = f => { const n = F.entre(f, hoy); return n === 0 ? 'Hoy' : n === 1 ? 'Ayer' : n === -1 ? 'Mañana' : cap(F.aFecha(f).toLocaleDateString('es-ES', { weekday: 'long' })) + `, ${fTxt(F.aFecha(f), f.slice(0, 4) !== hoy.slice(0, 4))}`; };
  const nMes = ym => MESES[+ym.slice(5) - 1];

  function fila(m) {
    const n = m.t === 't' ? `A ${nomCuenta(m.destino) || 'otra cuenta'}` : m.t === 'm' ? B.metas.find(x => x.id === m.meta)?.nombre || 'Ahorro' : m.nota || B.cat[m.cat]?.nombre || 'Otros';
    const s = [m.t === 't' ? 'Traspaso' : m.t === 'm' ? (m.importe < 0 ? 'Sacado de la meta' : 'Guardado para la meta') : m.nota ? B.cat[m.cat]?.nombre || 'Otros' : '', B.cuentas.length > 1 ? nomCuenta(m.cuenta) || '' : ''].filter(Boolean).join(', ');
    const v = m.t === 'm' ? -m.importe : m.t === 'i' ? m.importe : m.t === 't' ? null : -m.importe;
    return `<li><button type="button" class="mov" data-mov="${esc(m.id)}">${ico(m.t === 't' || m.t === 'm' ? m.t : m.cat)}<span><b>${esc(n)}</b><small>${esc(s)}</small></span><em class="${v > 0 ? 'mas' : ''}">${v === null ? eur(m.importe) : (v > 0 ? '+' : '−') + eur(Math.abs(v))}</em></button></li>`;
  }
  const barrasCat = (cs, max) => cs.map(x => `<li><button type="button" class="cat${filtro === x.id ? ' eleg' : ''}" data-cat="${esc(x.id)}" aria-pressed="${filtro === x.id}">${ico(x.id)}<span>${esc(x.nombre)}</span><em>${eur(x.importe)}</em><i style="--w:${Math.max(x.importe / max * 100, 1).toFixed(1)}%"></i></button></li>`).join('');

  /* ───────── cifra grande ───────── */
  let visto = 0, raf = 0;
  function cuenta(hasta) {
    cancelAnimationFrame(raf); const de = visto, t0 = performance.now(), f = v => { visto = v; $('bN').textContent = eur(v); }; if (A.quieto || document.hidden || de === hasta) return f(hasta);
    const paso = t => { const k = Math.min((t - t0) / 900, 1); if (k < 1) { f(Math.round(de + (hasta - de) * (1 - (1 - k) ** 4))); raf = requestAnimationFrame(paso); } else f(hasta); }; raf = requestAnimationFrame(paso);
  }

  /* ───────── inicio ───────── */
  function inicio() {
    const hay = B.cuentas.length > 0; $('alta').hidden = hay; for (const x of document.querySelectorAll('[data-conCuentas],[data-concuentas]')) x.hidden = !hay; $('bBar').hidden = !hay;
    const debe = R.resta;
    if (!hay) { $('bT').textContent = 'Tu dinero, claro'; $('bN').textContent = ''; $('bS').textContent = 'Dime cuánto tienes y te digo cuánto puedes gastar'; $('bL').textContent = debe ? `Debes ${eur(debe)}` : ''; return; }
    const ya = F.gastadoHoy(B, hoy), r = F.ritmo(larga, ya), av = F.avisos(B, hoy), sinIng = av.some(a => a.tipo === 'ingreso');
    let n, t, s, w = 1;
    if (sinIng) { t = 'Tienes ahora'; n = S.total; s = 'Añade lo que cobras y te diré cuánto puedes gastar cada día'; }
    else if (r.roja) { t = 'Te faltarán'; n = r.falta; s = `el ${fTxt(F.aFecha(r.roja), false)}, si no cambia nada`; w = 0; }
    else { t = 'Hoy puedes gastar'; n = red(r.hoy); w = r.dia ? r.hoy / r.dia : 0; s = r.pasado > .005 ? `Te has pasado ${eur(r.pasado)}. Mañana se recalcula` : ya ? `Llevas ${eur(ya)} de ${eur(red(r.dia))}` : 'Y llegas a todos tus pagos'; }
    $('bT').textContent = t; $('bS').textContent = s; $('bL').textContent = sinIng ? debe ? `Debes ${eur(debe)}` : '' : debe ? `Tienes ${eur(S.total)} y debes ${eur(debe)}` : `Tienes ${eur(S.total)}`;
    $('bBar').firstChild.style.width = Math.min(w, 1) * 100 + '%'; $('bBar').hidden = sinIng; document.querySelector('.cielo').classList.toggle('alarma', !!r.roja && !sinIng); cuenta(n);

    pon($('res'), av.length ? av.slice(0, 5).map((a, i) => `<li class="niv${a.nivel}"><span><b>${esc(a.t)}</b><small>${esc(a.s)}</small></span><div>${a.tipo === 'confirma' ? `<button type="button" data-res="si:${esc(a.p.id)}">Sí</button><button type="button" class="llano" data-res="otro:${esc(a.p.id)}">Otro importe</button><button type="button" class="llano" data-res="no:${esc(a.p.id)}">Esta vez no</button>` : `<button type="button" class="${a.nivel > 2 ? '' : 'llano'}" data-res="av:${i}">${esc(a.b)}</button>`}</div></li>`).join('') : '<li class="calma">Nada pendiente. Todo bajo control.</li>');
    pon($('rep'), reparto()); $('repT').textContent = `Tus ${eur(S.total)}, repartidos`;
    pon($('cuentas'), B.cuentas.map(x => `<li><button type="button" class="cta" data-cuenta="${esc(x.id)}"><b>${esc(x.nombre)}</b><em class="${S.por[x.id] < 0 ? 'mal' : ''}">${eur(S.por[x.id])}</em></button></li>`).join('') + (B.metas.length ? `<li class="cta plano"><b>Guardado en metas</b><em>${eur(B.metas.reduce((s, m) => s + F.ahorrado(B, m.id), 0))}</em></li>` : ''));
    const ym = hoy.slice(0, 7), M = F.mes(B, ym), a = F.mes(B, F.masMeses(ym + '-01', -1).slice(0, 7), +hoy.slice(8)), dif = M.gastos - a.gastos;
    $('mesT').textContent = cap(nMes(ym)); pon($('mesF'), cifras(M, true)); const pm = F.pendientes(B, F.masDias(F.masMeses(ym + '-01', 1), -1)), fal = ['i', 'g'].map(t => pm.filter(p => p.f.t === t).reduce((s, p) => s + p.f.importe, 0));
    $('mesC').textContent = (fal[0] || fal[1] ? `Antes de fin de mes ${[fal[0] && `entran ${eur(fal[0])}`, fal[1] && `salen ${eur(fal[1])}`].filter(Boolean).join(' y ')} fijos. ` : '') + (a.gastos && Math.abs(dif) >= 1 ? `Llevas ${eur(Math.abs(dif))} ${dif < 0 ? 'menos' : 'más'} de gasto que en ${nMes(a.ym)} a estas alturas.` : '');
    pon($('mesB'), barrasCat(M.cats.slice(0, 4), M.cats[0]?.importe || 1));
    const u = B.movs.filter(m => m.fecha <= hoy).slice(0, 5); pon($('ult'), u.length ? u.map(fila).join('') : '<li class="vacio">Aún no hay movimientos. Escribe arriba el primero, por ejemplo «12,50 mercadona».</li>');
    const px = R.proximo; $('teaser').hidden = !px; if (px) { $('teaB').textContent = `Próximo pago de deudas: ${eur(px.resta)}`; $('teaS').textContent = (px.fecha ? `El ${fTxt(px.fecha, false)}. ` : '') + (R.fin ? `Libre el ${fTxt(R.fin)}` : ''); }
  }
  function reparto() {
    const r = F.repartir(B, hoy), h = r.hasta ? fTxt(F.aFecha(r.hasta), false) : null, l = (k, n, s, x, cl = '') => `<li class="cat${cl}">${ico(k)}<span>${n}<small>${s}</small></span><em>${eur(x)}</em><i style="--w:${r.total ? (x / r.total * 100).toFixed(1) : 0}%"></i></li>`, f = x => x.falta > .004 ? `<b class="mal">Faltan ${eur(x.falta)}</b>` : '';
    return l('casa', 'Fijos', f(r.fijos) || (h ? `Hasta que cobres el ${h}` : 'Los próximos 31 días'), r.fijos.importe) + l('super', 'Para vivir', f(r.vivir) || `${r.dias} ${r.dias === 1 ? 'día' : 'días'} a ${eur(r.vivirDia)}`, r.vivir.importe) + l('deudas', 'Deudas', f(r.deudas) || (r.deudas.importe ? 'Tus cuotas antes de volver a cobrar' : 'No toca ninguna cuota hasta que cobres'), r.deudas.importe) + (r.reserva > .004 ? l('m', 'No lo toques', 'Hará falta para pagos que vienen después', r.reserva) : '') + l('ayudas', 'Libre de verdad', r.libre > .004 ? 'Puedes adelantar deudas, ahorrarlo o gastarlo' : 'De momento, nada', r.libre, ' libre');
  }
  const cifras = (M, vivo) => `<div><dt>Entra</dt><dd>${eur(M.ingresos)}</dd></div><div><dt>Sale</dt><dd>${eur(M.gastos)}</dd></div><div><dt>${vivo ? 'Hasta hoy' : M.neto < 0 ? 'Te faltó' : 'Te sobró'}</dt><dd class="${vivo ? '' : M.neto < 0 ? 'mal' : 'bien'}">${vivo && M.neto ? M.neto < 0 ? '−' : '+' : ''}${eur(Math.abs(M.neto))}</dd></div>`;

  /* ───────── movimientos ───────── */
  function movimientos() {
    const yms = F.mesesVistos(B, hoy); if (!yms.includes(ymVisto)) ymVisto = hoy.slice(0, 7);
    const Ms = yms.map(y => F.mes(B, y)), max = Math.max(1, ...Ms.flatMap(m => [m.ingresos, m.gastos]));
    pon($('mBar'), Ms.map(m => `<button type="button" data-ym="${m.ym}" aria-pressed="${m.ym === ymVisto}" aria-label="${cap(nMes(m.ym))} ${m.ym.slice(0, 4)}: entra ${eur(m.ingresos)}, sale ${eur(m.gastos)}"><span><i class="in" style="height:${m.ingresos / max * 100}%"></i><i class="ga" style="height:${m.gastos / max * 100}%"></i></span>${nMes(m.ym).slice(0, 3)}</button>`).join(''));
    if (!$('mBar')._ya) { $('mBar')._ya = true; $('mBar').scrollLeft = 1e5; }
    const M = Ms[yms.indexOf(ymVisto)]; $('mT').textContent = `${cap(nMes(ymVisto))}${ymVisto.slice(0, 4) !== hoy.slice(0, 4) ? ' ' + ymVisto.slice(0, 4) : ''}`; pon($('mF'), cifras(M, ymVisto === hoy.slice(0, 7)));
    const corta = !todas && M.cats.length > 6 && !M.cats.slice(5).some(x => x.id === filtro); pon($('mC'), barrasCat(corta ? M.cats.slice(0, 5) : M.cats, M.cats[0]?.importe || 1) + (corta ? `<li><button type="button" class="llano" data-todas="1">Ver las otras ${M.cats.length - 5}</button></li>` : '') + (M.catsI.length ? `<li class="sep">De dónde viene</li>${barrasCat(M.catsI, M.catsI[0].importe)}` : ''));
    const q = F.llano($('mQ').value), casa = m => !q || F.llano([m.nota, B.cat[m.cat]?.nombre, nomCuenta(m.cuenta), num(m.importe), B.metas.find(x => x.id === m.meta)?.nombre].join(' ')).includes(q);
    let l = B.movs.filter(m => (q || m.fecha.slice(0, 7) === ymVisto) && (!filtro || m.cat === filtro) && casa(m)); const tot = l.length; l = l.slice(0, 300);
    $('mX').hidden = !filtro; $('mX').textContent = filtro ? `Solo ${B.cat[filtro]?.nombre || 'otros'}. Ver todo` : '';
    let h = '', d = ''; for (const m of l) { if (m.fecha !== d) { if (d) h += '</ul>'; d = m.fecha; const s = l.filter(x => x.fecha === d && x.cat !== 'ajuste').reduce((a, x) => a + (x.t === 'i' ? 1 : x.t === 'g' ? -1 : 0) * cent(x.importe), 0) / 100; h += `<h3><span>${dia(d)}</span><span>${s ? (s > 0 ? '+' : '−') + eur(Math.abs(s)) : ''}</span></h3><ul>`; } h += fila(m); }
    pon($('mL'), l.length ? h + '</ul>' + (tot > 300 ? `<p class="vacio">Se ven los 300 últimos de ${tot}. Afina la búsqueda para ver el resto.</p>` : '') : `<p class="vacio">${q ? 'Nada coincide con esa búsqueda.' : filtro ? 'No hay nada de esa categoría este mes.' : 'Este mes no tiene movimientos.'}</p>`);
  }

  /* ───────── previsión ───────── */
  let curva = [];
  function prevision() {
    const hay = B.cuentas.length > 0; $('pSin').hidden = hay; $('pCon').hidden = !hay;
    if (hay) {
      const r = F.ritmo(larga, F.gastadoHoy(B, hoy)), md = F.mediaDiaria(B, hoy); if (gastoDia === null) gastoDia = Math.round(md ?? Math.max(0, Math.min(r.dia, 60)));
      $('pG').max = Math.max(60, Math.ceil(Math.max(r.dia * 1.6, gastoDia * 1.6, 0) / 10) * 10); $('pG').value = gastoDia; $('pM').textContent = md === null ? '' : `Tu media real de los últimos 30 días: ${eur(Math.round(md))} al día.`;
      dibujar();
    }
    const orden = B.fijos.map(f => ({ f, s: F.siguiente(B, f, hoy) })).sort((a, b) => (a.s || '9') < (b.s || '9') ? -1 : 1), mi = B.fijos.filter(f => f.t === 'i').reduce((s, f) => s + F.porMes(f), 0), mg = B.fijos.filter(f => f.t === 'g').reduce((s, f) => s + F.porMes(f), 0), su = F.suscripciones(B);
    pon($('fijos'), orden.length ? orden.map(({ f, s }) => `<li><button type="button" class="mov" data-fijo="${esc(f.id)}">${ico(f.cat)}<span><b>${esc(f.nombre)}</b><small>${cap(F.CADA[f.cada].txt)}${s ? `, el próximo el ${fTxt(F.aFecha(s), false)}` : ''}</small></span><em class="${f.t === 'i' ? 'mas' : ''}">${f.t === 'i' ? '+' : '−'}${eur(f.importe)}</em></button></li>`).join('') : '<li class="vacio">Nómina, alquiler, móvil, suscripciones: apúntalos una vez y se cuentan solos.</li>');
    $('fijS').textContent = orden.length ? `Al mes entran ${eur(mi)} y salen ${eur(mg)}.${su ? ` Solo en suscripciones se te van ${eur(su)} al año.` : ''}` : '';
    const M = F.mes(B, hoy.slice(0, 7)); pon($('presu'), Object.entries(B.presupuestos).map(([id, t]) => { const v = M.cats.find(x => x.id === id)?.importe || 0; return `<li><button type="button" class="cat pre${v > t ? ' pasa' : ''}" data-cat="${esc(id)}">${ico(id)}<span>${esc(B.cat[id]?.nombre || 'Otros')}</span><em>${v > t ? `${eur(v - t)} de más` : `Quedan ${eur(t - v)}`}</em><i style="--w:${Math.min(v / t * 100, 100).toFixed(1)}%"></i></button></li>`; }).join('') || '<li class="vacio">Ponle un tope a lo que se te va de las manos y te aviso antes de pasarte.</li>');
    pon($('metas'), B.metas.map(m => { const a = F.ahorrado(B, m.id), p = m.objetivo ? Math.min(a / m.objetivo, 1) : 0, q = m.fecha ? Math.max(1, Math.ceil(F.entre(hoy, m.fecha) / 30.4)) : 0; return `<li class="meta${p >= 1 ? ' lista' : ''}"><button type="button" data-meta="${esc(m.id)}"><b>${esc(m.nombre)}</b><em>${eur(a)} de ${eur(m.objetivo)}</em><i style="--w:${(Math.max(p, 0) * 100).toFixed(1)}%"></i><small>${p >= 1 ? 'Conseguida' : m.fecha ? m.fecha < hoy ? 'Se ha pasado la fecha' : `${eur(Math.ceil((m.objetivo - a) / q))} al mes hasta el ${fTxt(F.aFecha(m.fecha))}` : `Faltan ${eur(m.objetivo - a)}`}</small></button><button type="button" class="llano" data-aporta="${esc(m.id)}">Meter o sacar</button></li>`; }).join('') || '<li class="vacio">Un colchón, un viaje, una moto: aparta dinero sin que cuente como gastable.</li>');
  }
  function dibujar() {
    const g = $('pG').valueAsNumber || 0, W = $('pC').clientWidth || 340, H = 210, a0 = 14, b0 = 26; $('pGV').textContent = `${eur(g)} al día`;
    curva = prev.map((p, d) => ({ ...p, y: p.saldo - g * d })); const mx = Math.max(...curva.map(c => c.y), 1), mn = Math.min(...curva.map(c => c.y), 0), X = d => d / (curva.length - 1) * (W - 16) + 8, Y = v => a0 + (mx - v) / (mx - mn) * (H - a0 - b0), l = curva.map((c, d) => `${d ? 'L' : 'M'}${X(d).toFixed(1)} ${Y(c.y).toFixed(1)}`).join(''), z = Y(0);
    const meses = curva.map((c, d) => c.fecha.slice(8) === '01' ? `<path d="M${X(d)} ${a0}V${H - b0}" class="gr"/><text x="${X(d) + 4}" y="${H - 7}">${nMes(c.fecha.slice(0, 7)).slice(0, 3)}</text>` : '').join('');
    const pts = curva.map((c, d) => { const n = c.ev.reduce((s, e) => s + (e.t === 'i' ? 1 : -1) * e.importe, 0); return Math.abs(n) >= Math.max((mx - mn) * .04, 1) ? `<circle cx="${X(d)}" cy="${Y(c.y)}" r="4.500" class="${n > 0 ? 'in' : 'ga'}"/>` : ''; }).join('');
    $('pC').innerHTML = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><defs><clipPath id="arr"><rect width="${W}" height="${z}"/></clipPath><clipPath id="aba"><rect y="${z}" width="${W}" height="${H}"/></clipPath><linearGradient id="deg" x2="0" y2="1"><stop stop-color="#ffd88a" stop-opacity=".32"/><stop offset="1" stop-color="#ffd88a" stop-opacity="0"/></linearGradient></defs>${meses}<path d="${l}L${X(curva.length - 1)} ${z}L${X(0)} ${z}Z" fill="url(#deg)" clip-path="url(#arr)"/><path d="${l}L${X(curva.length - 1)} ${z}L${X(0)} ${z}Z" class="rojo" clip-path="url(#aba)"/><path d="M8 ${z}H${W - 8}" class="cero"/><path d="${l}" class="li" clip-path="url(#arr)"/><path d="${l}" class="li mal" clip-path="url(#aba)"/>${pts}<g id="mira"><path d="M0 ${a0}V${H - b0}"/><circle r="5.500"/></g></svg>`;
    dibujar.g = { X, Y, W }; const i = curva.findIndex(c => c.y < -.004), min = curva.reduce((a, c) => c.y < a.y ? c : a);
    $('pD').textContent = i >= 0 ? `Gastando ${eur(g)} al día te quedas a cero el ${fTxt(F.aFecha(curva[i].fecha), false)}.` : `Gastando ${eur(g)} al día llegas bien. Tu punto más justo es el ${fTxt(F.aFecha(min.fecha), false)}, con ${eur(Math.round(min.y))}.`; $('pD').classList.toggle('mal', i >= 0);
    mirar(+$('pC').getAttribute('aria-valuenow') || 0);
  }
  function mirar(d) {
    d = Math.max(0, Math.min(curva.length - 1, d)); const c = curva[d], { X, Y } = dibujar.g, e = c.ev.map(x => `${x.t === 'i' ? 'entra' : 'sale'} ${eur(x.importe)} (${x.nombre})`), extra = e.length > 3 ? ` y ${e.length - 3} más` : '';
    const m = document.getElementById('mira'); m.firstChild.setAttribute('transform', `translate(${X(d)} 0)`); m.lastChild.setAttribute('cx', X(d)); m.lastChild.setAttribute('cy', Y(c.y)); $('pC').setAttribute('aria-valuenow', d); $('pC').setAttribute('aria-valuemax', curva.length - 1);
    $('pR').innerHTML = `<b>${dia(c.fecha)}: <span class="${c.y < 0 ? 'mal' : ''}">${c.y < 0 ? '−' : ''}${eur(Math.abs(Math.round(c.y)))}</span></b><small>${esc(cap(e.slice(0, 3).join(', ') + extra)) || 'Desliza el dedo por la curva'}</small>`; $('pC').setAttribute('aria-valuetext', $('pR').textContent);
  }
  const sigue = e => { if (e.type === 'pointerdown') try { $('pC').setPointerCapture(e.pointerId); } catch { /* puntero sintético */ } if (e.buttons || e.pointerType === 'mouse' || e.type === 'pointerdown') mirar(Math.round((e.clientX - $('pC').getBoundingClientRect().left - 8) / (dibujar.g.W - 16) * (curva.length - 1))); };
  $('pC').addEventListener('pointerdown', sigue); $('pC').addEventListener('pointermove', sigue);
  $('pC').addEventListener('keydown', e => { const k = { ArrowRight: 1, ArrowLeft: -1, PageUp: 7, PageDown: -7 }[e.key]; if (k) { e.preventDefault(); mirar(+$('pC').getAttribute('aria-valuenow') + k); } });
  $('pG').addEventListener('input', () => { gastoDia = $('pG').valueAsNumber; dibujar(); });
  new ResizeObserver(() => { if (B?.cuentas.length && $('pC').clientWidth && dibujar.g?.W !== $('pC').clientWidth) prevision(); }).observe($('pC'));

  $('fPer').addEventListener('submit', e => {
    e.preventDefault(); const x = F.leerCuenta($('perV').value), o = $('perR'); if (!(x > 0)) { o.className = 'mal'; o.textContent = 'Escribe cuánto cuesta, por ejemplo 350.'; return; }
    const r = F.permitir(B, hoy, x), min = r.media ? ` Tu media es de ${eur(Math.round(r.media))}.` : ''; o.className = r.r === 'si' ? 'bien' : r.r === 'no' ? 'mal' : '';
    const espera = r.cuando ? ` Si esperas al ${fTxt(F.aFecha(r.cuando))}, sí te cabe.` : ' No lo veo claro en los próximos meses.';
    o.textContent = r.r === 'si' ? `Sí. Podrías seguir gastando ${eur(r.luego)} al día en vez de ${eur(r.antes)} y llegar a todo.` : r.r === 'justo' ? `Justo. Tendrías que vivir con ${eur(r.luego)} al día.${min}${espera}` : `Ahora no: te quedarías sin dinero para algún pago.${espera}`;
  });

  /* ───────── apuntar deprisa ───────── */
  let leido = null;
  function vistaRapida() { const x = leido = F.leerFrase($('rQ').value, hoy, adivina), o = $('rV'); o.className = x?.error ? 'mal' : ''; o.textContent = !x ? '' : x.error ? x.error : x.falta ? 'Falta el importe' : `${x.t === 'i' ? 'Ingreso' : 'Gasto'} de ${eurReal(x.importe)}, ${B.cat[x.cat]?.nombre}, ${dia(x.fecha).toLowerCase()}${x.cada ? `, ${F.CADA[x.cada].txt}` : ''}`; }
  $('rQ').addEventListener('input', vistaRapida);
  $('rapida').addEventListener('submit', e => {
    e.preventDefault(); vistaRapida(); const x = leido; if (!x) return abrirMov(); if (x.error || x.falta) { $('rQ').focus(); return; }
    apuntar({ t: x.t, importe: x.importe, cat: x.cat, nota: x.nota, fecha: x.fecha, cuenta: cuentaUsual() }, x.cada); $('rQ').value = ''; vistaRapida(); $('rQ').blur();
  });
  const cuentaUsual = () => { const u = lee('libreta_cuenta'); return B.cuentas.some(x => x.id === u) ? u : B.cuentas[0]?.id || null; };
  function apuntar(m, cada, id = null) {
    const u = {}, mid = id || id9(), limpio = Object.fromEntries(Object.entries({ ...m, creado: m.creado || Date.now() }).filter(([, v]) => v !== null && v !== undefined && v !== ''));
    if (cada) { const fid = 'r' + id9(); u['fijos/' + fid] = { t: m.t, nombre: m.nota || B.cat[m.cat]?.nombre, importe: m.importe, cat: m.cat, cada, desde: m.fecha, cuenta: m.cuenta || null, auto: m.t === 'g' }; if (!u['fijos/' + fid].cuenta) delete u['fijos/' + fid].cuenta; if (m.fecha <= hoy) limpio.fijo = `${fid}_${m.fecha}`; }
    if (!cada || m.fecha <= hoy) u['movimientos/' + mid] = limpio;
    hacer(u); const vuelta = () => A.escribir(Object.fromEntries(Object.keys(u).map(k => [k, null]))), r = B.cuentas.length ? F.ritmo(larga, F.gastadoHoy(B, hoy)) : null, n = m.nota || B.cat[m.cat]?.nombre;
    if (m.t === 'i') { A.celebra(m.importe); $('drD').onclick = () => { dR.close(); vuelta(); }; if (B.cuentas.length && m.fecha <= hoy && m.importe >= 20) setTimeout(() => abrirReparto(m), A.quieto ? 0 : 1500);
      A.placa(`Entran ${eur(m.importe)}`, `${n}. ${S.total ? `Ahora tienes ${eur(S.total)}` : ''}`, vuelta); }
    else { A.sonar('gasto'); const sin = !r || r.roja || !B.fijos.some(f => f.t === 'i'); A.placa(m.t === 't' ? 'Traspaso apuntado' : `Apuntado: ${eur(m.importe)}`, m.t === 't' ? `De ${nomCuenta(m.cuenta)} a ${nomCuenta(m.destino)}` : sin || m.fecha !== hoy ? n : r.hoy > 0 ? `${n}. Hoy te quedan ${eur(red(r.hoy))}` : `${n}. Por hoy, ya está bien`, vuelta, true); }
  }

  /* ───────── formularios ───────── */
  const falla = (f, t, c) => { f.querySelector('.err').textContent = t; c?.setAttribute('aria-invalid', 'true'); c?.focus(); return false; };
  const limpia = f => { f.querySelector('.err').textContent = ''; for (const x of f.querySelectorAll('[aria-invalid]')) x.removeAttribute('aria-invalid'); };
  const abre = d => { limpia(d); $('placa').classList.remove('ve'); d.showModal(); d.scrollTop = 0; };
  const alEnviar = (d, fn) => d.querySelector('form').addEventListener('submit', e => { e.preventDefault(); limpia(d); if (fn() !== false) d.close(); });
  const opCuentas = (s, v) => { s.innerHTML = B.cuentas.map(x => `<option value="${esc(x.id)}">${esc(x.nombre)}</option>`).join(''); s.value = v && B.cuentas.some(x => x.id === v) ? v : cuentaUsual() || ''; };
  const chips = (el, t, eleg) => { const u = {}; for (const m of B.movs) if (m.cat) u[m.cat] = (u[m.cat] || 0) + 1; el.innerHTML = [...B.cats].filter(x => x.t === t).sort((a, b) => /^otros/.test(a.id) - /^otros/.test(b.id) || (u[b.id] || 0) - (u[a.id] || 0)).map(x => `<button type="button" role="radio" aria-checked="${x.id === eleg}" data-chip="${esc(x.id)}">${ico(x.id)}${esc(x.nombre)}</button>`).join('') + '<button type="button" data-chip="+">Nueva categoría</button>'; };
  const marca = (el, id) => { for (const b of el.querySelectorAll('[role=radio]')) b.setAttribute('aria-checked', b.dataset.chip === id); };
  const tipoDe = d => d.querySelector('[name^=tipo]:checked').value, ponTipo = (d, t) => { d.querySelector(`[name^=tipo][value=${t}]`).checked = true; };

  let ed = null, cat = null, manual = false; const dM = $('dlgMov');
  function abrirMov(m = null, base = {}) {
    if (!B.cuentas.length) { A.ver('inicio'); $('altB').focus(); return A.placa('Primero, cuánto tienes', 'Después ya puedes apuntar movimientos', null, true); }
    ed = m; const x = m || { t: 'g', fecha: hoy, ...base }; manual = !!m || !!base.cat; cat = x.cat || null; $('movT').textContent = m ? 'Cambiar movimiento' : 'Apuntar'; ponTipo(dM, x.t === 'm' ? 'g' : x.t);
    $('movI').value = x.importe ? num(x.importe) : ''; $('movN').value = x.nota || ''; $('movF').value = x.fecha; opCuentas($('movC'), x.cuenta); opCuentas($('movD'), x.destino || B.cuentas.find(c => c.id !== $('movC').value)?.id);
    $('movR').value = ''; $('movRL').hidden = !!m; $('movB').hidden = !m; tipoMov(); pintaFrec(); abre(dM); if (!m) $('movI').focus(); else $('movT').focus();
  }
  function tipoMov() { const t = tipoDe(dM), tr = t === 't'; if (!B.cats.some(x => x.id === cat && x.t === t)) { cat = null; manual = false; } $('movCats').hidden = $('movNL').hidden = tr; $('movDL').hidden = !tr; $('movRL').hidden = !!ed || tr; dM.querySelector('[value=t]').closest('label').hidden = B.cuentas.length < 2; if (!tr) { if (!manual) cat = adivina($('movN').value, t); chips($('movCats'), t, cat); } }
  function pintaFrec() { // repetir lo de siempre con un toque
    const c = {}; if (!ed) for (const m of B.movs.slice(0, 400)) if (m.t === 'g' && m.nota && !m.pago && !m.fijo) { const k = F.llano(m.nota); (c[k] ??= { n: 0, m }).n++; }
    const l = Object.values(c).filter(x => x.n > 1).sort((a, b) => b.n - a.n).slice(0, 4); $('movFr').hidden = !l.length; $('movFr').innerHTML = l.map(x => `<button type="button" data-frec="${esc(x.m.id)}">${esc(x.m.nota)} ${eur(x.m.importe)}</button>`).join('');
  }
  dM.addEventListener('change', e => { if (/^tipo/.test(e.target.name)) tipoMov(); });
  $('movN').addEventListener('input', () => { if (!manual) { cat = adivina($('movN').value, tipoDe(dM)); marca($('movCats'), cat); } });
  $('movFr').addEventListener('click', e => { const m = B.movs.find(x => x.id === e.target.closest('[data-frec]')?.dataset.frec); if (m) { $('movI').value = num(m.importe); $('movN').value = m.nota; cat = m.cat; manual = true; marca($('movCats'), cat); } });
  $('movCats').addEventListener('click', e => { const c = e.target.closest('[data-chip]')?.dataset.chip; if (!c) return; if (c === '+') return nuevaCat(tipoDe(dM), id => { cat = id; manual = true; chips($('movCats'), tipoDe(dM), cat); }); cat = c; manual = true; marca($('movCats'), c); });
  alEnviar(dM, () => {
    const t = tipoDe(dM), importe = F.leerCuenta($('movI').value), fecha = $('movF').value, cuenta = $('movC').value;
    if (!(importe > 0) || importe > 1e8) return falla(dM, 'Escribe el importe, por ejemplo 12,50.', $('movI')); if (!/^\d{4}-\d\d-\d\d$/.test(fecha) || fecha < '2000') return falla(dM, 'Elige una fecha.', $('movF'));
    if (t === 't' && $('movD').value === cuenta) return falla(dM, 'Elige dos cuentas distintas.', $('movD'));
    guarda('libreta_cuenta', cuenta); const m = { t, importe, fecha, cuenta, ...(t === 't' ? { destino: $('movD').value } : { cat: cat || (t === 'i' ? 'otrosi' : 'otros'), nota: $('movN').value.trim().slice(0, 80) }) };
    if (!ed) return void apuntar(m, t !== 't' && $('movR').value || null); if (ed.fijo) m.fijo = ed.fijo; if (ed.creado) m.creado = ed.creado; if (!m.nota) delete m.nota;
    hacer({ ['movimientos/' + ed.id]: m }, 'Movimiento cambiado', `${m.nota || B.cat[m.cat]?.nombre || 'Traspaso'}, ${eur(importe)}`);
  });
  const borraMov = m => { const u = { ['movimientos/' + m.id]: null }; if (m.fijo && B.fijos.some(f => f.auto && m.fijo.startsWith(f.id + '_'))) u['saltos/' + m.fijo] = true; hacer(u, 'Movimiento borrado', `${m.nota || B.cat[m.cat]?.nombre || ''} ${eur(Math.abs(m.importe))}`); };
  $('movB').onclick = () => { dM.close(); borraMov(ed); };

  /* ingreso recién apuntado → cómo se reparte */
  const dR = $('dlgRep');
  function abrirReparto(m) { if (document.querySelector('dialog[open]') || !$('ceremonia').hidden) return; $('drT').textContent = `Han entrado ${eur(m.importe)}`; $('drS').textContent = `Con lo que ya tenías son ${eur(S.total)}. Así se reparten:`; $('drL').innerHTML = reparto(); const r = F.repartir(B, hoy); $('drA').hidden = !(r.libre >= 5 && R.resta) && !(r.deudas.falta > 0); $('drA').textContent = r.deudas.falta > 0 ? 'Ajustar mis deudas' : 'Adelantar deudas'; $('drA').onclick = () => { dR.close(); abrirCap(!(r.deudas.falta > 0)); }; $('drM').hidden = !(r.libre >= 5 && B.metas.length); $('drM').onclick = () => { dR.close(); abrirAporta(B.metas.find(x => F.ahorrado(B, x.id) < x.objetivo) || B.metas[0], r.libre); }; abre(dR); }

  /* deudas según lo que de verdad se puede pagar */
  const dK = $('dlgCap'); let plan = null;
  function abrirCap(adelantar = false) {
    if (!B.cuentas.length) { A.ver('inicio'); return A.placa('Primero, cuánto tienes', 'Con eso calculo lo que puedes pagar', null, true); }
    if (!B.fijos.some(f => f.t === 'i')) { A.placa('Dime primero qué cobras', 'Con eso calculo lo que puedes pagar cada mes', null, true); return abrirFijo(null, { t: 'i', auto: false, nombre: 'Nómina', cat: 'nomina' }); }
    if (!R.proximo) return A.placa('No hay deudas pendientes', 'Ya está todo pagado', null, true); if (!B.L.ajustes) return A.placa('Falta la fecha de pago', 'Ponla en Deudas, «Cambiar fechas»', null, true);
    $('capV').value = num(F.paraVivir(B, hoy)); $('capR').value = num(B.reserva ?? 100); ponTipo(dK, adelantar ? 'antes' : 'cuotas'); abre(dK); verCap(); $('capT').focus();
  }
  function verCap() {
    limpia(dK); plan = null; $('capOk').disabled = true; const v = leerImporte($('capV').value), rs = $('capR').value.trim() ? leerImporte($('capR').value) : 0; if (!(v >= 0) || !(rs >= 0)) { $('capL').innerHTML = ''; $('capS').textContent = ''; return falla(dK, 'Escribe las dos cantidades en números, por ejemplo 12 y 100.', null); }
    const a = F.planMedida(B, hoy, { vivir: v, reserva: rs, adelantar: false }), b = F.planMedida(B, hoy, { vivir: v, reserva: rs, adelantar: true }), p = tipoDe(dK) === 'antes' ? b : a, fin = x => x.cabe ? `Libre el ${fTxt(F.aFecha(x.fin))}` : 'No llega a cubrirlo todo'; $('capA').textContent = fin(a); $('capB').textContent = fin(b);
    const mx = Math.max(...p.pagos.map(x => x.importe), 1); $('capL').innerHTML = p.pagos.slice(0, 24).map(x => `<li class="cat"><span>${cap(nMes(x.fecha.slice(0, 7)))} ${x.fecha.slice(0, 4)}</span><em>${eur(x.importe)}</em><i style="--w:${(x.importe / mx * 100).toFixed(1)}%"></i></li>`).join('');
    if (!p.cabe) { $('capS').textContent = ''; return falla(dK, p.pagos.length ? `Con lo que entra y sale, en 4 años quedarían sin pagar ${eur(p.falta)}. Baja los gastos fijos, sube lo que entra o necesita menos al día.` : 'Con lo que entra y sale ahora, no queda nada para deudas. Revisa tus fijos en Previsión.', null); }
    plan = p; $('capOk').disabled = false; const s0 = R.fin && fechaLocal(R.fin); $('capS').textContent = `Pagas ${eur(p.total)} en ${p.pagos.length === 1 ? 'un mes' : p.pagos.length + ' meses'} sin dejar de cubrir tus fijos ni tus ${eur(v)} al día${rs ? `, y siempre con ${eur(rs)} guardados` : ''}.${s0 && s0 !== p.fin ? ` Ahora acabarías el ${fTxt(R.fin)}.` : ''}`;
  }
  $('capV').addEventListener('input', verCap); $('capR').addEventListener('input', verCap); dK.addEventListener('change', e => { if (/^tipo/.test(e.target.name)) verCap(); });
  alEnviar(dK, () => { if (!plan) return false; const u = {}; for (const d of B.L.deudas) if (JSON.stringify(d.cuotas) !== JSON.stringify(plan.cuotas[d.id])) u[`deudas/${d.id}/cuotas`] = plan.cuotas[d.id]; if (plan.vivir !== B.vivir) u['banca/vivir'] = plan.vivir; if (plan.reserva !== B.reserva) u['banca/reserva'] = plan.reserva; const f = plan.fin; hacer(u, 'Plan a tu medida', `Libre el ${fTxt(F.aFecha(f))}`, false); });

  let trasCat = null, tCat = 'g'; const dC = $('dlgCat'); function nuevaCat(t, fn) { trasCat = fn; tCat = t; $('catN').value = ''; limpia(dC); dC.showModal(); $('catN').focus(); }
  alEnviar(dC, () => { const n = $('catN').value.trim(); if (!n) return falla(dC, 'Ponle un nombre.', $('catN')); const y = B.cats.find(x => x.t === tCat && F.llano(x.nombre) === F.llano(n)); if (y) return void trasCat(y.id); const id = 'p' + id9(); hacer({ ['categorias/' + id]: { nombre: n, t: tCat } }); trasCat(id); });

  const dF = $('dlgFijo'); let edF = null, catF = null, confirma = null;
  function abrirFijo(f = null, base = {}) {
    edF = f; const x = f || { t: 'g', cada: 'mes', auto: true, ...base }; catF = x.cat || null; $('fijT').textContent = f ? f.nombre : x.t === 'i' ? 'Lo que cobras' : 'Añadir algo fijo'; ponTipo(dF, x.t); $('fijN').value = x.nombre || ''; $('fijI').value = x.importe ? num(x.importe) : ''; $('fijC').value = x.cada; $('fijF').value = f ? F.siguiente(B, f, hoy) || f.desde : base.desde || hoy; $('fijA').checked = !!x.auto; opCuentas($('fijQ'), x.cuenta); $('fijQL').hidden = B.cuentas.length < 2; $('fijB').hidden = !f; chips($('fijCats'), x.t, catF); abre(dF); f ? $('fijT').focus() : $('fijN').focus();
  }
  dF.addEventListener('change', e => { if (/^tipo/.test(e.target.name)) { const t = tipoDe(dF); catF = adivina($('fijN').value, t); if (!edF) $('fijA').checked = t === 'g'; chips($('fijCats'), t, catF); } });
  $('fijN').addEventListener('input', () => { if (!edF) { catF = adivina($('fijN').value, tipoDe(dF)); marca($('fijCats'), catF); } });
  $('fijCats').addEventListener('click', e => { const c = e.target.closest('[data-chip]')?.dataset.chip; if (!c) return; if (c === '+') return nuevaCat(tipoDe(dF), id => { catF = id; chips($('fijCats'), tipoDe(dF), id); }); catF = c; marca($('fijCats'), c); });
  alEnviar(dF, () => {
    const t = tipoDe(dF), importe = F.leerCuenta($('fijI').value), nombre = $('fijN').value.trim(), desde = $('fijF').value; if (!nombre) return falla(dF, 'Ponle un nombre.', $('fijN')); if (!(importe > 0)) return falla(dF, 'Escribe el importe, por ejemplo 12,99.', $('fijI')); if (!/^\d{4}-\d\d-\d\d$/.test(desde)) return falla(dF, 'Elige cuándo toca la próxima vez.', $('fijF')); if (desde < F.masDias(hoy, -62)) return falla(dF, 'Pon la próxima vez que toca, no la primera de hace tiempo.', $('fijF'));
    const f = { t, nombre: nombre.slice(0, 60), importe, cat: catF || (t === 'i' ? 'otrosi' : 'otros'), cada: $('fijC').value, desde, auto: $('fijA').checked }; if ($('fijQ').value) f.cuenta = $('fijQ').value;
    // si no se toca la fecha, se conserva el ancla original: un 31 sigue siendo 31
    if (edF && desde === F.siguiente(B, edF, hoy) && f.cada === edF.cada) f.desde = edF.desde;
    hacer({ ['fijos/' + (edF?.id || 'r' + id9())]: f }, 'Guardado', `${f.nombre}: ${eur(importe)} ${F.CADA[f.cada].txt}`);
  });
  $('fijB').onclick = () => { dF.close(); hacer({ ['fijos/' + edF.id]: null }, 'Borrado', `${edF.nombre} ya no se repite`); };

  const dU = $('dlgCuenta'); let edU = null;
  function abrirCuenta(c = null) { edU = c; $('ctaT').textContent = c ? c.nombre : 'Añadir cuenta'; $('ctaN').value = c?.nombre || ''; $('ctaS').value = c ? num(S.por[c.id]) : ''; $('ctaH').textContent = c ? 'Si no cuadra con tu banco, pon el saldo real y se ajusta solo.' : 'Lo que hay ahora mismo. Lo que apuntes con fecha anterior no lo cambiará.'; $('ctaB').hidden = !c || B.cuentas.length < 2; abre(dU); c ? $('ctaT').focus() : $('ctaN').focus(); }
  alEnviar(dU, () => {
    const n = $('ctaN').value.trim(), raw = $('ctaS').value.trim(), neg = /^[-−]/.test(raw), s = raw ? F.leerCuenta(raw) : 0; if (!n) return falla(dU, 'Ponle un nombre.', $('ctaN')); if (Number.isNaN(s) || (neg && s > 0)) return falla(dU, 'Escribe el saldo en números, por ejemplo 1.250,40.', $('ctaS'));
    if (!edU) return void hacer({ ['cuentas/c' + id9()]: { nombre: n, inicial: s, desde: hoy, orden: Math.max(0, ...B.cuentas.map(x => x.orden)) + 1 } }, 'Cuenta añadida', `${n}: ${eur(s)}`);
    const d = cent(s) - cent(S.por[edU.id]), u = {}; if (n !== edU.nombre) u[`cuentas/${edU.id}/nombre`] = n; if (d) u['movimientos/' + id9()] = { t: d > 0 ? 'i' : 'g', cat: 'ajuste', importe: Math.abs(d) / 100, fecha: hoy, cuenta: edU.id, creado: Date.now() }; if (Object.keys(u).length) hacer(u, 'Cuenta al día', `${n}: ${eur(s)}`);
  });
  $('ctaB').onclick = () => { dU.close(); hacer({ ['cuentas/' + edU.id]: null }, 'Cuenta borrada', `${edU.nombre}. Sus movimientos se conservan`); };
  $('alta').addEventListener('submit', e => { e.preventDefault(); const b = $('altB').value.trim() ? F.leerCuenta($('altB').value) : 0, f = $('altE').value.trim() ? F.leerCuenta($('altE').value) : 0; if (Number.isNaN(b) || Number.isNaN(f) || !($('altB').value.trim() || $('altE').value.trim())) { $('altX').textContent = 'Escribe al menos una cantidad, por ejemplo 1.250,40.'; return; } $('altX').textContent = ''; const u = { 'cuentas/banco': { nombre: 'Banco', inicial: b, desde: hoy, orden: 1 } }; u['cuentas/efectivo'] = { nombre: 'Efectivo', inicial: f, desde: hoy, orden: 2 }; A.escribir(u); A.celebra(b + f); scrollTo({ top: 0, behavior: 'smooth' }); });

  const dE = $('dlgMeta'), dA = $('dlgAporta'); let edE = null;
  function abrirMeta(m = null) { edE = m; $('metT').textContent = m ? m.nombre : 'Añadir una meta'; $('metN').value = m?.nombre || ''; $('metO').value = m ? num(m.objetivo) : ''; $('metF').value = m?.fecha || ''; $('metI').value = m ? num(m.inicial) : ''; $('metIL').hidden = !!m; $('metB').hidden = !m; abre(dE); m ? $('metT').focus() : $('metN').focus(); }
  alEnviar(dE, () => { const n = $('metN').value.trim(), o = F.leerCuenta($('metO').value), i = $('metI').value.trim() ? F.leerCuenta($('metI').value) : 0; if (!n) return falla(dE, 'Ponle un nombre.', $('metN')); if (!(o > 0)) return falla(dE, 'Escribe cuánto quieres juntar.', $('metO')); if (!(i >= 0)) return falla(dE, 'Escribe lo que ya tienes en números.', $('metI')); const m = { nombre: n.slice(0, 40), objetivo: o, inicial: i, orden: edE?.orden || Math.max(0, ...B.metas.map(x => x.orden)) + 1 }; if ($('metF').value) m.fecha = $('metF').value; hacer({ ['metas/' + (edE?.id || 'm' + id9())]: m }, 'Meta guardada', `${n}: ${eur(o)}`); });
  $('metB').onclick = () => { dE.close(); const u = { ['metas/' + edE.id]: null }; for (const m of B.movs) if (m.t === 'm' && m.meta === edE.id) u['movimientos/' + m.id] = null; hacer(u, 'Meta borrada', 'Lo guardado vuelve a tus cuentas'); };
  function abrirAporta(m, x = 0) { edE = m; $('apoT').textContent = m.nombre; ponTipo(dA, 'mete'); $('apoI').value = x ? num(x) : ''; opCuentas($('apoC')); abre(dA); $('apoI').focus(); }
  alEnviar(dA, () => {
    const x = F.leerCuenta($('apoI').value), saca = tipoDe(dA) === 'saca', a = F.ahorrado(B, edE.id); if (!(x > 0)) return falla(dA, 'Escribe la cantidad, por ejemplo 50.', $('apoI')); if (saca && cent(x) > cent(a)) return falla(dA, `Ahí solo hay ${eur(a)}.`, $('apoI'));
    const cumple = !saca && cent(a) < cent(edE.objetivo) && cent(a) + cent(x) >= cent(edE.objetivo), m = edE; hacer({ ['movimientos/' + id9()]: { t: 'm', importe: saca ? -x : x, meta: m.id, fecha: hoy, cuenta: $('apoC').value, creado: Date.now() } }, saca ? 'Sacado de la meta' : 'Guardado', `${m.nombre}: ${eur(a + (saca ? -x : x))} de ${eur(m.objetivo)}`, saca); if (!saca) A.celebra(x, !cumple); if (cumple) A.ceremonia({ tipo: 'mes', n: eur(m.objetivo), t: `${m.nombre}, conseguido`, p: 'Lo dijiste y lo has hecho.', b: 'Seguir', banca: true });
  });

  const dP = $('dlgPresu'); function abrirPresu() { const h = [1, 2, 3].map(k => F.mes(B, F.masMeses(hoy.slice(0, 7) + '-01', -k).slice(0, 7))), con = h.filter(m => m.gastos).length || 1; $('preL').innerHTML = B.cats.filter(x => x.t === 'g').map(x => { const md = h.reduce((s, m) => s + (m.cats.find(q => q.id === x.id)?.importe || 0), 0) / con; return `<label>${esc(x.nombre)}<input type="text" inputmode="decimal" autocomplete="off" data-pre="${esc(x.id)}" value="${B.presupuestos[x.id] ? num(B.presupuestos[x.id]) : ''}" placeholder="${md >= 1 ? `sueles ${Math.round(md)}` : 'sin tope'}"></label>`; }).join(''); abre(dP); $('preT').focus(); }
  alEnviar(dP, () => { const u = {}; for (const i of $('preL').querySelectorAll('input')) { const v = i.value.trim() ? leerImporte(i.value) : 0; if (Number.isNaN(v)) return falla(dP, 'Hay un importe que no se entiende.', i); if (v !== (B.presupuestos[i.dataset.pre] || 0)) u['presupuestos/' + i.dataset.pre] = v || null; } if (Object.keys(u).length) hacer(u, 'Presupuestos guardados', 'Te aviso antes de pasarte'); });

  /* extracto del banco */
  const dX = $('dlgCSV'); let ext = null, txtCSV = '';
  $('csvF').addEventListener('change', async e => { const f = e.target.files[0]; if (!f) return; if (/\.(xlsx?|pdf|numbers)$/i.test(f.name)) { txtCSV = ''; ext = null; pon($('csvR'), ''); $('csvOk').disabled = true; return falla(dX, 'Ese formato no lo leo. En la web del banco, elige descargar en CSV.', null); } const b = await f.arrayBuffer(); txtCSV = new TextDecoder('utf-8').decode(b); if (txtCSV.includes('\ufffd')) txtCSV = new TextDecoder('windows-1252').decode(b); verCSV(); });
  $('csvC').addEventListener('change', () => txtCSV && verCSV());
  function verCSV() { limpia(dX); ext = F.leerExtracto(txtCSV, B, $('csvC').value); $('csvOk').disabled = !ext.nuevos?.length; if (ext.error) { pon($('csvR'), ''); return falla(dX, ext.error, null); } const o = [ext.repetidos && `${ext.repetidos} ya los tenías`, ext.moneda && `${ext.moneda} no están en euros y se saltan`, ext.malos && `${ext.malos} filas no se entienden`].filter(Boolean).join(', '); $('csvOk').textContent = ext.nuevos.length ? `Añadir ${ext.nuevos.length}` : 'Añadir'; pon($('csvR'), `<p><b>${ext.nuevos.length === 1 ? 'Un movimiento nuevo' : ext.nuevos.length + ' movimientos nuevos'}.</b> ${cap(o)}${o ? '.' : ''}</p><ul>${ext.nuevos.slice(0, 6).map(x => fila({ ...x.mov, id: x.id }).replace(/<button[^>]*>/, '<div class="mov">').replace('</button>', '</div>')).join('')}</ul>`); }
  alEnviar(dX, () => { if (!ext?.nuevos?.length) return false; const n = ext.nuevos, t = Date.now(); for (let i = 0; i < n.length; i += 400) if (i) A.escribir(Object.fromEntries(n.slice(i, i + 400).map((x, k) => ['movimientos/' + x.id, { ...x.mov, creado: t - i - k }]))); A.escribir(Object.fromEntries(n.slice(0, 400).map((x, k) => ['movimientos/' + x.id, { ...x.mov, creado: t - k }]))); A.placa(`${n.length} movimientos añadidos`, 'Revisa las categorías: aprendo de lo que corrijas', () => A.escribir(Object.fromEntries(n.map(x => ['movimientos/' + x.id, null]))), true); ymVisto = n.reduce((a, x) => x.mov.fecha > a ? x.mov.fecha : a, '').slice(0, 7); A.ver('mov'); });
  const baja = (txt, nombre, tipo) => { const u = URL.createObjectURL(new Blob([txt], { type: tipo })), a = document.createElement('a'); a.href = u; a.download = nombre; a.click(); setTimeout(() => URL.revokeObjectURL(u), 6e4); };
  $('expo').onclick = () => { if (!B.movs.length) return A.placa('Nada que exportar', 'Aún no hay movimientos', null, true); baja(F.exportar(B), `movimientos-${hoy}.csv`, 'text/csv;charset=utf-8'); A.placa('Archivo listo', 'Se abre con Excel o Google Sheets', null, true); };
  $('copia').onclick = () => { baja(JSON.stringify({ libreta: 1, fecha: hoy, datos: V }, null, 1), `libreta-${hoy}.json`, 'application/json'); A.placa('Copia guardada', 'Contiene toda tu libreta', null, true); };
  const RAMAS = ['ajustes', 'deudas', 'pagos', 'cuentas', 'movimientos', 'fijos', 'saltos', 'presupuestos', 'metas', 'categorias', 'banca'];
  $('resta').addEventListener('change', async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { const j = JSON.parse(await f.text()), d = j.libreta === 1 && j.datos; if (!d || typeof d !== 'object') throw 0; F.leerBanca(d); if (!confirm(`¿Cambiar toda tu libreta por la copia del ${fTxt(F.aFecha(j.fecha))}? Podrás deshacerlo justo después.`)) return; hacer(Object.fromEntries(RAMAS.map(k => [k, d[k] ?? null])), 'Copia recuperada', 'Todo está como en ese día'); } catch { A.placa('Ese archivo no es una copia', 'Elige uno guardado con «Guardar una copia»', null, true); } });
  $('cPagos').addEventListener('change', e => A.escribir({ 'banca/cuentaPagos': e.target.value }));

  /* ───────── toques ───────── */
  const sinMov = m => m.pago ? A.ver('deudas') : m.t === 'm' ? confirm('¿Borrar este movimiento de la meta? El dinero vuelve a la cuenta.') && borraMov(m) : abrirMov(m);
  document.querySelector('main').addEventListener('click', e => {
    const q = (s, k) => e.target.closest(s)?.dataset[k]; let x;
    if ((x = q('[data-mov]', 'mov'))) { const m = B.movs.find(y => y.id === x); return m && sinMov(m); }
    if ((x = q('[data-cat]', 'cat'))) { const en = !!e.target.closest('#mC'); if (!en) ymVisto = hoy.slice(0, 7); filtro = en && filtro === x ? null : x; $('mQ').value = ''; A.ver('mov', true); movimientos(); return void ($('mX').hidden || $('mQ').scrollIntoView({ block: 'start', behavior: A.quieto ? 'instant' : 'smooth' })); }
    if (q('[data-todas]', 'todas')) { todas = true; return movimientos(); }
    if ((x = q('[data-ym]', 'ym'))) { ymVisto = x; $('mQ').value = ''; return movimientos(); }
    if ((x = q('[data-cuenta]', 'cuenta'))) return abrirCuenta(B.cuentas.find(y => y.id === x));
    if ((x = q('[data-fijo]', 'fijo'))) return abrirFijo(B.fijos.find(y => y.id === x));
    if ((x = q('[data-aporta]', 'aporta'))) return B.cuentas.length ? abrirAporta(B.metas.find(y => y.id === x)) : A.ver('inicio');
    if ((x = q('[data-meta]', 'meta'))) return abrirMeta(B.metas.find(y => y.id === x));
    if ((x = q('[data-ir]', 'ir'))) return A.ver(x);
    if ((x = q('[data-res]', 'res'))) return resolver(x);
    if ((x = q('[data-nuevo]', 'nuevo'))) return { cuenta: () => abrirCuenta(), fijo: () => abrirFijo(), ingreso: () => abrirFijo(null, { t: 'i', auto: false }), meta: () => abrirMeta(), presu: abrirPresu, medida: () => abrirCap(), adelanta: () => abrirCap(true), vivir: () => abrirCap(), csv: () => { if (!B.cuentas.length) return A.ver('inicio'); txtCSV = ''; ext = null; $('csvF').value = ''; pon($('csvR'), ''); $('csvOk').disabled = true; $('csvOk').textContent = 'Añadir'; opCuentas($('csvC')); abre(dX); } }[x]?.();
  });
  function resolver(x) {
    const [q, ...z] = x.split(':'), id = z.join(':');
    if (q === 'av') { const a = F.avisos(B, hoy)[+id]; if (!a) return; if (a.tipo === 'medida') return abrirCap(); if (a.tipo === 'ingreso') return abrirFijo(null, { t: 'i', auto: false, nombre: 'Nómina', cat: 'nomina' }); if (a.tipo === 'cat') { ymVisto = hoy.slice(0, 7); filtro = a.cat; return A.ver('mov'); } return A.ver(a.tipo === 'deudas' ? 'deudas' : 'prev'); }
    const p = F.pendientes(B, hoy).find(y => y.id === id); if (!p) return;
    if (q === 'no') return hacer({ ['saltos/' + id]: true }, 'Entendido', `${p.f.nombre}: esta vez no cuenta`);
    if (q === 'otro') { confirma = p; $('conT').textContent = p.f.nombre; $('conI').value = num(p.f.importe); $('conF').value = hoy; abre($('dlgConf')); $('conI').select(); return; }
    apuntar({ ...F.movDeVez(p), cuenta: p.f.cuenta && nomCuenta(p.f.cuenta) ? p.f.cuenta : cuentaUsual() }, null, 'f_' + id);
  }
  alEnviar($('dlgConf'), () => { const x = F.leerCuenta($('conI').value); if (!(x > 0)) return falla($('dlgConf'), 'Escribe el importe, por ejemplo 850.', $('conI')); if (!/^\d{4}-\d\d-\d\d$/.test($('conF').value)) return falla($('dlgConf'), 'Elige una fecha.', $('conF')); apuntar({ ...F.movDeVez(confirma, x, $('conF').value), cuenta: confirma.f.cuenta && nomCuenta(confirma.f.cuenta) ? confirma.f.cuenta : cuentaUsual() }, null, 'f_' + confirma.id); });
  $('mQ').addEventListener('input', movimientos); $('mX').onclick = () => { filtro = null; movimientos(); };

  const api = {
    pintar(v, deNube) {
      V = v || {}; hoy = fechaLocal(); B = F.leerBanca(V); adivina = F.aprender(B); S = F.saldos(B, hoy); larga = F.prever(B, hoy, F.hastaDonde(B, hoy)); prev = larga.slice(0, F.HORIZONTE + 1); R = resumir(B.L);
      if (deNube && B.cuentas.length) { // lo automático se apunta solo; el identificador fijo evita duplicados entre móviles
        const u = {}; for (const p of F.pendientes(B, hoy)) if (p.f.auto) u['movimientos/f_' + p.id] = { ...F.movDeVez(p), cuenta: nomCuenta(p.f.cuenta) ? p.f.cuenta : B.cuentas[0].id, creado: Date.now() }; if (Object.keys(u).length) return void A.escribir(u);
      }
      api.vista(document.body.dataset.vista); opCuentas($('cPagos'), B.cuentaPagos); $('cPagosL').hidden = B.cuentas.length < 2; if ($('rQ').value) vistaRapida();
    },
    vista(v) { if (!B) return; if (v === 'inicio') inicio(); else if (v === 'mov') movimientos(); else if (v === 'prev') prevision(); },
    entra(v) { if (v !== 'mov') filtro = null; if (v !== 'prev') gastoDia = null; api.vista(v); },
    abrirMov: () => abrirMov(),
    /** cuotas para una deuda nueva, según los huecos que dejan las demás; o {aviso} */
    reparteNueva(importe) { if (!B.cuentas.length || !B.fijos.some(f => f.t === 'i')) return { aviso: 'Para calcularlo necesito saber cuánto tienes y cuánto cobras. Ponlo en Inicio.' }; const r = F.repartirNueva(B, hoy, importe); return !r ? { aviso: 'Antes pon la fecha de pago en «Cambiar fechas».' } : r.cabe ? r : { aviso: `Ahora mismo no te cabe: se quedarían sin pagar ${eur(r.falta)}.` }; }, cuentaPagos: () => B?.cuentaPagos || null, destino: () => $('bN').getBoundingClientRect(), hayCuentas: () => !!B?.cuentas.length,
  };
  return api;
}
