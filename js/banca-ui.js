// Pantallas de finanzas: Inicio, Movimientos, Previsión y sus formularios. Las cuentas las hace banca.js.
import * as F from './banca.js';
import { MESES, aNativa, cent, convertir, dinero, en, eur, fTxt, fechaLocal, moneda, resumir, simbolo, tasas } from './plan.js';
import { conDivisa, divisaDe, elegir, nombre as nomDivisa, num, ponDivisa, ponMonto, ponUsadas } from './divisas.js';

const $ = id => document.getElementById(id), cap = s => s ? s[0].toUpperCase() + s.slice(1) : s;
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const pon = (el, h) => { if (el._h !== h) { el._h = h; el.innerHTML = h; } };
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
  let V = {}, B = null, hoy = fechaLocal(), adivina = () => null, S = null, ymVisto = null, filtro = null, todas = false, extra = 0, prev = null, R = null, ymPlan = null;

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
    const v = m.t === 'm' ? -m.nat : m.t === 'i' ? m.nat : m.t === 't' ? null : -m.nat, otra = m.mon !== moneda() ? `<small>${eur(Math.abs(m.importe))}</small>` : '';
    return `<li><button type="button" class="mov" data-mov="${esc(m.id)}">${ico(m.t === 't' || m.t === 'm' ? m.t : m.cat)}<span><b>${esc(n)}</b><small>${esc(s)}</small></span><em class="${v > 0 ? 'mas' : ''}">${v === null ? en(m.nat, m.mon) : (v > 0 ? '+' : '−') + en(Math.abs(v), m.mon)}${otra}</em></button></li>`;
  }
  const barrasCat = (cs, max) => cs.map(x => `<li><button type="button" class="cat${filtro === x.id ? ' eleg' : ''}" data-cat="${esc(x.id)}" aria-pressed="${filtro === x.id}">${ico(x.id)}<span>${esc(x.nombre)}</span><em>${eur(x.importe)}</em><i style="--w:${Math.max(x.importe / max * 100, 1).toFixed(1)}%"></i></button></li>`).join('');

  /* ───────── cifra grande ───────── */
  let visto = 0, raf = 0;
  function cuenta(hasta) {
    cancelAnimationFrame(raf); const de = visto, t0 = performance.now(), f = v => { visto = v; $('bN').textContent = eur(v); }; if (A.quieto || document.hidden || de === hasta) return f(hasta);
    const paso = t => { const k = Math.min((t - t0) / 900, 1); if (k < 1) { f(Math.round(de + (hasta - de) * (1 - (1 - k) ** 4))); raf = requestAnimationFrame(paso); } else f(hasta); }; raf = requestAnimationFrame(paso);
  }

  /* ───────── inicio ───────── */
  const segunda = () => { const u = [B.moneda2, ...B.cuentas.map(c => c.mon), ...B.L.deudas.map(d => d.mon), 'NOK', 'EUR'].find(c => c && c !== moneda()); return u; };
  function inicio() {
    const hay = B.cuentas.length > 0; $('alta').hidden = hay; for (const x of document.querySelectorAll('[data-concuentas]')) x.hidden = !hay;
    const debe = R.resta, m2 = segunda(); $('bDiv').textContent = `${simbolo(moneda())} ${moneda()}`; $('bDiv').setAttribute('aria-label', `Ver todo en otra divisa. Ahora, ${nomDivisa(moneda())}`);
    $('bT').textContent = hay ? 'Tienes' : 'Tu dinero, claro'; $('bS').textContent = hay ? debe ? `y debes ${eur(debe)}` : 'y no debes nada' : 'Empieza diciendo cuánto tienes'; $('bL').hidden = !hay; $('bL').textContent = hay ? `Son ${en(convertir(S.total, moneda(), m2), m2, false)}` : '';
    if (!hay) { $('bN').textContent = ''; return; }
    cuenta(S.total);
    const av = F.avisos(B, hoy).filter(a => a.tipo !== 'ingreso'); $('resS').hidden = !av.length;
    pon($('res'), av.slice(0, 5).map((a, i) => `<li class="niv${a.nivel}"><span><b>${esc(a.t)}</b><small>${esc(a.s)}</small></span><div>${a.tipo === 'confirma' ? `<button type="button" data-res="si:${esc(a.p.id)}">Sí</button><button type="button" class="llano" data-res="otro:${esc(a.p.id)}">Otro importe</button><button type="button" class="llano" data-res="no:${esc(a.p.id)}">Esta vez no</button>` : `<button type="button" class="${a.nivel > 2 ? '' : 'llano'}" data-res="av:${i}">${esc(a.b)}</button>`}</div></li>`).join(''));
    pintaPlan();
    pon($('cuentas'), B.cuentas.map(x => `<li><button type="button" class="cta" data-cuenta="${esc(x.id)}"><b>${esc(x.nombre)}</b><em class="${S.por[x.id] < 0 ? 'mal' : ''}">${en(S.nat[x.id], x.mon)}${x.mon !== moneda() ? `<small>${eur(S.por[x.id])}</small>` : ''}</em></button></li>`).join('') + (B.metas.length ? `<li class="cta plano"><b>Guardado en metas</b><em>${eur(B.metas.reduce((s, m) => s + F.ahorrado(B, m.id), 0))}</em></li>` : ''));
    const u = B.movs.filter(m => m.fecha <= hoy).slice(0, 5); pon($('ult'), u.length ? u.map(fila).join('') : '<li class="vacio">Lo que gastes y cobres irá saliendo aquí.</li>');
  }

  /* la cuenta del mes, línea a línea: cada una se toca y se cambia */
  const PRE = [['super', 'Comida'], ['casa', 'Alquiler'], ['suministros', 'Luz e internet'], ['transporte', 'Transporte'], ['bares', 'Salir'], ['ocio', 'Ocio'], ['subs', 'Suscripciones'], ['salud', 'Salud'], ['ropa', 'Ropa']];
  const recibo = c => {
    const l = (ic, n, s, v, d, cl = '') => `<li><${d ? `button type="button" ${d}` : 'div'} class="rl ${cl}">${ico(ic)}<span>${n}${s ? `<small>${s}</small>` : ''}</span><em>${v}</em></${d ? 'button' : 'div'}></li>`, f = x => fTxt(F.aFecha(x), false), suyo = x => { const o = x.veces === 1 ? B.fijos.find(q => q.id === x.id) : x.tipo.startsWith('m') ? B.movs.find(q => q.id === x.id) : null; return o && o.mon !== moneda() ? `, ${en(Math.abs(o.nat), o.mon)}` : ''; };
    return l('banco', c.ym === hoy.slice(0, 7) ? 'Tienes ahora' : 'Empiezas con', '', (c.ini < 0 ? '−' : '') + eur(Math.abs(c.ini)), c.ym === hoy.slice(0, 7) ? 'data-bajar="cuentas"' : '', 'base') +
      c.lineas.map(x => { const mas = x.tipo === 'i' || x.tipo === 'mi', v = (mas ? '+' : '−') + eur(x.importe);
        if (x.tipo === 'sobre') return l(x.cat, esc(x.nombre), x.va ? `Llevas ${eur(x.va)} de ${eur(x.tope)}` : `${en(B.presupuestos[x.id].nat, B.presupuestos[x.id].mon)} al mes`, v, `data-sobre="${esc(x.id)}"`);
        if (x.tipo === 'deuda') return l('deudas', 'Deudas', f(x.fecha), v, 'data-ir="deudas"');
        return l(x.cat, esc(x.nombre) + (x.veces > 1 ? `, ${x.veces} veces` : ''), f(x.fecha) + suyo(x), v, x.tipo === 'i' || x.tipo === 'fijo' ? `data-fijo="${esc(x.id)}"` : `data-mov="${esc(x.id)}"`, mas ? 'mas' : ''); }).join('') +
      l(c.fin < 0 ? 'ajuste' : 'ayudas', c.fin < 0 ? 'Te faltan' : 'Te quedan', `Al acabar ${nMes(c.ym)}`, eur(Math.abs(c.fin)), '', c.fin < 0 ? 'fin falta' : 'fin');
  };
  let sentido = 0;
  function pintaPlan() {
    const y0 = hoy.slice(0, 7); if (!ymPlan || ymPlan < y0) ymPlan = y0; const n = (+ymPlan.slice(0, 4) - +y0.slice(0, 4)) * 12 + +ymPlan.slice(5) - +y0.slice(5), c = F.cuentaMeses(B, hoy, n)[n];
    $('plMes').textContent = cap(nMes(ymPlan)) + (ymPlan.slice(0, 4) !== y0.slice(0, 4) ? ' ' + ymPlan.slice(0, 4) : ''); $('plAnt').disabled = n === 0; $('plSig').disabled = n >= 60;
    pon($('recibo'), recibo(c)); if (sentido && !A.quieto) $('recibo').animate([{ transform: `translateX(${sentido * 28}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 260, easing: 'cubic-bezier(.2,.9,.25,1)' }); sentido = 0;
    const tiene = new Set([...Object.keys(B.presupuestos), ...B.fijos.filter(f => f.t === 'g').map(f => f.cat)]), falta = PRE.filter(([id]) => !tiene.has(id));
    pon($('plMas'), (B.fijos.some(f => f.t === 'i') ? '' : '<button type="button" class="lleno" data-nuevo="ingreso">Lo que cobro</button>') + falta.map(([id, n]) => `<button type="button" data-sobre="${id}">${ico(id)}${n}</button>`).join('') + '<button type="button" data-sobre="+">Otro gasto</button>');
    $('plArr').hidden = !(c.fin < 0 && R.resta);
  }
  const mover = d => { sentido = d; ymPlan = F.masMeses(ymPlan + '-01', d).slice(0, 7); pintaPlan(); };
  $('plAnt').onclick = () => mover(-1); $('plSig').onclick = () => mover(1); $('bDiv').onclick = () => elegir(moneda(), c => cambiaDivisa(c)); $('bL').onclick = () => cambiaDivisa(segunda());
  function cambiaDivisa(c) { if (c === moneda()) return; const de = moneda(); hacer({ 'banca/moneda': c, 'banca/moneda2': de }, `Divisa: ${nomDivisa(c).toLowerCase()}`, `${dinero(1, 'EUR')} = ${dinero(tasas()[c], c, true)}`.replace(/^1.€ = 1.€$/, 'Cada importe sigue guardado en su divisa')); }

  const cifras = (M, vivo) => `<div><dt>Entra</dt><dd>${eur(M.ingresos)}</dd></div><div><dt>Sale</dt><dd>${eur(M.gastos)}</dd></div><div><dt>${vivo ? 'Hasta hoy' : M.neto < 0 ? 'Te faltó' : 'Te sobró'}</dt><dd class="${vivo ? '' : M.neto < 0 ? 'mal' : 'bien'}">${vivo && M.neto ? M.neto < 0 ? '−' : '+' : ''}${eur(Math.abs(M.neto))}</dd></div>`;

  /* ───────── movimientos ───────── */
  function movimientos() {
    const yms = F.mesesVistos(B, hoy); if (!yms.includes(ymVisto)) ymVisto = hoy.slice(0, 7);
    const Ms = yms.map(y => F.mes(B, y)), max = Math.max(1, ...Ms.flatMap(m => [m.ingresos, m.gastos]));
    pon($('mBar'), Ms.map(m => `<button type="button" data-ym="${m.ym}" aria-pressed="${m.ym === ymVisto}" aria-label="${cap(nMes(m.ym))} ${m.ym.slice(0, 4)}: entra ${eur(m.ingresos)}, sale ${eur(m.gastos)}"><span><i class="in" style="height:${m.ingresos / max * 100}%"></i><i class="ga" style="height:${m.gastos / max * 100}%"></i></span>${nMes(m.ym).slice(0, 3)}</button>`).join(''));
    if (!$('mBar')._ya) { $('mBar')._ya = true; $('mBar').scrollLeft = 1e5; }
    const M = Ms[yms.indexOf(ymVisto)]; $('mT').textContent = `${cap(nMes(ymVisto))}${ymVisto.slice(0, 4) !== hoy.slice(0, 4) ? ' ' + ymVisto.slice(0, 4) : ''}`; pon($('mF'), cifras(M, ymVisto === hoy.slice(0, 7)));
    const corta = !todas && M.cats.length > 6 && !M.cats.slice(5).some(x => x.id === filtro); pon($('mC'), barrasCat(corta ? M.cats.slice(0, 5) : M.cats, M.cats[0]?.importe || 1) + (corta ? `<li><button type="button" class="llano" data-todas="1">Ver las otras ${M.cats.length - 5}</button></li>` : '') + (M.catsI.length ? `<li class="sep">De dónde viene</li>${barrasCat(M.catsI, M.catsI[0].importe)}` : ''));
    const q = F.llano($('mQ').value), casa = m => !q || F.llano([m.nota, B.cat[m.cat]?.nombre, nomCuenta(m.cuenta), num(m.nat), m.mon, B.metas.find(x => x.id === m.meta)?.nombre].join(' ')).includes(q);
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
      $('pG').max = Math.max(20, Math.ceil(convertir(100, 'EUR') / 50) * 50); $('pG').step = Math.max(1, Math.round(convertir(1, 'EUR'))); $('pG').value = extra;
      dibujar();
    }
    const orden = B.fijos.map(f => ({ f, s: F.siguiente(B, f, hoy) })).sort((a, b) => (a.s || '9') < (b.s || '9') ? -1 : 1), mi = B.fijos.filter(f => f.t === 'i').reduce((s, f) => s + F.porMes(f), 0), mg = B.fijos.filter(f => f.t === 'g').reduce((s, f) => s + F.porMes(f), 0), su = F.suscripciones(B);
    pon($('fijos'), orden.length ? orden.map(({ f, s }) => `<li><button type="button" class="mov" data-fijo="${esc(f.id)}">${ico(f.cat)}<span><b>${esc(f.nombre)}</b><small>${cap(F.CADA[f.cada].txt)}${s ? `, el próximo el ${fTxt(F.aFecha(s), false)}` : ''}</small></span><em class="${f.t === 'i' ? 'mas' : ''}">${f.t === 'i' ? '+' : '−'}${en(f.nat, f.mon)}${f.mon !== moneda() ? `<small>${eur(f.importe)}</small>` : ''}</em></button></li>`).join('') : '<li class="vacio">Nómina, alquiler, móvil, suscripciones: apúntalos una vez y se cuentan solos.</li>');
    $('fijS').textContent = orden.length ? `Al mes entran ${eur(mi)} y salen ${eur(mg)}.${su ? ` Solo en suscripciones se te van ${eur(su)} al año.` : ''}` : '';
    pon($('metas'), B.metas.map(m => { const a = F.ahorrado(B, m.id), p = m.objetivo ? Math.min(a / m.objetivo, 1) : 0, q = m.fecha ? Math.max(1, Math.ceil(F.entre(hoy, m.fecha) / 30.4)) : 0; return `<li class="meta${p >= 1 ? ' lista' : ''}"><button type="button" data-meta="${esc(m.id)}"><b>${esc(m.nombre)}</b><em>${eur(a)} de ${eur(m.objetivo)}</em><i style="--w:${(Math.max(p, 0) * 100).toFixed(1)}%"></i><small>${p >= 1 ? 'Conseguida' : m.fecha ? m.fecha < hoy ? 'Se ha pasado la fecha' : `${eur(Math.ceil((m.objetivo - a) / q))} al mes hasta el ${fTxt(F.aFecha(m.fecha))}` : `Faltan ${eur(m.objetivo - a)}`}</small></button><button type="button" class="llano" data-aporta="${esc(m.id)}">Meter o sacar</button></li>`; }).join('') || '<li class="vacio">Un colchón, un viaje, una moto: aparta dinero sin que cuente como gastable.</li>');
  }
  function dibujar() {
    const g = $('pG').valueAsNumber || 0, W = $('pC').clientWidth || 340, H = 210, a0 = 14, b0 = 26; $('pGV').textContent = `${eur(g)} más al día`;
    curva = prev.map((p, d) => ({ ...p, y: p.saldo - g * d })); const mx = Math.max(...curva.map(c => c.y), 1), mn = Math.min(...curva.map(c => c.y), 0), X = d => d / (curva.length - 1) * (W - 16) + 8, Y = v => a0 + (mx - v) / (mx - mn) * (H - a0 - b0), l = curva.map((c, d) => `${d ? 'L' : 'M'}${X(d).toFixed(1)} ${Y(c.y).toFixed(1)}`).join(''), z = Y(0);
    const meses = curva.map((c, d) => c.fecha.slice(8) === '01' ? `<path d="M${X(d)} ${a0}V${H - b0}" class="gr"/><text x="${X(d) + 4}" y="${H - 7}">${nMes(c.fecha.slice(0, 7)).slice(0, 3)}</text>` : '').join('');
    const pts = curva.map((c, d) => { const n = c.ev.reduce((s, e) => s + (e.t === 'i' ? 1 : -1) * e.importe, 0); return Math.abs(n) >= Math.max((mx - mn) * .04, 1) ? `<circle cx="${X(d)}" cy="${Y(c.y)}" r="4.500" class="${n > 0 ? 'in' : 'ga'}"/>` : ''; }).join('');
    $('pC').innerHTML = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><defs><clipPath id="arr"><rect width="${W}" height="${z}"/></clipPath><clipPath id="aba"><rect y="${z}" width="${W}" height="${H}"/></clipPath><linearGradient id="deg" x2="0" y2="1"><stop stop-color="#ffd88a" stop-opacity=".32"/><stop offset="1" stop-color="#ffd88a" stop-opacity="0"/></linearGradient></defs>${meses}<path d="${l}L${X(curva.length - 1)} ${z}L${X(0)} ${z}Z" fill="url(#deg)" clip-path="url(#arr)"/><path d="${l}L${X(curva.length - 1)} ${z}L${X(0)} ${z}Z" class="rojo" clip-path="url(#aba)"/><path d="M8 ${z}H${W - 8}" class="cero"/><path d="${l}" class="li" clip-path="url(#arr)"/><path d="${l}" class="li mal" clip-path="url(#aba)"/>${pts}<g id="mira"><path d="M0 ${a0}V${H - b0}"/><circle r="5.500"/></g></svg>`;
    dibujar.g = { X, Y, W }; const i = curva.findIndex(c => c.y < -.004), min = curva.reduce((a, c) => c.y < a.y ? c : a);
    $('pD').textContent = i >= 0 ? `${g ? `Gastando ${eur(g)} más al día, t` : 'Con lo que has apuntado, t'}e quedas a cero el ${fTxt(F.aFecha(curva[i].fecha), false)}.` : `${g ? `Gastando ${eur(g)} más al día, ` : 'Con lo que has apuntado, '}llegas bien. Tu punto más justo es el ${fTxt(F.aFecha(min.fecha), false)}, con ${eur(Math.round(min.y))}.`; $('pD').classList.toggle('mal', i >= 0);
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
  $('pG').addEventListener('input', () => { extra = $('pG').valueAsNumber; dibujar(); });
  new ResizeObserver(() => { if (B?.cuentas.length && $('pC').clientWidth && dibujar.g?.W !== $('pC').clientWidth) prevision(); }).observe($('pC'));

  $('fPer').addEventListener('submit', e => {
    e.preventDefault(); const n = F.leerCuenta($('perV').value), o = $('perR'); if (!(n > 0)) { o.className = 'mal'; o.textContent = 'Escribe cuánto cuesta, por ejemplo 350.'; return; }
    const r = F.permitir(B, hoy, convertir(n, divisaDe($('perV')))), f = x => fTxt(F.aFecha(x)); o.className = r.r === 'si' ? 'bien' : 'mal';
    o.textContent = r.r === 'si' ? `Sí. Pagando todo lo que tienes apuntado, tu día más justo sería el ${f(r.fecha)}, con ${eur(r.queda)}.` : `Ahora no: el ${f(r.fecha)} te faltarían ${eur(r.falta)}. ${r.cuando ? `Si esperas al ${f(r.cuando)}, sí.` : 'Y en los próximos meses tampoco lo veo.'}`;
  });

  /* ───────── apuntar deprisa ───────── */
  let leido = null;
  function vistaRapida() { const x = leido = F.leerFrase($('rQ').value, hoy, adivina), o = $('rV'); o.className = x?.error ? 'mal' : ''; o.textContent = !x ? '' : x.error ? x.error : x.falta ? 'Falta el importe' : `${x.t === 'i' ? 'Ingreso' : 'Gasto'} de ${dinero(x.importe, x.mon, true)}${x.mon !== moneda() ? ` (${dinero(convertir(x.importe, x.mon))})` : ''}, ${B.cat[x.cat]?.nombre}, ${dia(x.fecha).toLowerCase()}${x.cada ? `, ${F.CADA[x.cada].txt}` : ''}`; }
  $('rQ').addEventListener('input', vistaRapida);
  $('rapida').addEventListener('submit', e => {
    e.preventDefault(); vistaRapida(); const x = leido; if (!x) return abrirMov(); if (x.error || x.falta) { $('rQ').focus(); return; }
    apuntar({ t: x.t, importe: x.importe, mon: x.mon, cat: x.cat, nota: x.nota, fecha: x.fecha, cuenta: cuentaUsual(x.mon) }, x.cada); $('rQ').value = ''; vistaRapida(); $('rQ').blur();
  });
  const cuentaUsual = mon => { const u = B.cuentas.find(x => x.id === lee('libreta_cuenta')); return (mon && u?.mon !== mon ? B.cuentas.find(x => x.mon === mon)?.id : null) || u?.id || B.cuentas[0]?.id || null; };
  /* lo que se guarda: el importe en su divisa, el cambio de ese día y lo que mueve en la cuenta si va en otra */
  function sellar(m) { const mon = m.mon || 'EUR', c = B.cuentas.find(x => x.id === m.cuenta), d = B.cuentas.find(x => x.id === m.destino), o = { ...m }; delete o.mon; conDivisa(o, mon); if (mon !== 'EUR') o.tc = tasas()[mon]; if (c && c.mon !== mon) o.ec = convertir(m.importe, mon, c.mon); if (d && d.mon !== mon && !(o.ed > 0)) o.ed = convertir(m.importe, mon, d.mon); return o; }
  function apuntar(m, cada, id = null) {
    const u = {}, mid = id || id9(), limpio = Object.fromEntries(Object.entries({ ...sellar(m), creado: Date.now() }).filter(([, v]) => v !== null && v !== undefined && v !== '')), n = m.nota || B.cat[m.cat]?.nombre, val = en(m.importe, m.mon || 'EUR');
    if (cada) { const fid = 'r' + id9(); u['fijos/' + fid] = conDivisa({ t: m.t, nombre: n, importe: m.importe, cat: m.cat, cada, desde: m.fecha, auto: m.t === 'g', ...(m.cuenta && { cuenta: m.cuenta }) }, m.mon || 'EUR'); if (m.fecha <= hoy) limpio.fijo = `${fid}_${m.fecha}`; }
    if (!cada || m.fecha <= hoy) u['movimientos/' + mid] = limpio;
    hacer(u); const vuelta = () => A.escribir(Object.fromEntries(Object.keys(u).map(k => [k, null])));
    if (m.t === 'i') { A.celebra(convertir(m.importe, m.mon || 'EUR', 'EUR')); $('drD').onclick = () => { dR.close(); vuelta(); }; if (m.fecha <= hoy) setTimeout(() => abrirReparto(val), A.quieto ? 0 : 1500); A.placa(`Entran ${val}`, `${n}. Ahora tienes ${eur(S.total)}`, vuelta); }
    else { A.sonar('gasto'); const p = B.presupuestos[m.cat], q = p && m.t === 'g' && m.fecha.slice(0, 7) === hoy.slice(0, 7) ? cent(p.importe) - cent(F.gastadoEn(B, m.cat, hoy.slice(0, 7))) : null; A.placa(m.t === 't' ? 'Traspaso apuntado' : `Apuntado: ${val}`, m.t === 't' ? `De ${nomCuenta(m.cuenta)} a ${nomCuenta(m.destino)}` : q === null ? n : q >= 0 ? `En ${B.cat[m.cat].nombre.toLowerCase()} te quedan ${eur(q / 100)} este mes` : `En ${B.cat[m.cat].nombre.toLowerCase()} te has pasado ${eur(-q / 100)}`, vuelta, true); }
  }

  /* ───────── formularios ───────── */
  const falla = (f, t, c) => { f.querySelector('.err').textContent = t; c?.setAttribute('aria-invalid', 'true'); c?.focus(); return false; };
  const limpia = f => { f.querySelector('.err').textContent = ''; for (const x of f.querySelectorAll('[aria-invalid]')) x.removeAttribute('aria-invalid'); };
  const abre = d => { limpia(d); $('placa').classList.remove('ve'); d.showModal(); d.scrollTop = 0; };
  const alEnviar = (d, fn) => d.querySelector('form').addEventListener('submit', e => { e.preventDefault(); limpia(d); if (fn() !== false) d.close(); });
  const opCuentas = (s, v) => { s.innerHTML = B.cuentas.map(x => `<option value="${esc(x.id)}">${esc(x.nombre)}${B.cuentas.some(y => y.mon !== x.mon) ? ` (${x.mon})` : ''}</option>`).join(''); s.value = v && B.cuentas.some(x => x.id === v) ? v : cuentaUsual() || ''; };
  const chips = (el, t, eleg, corto) => { const u = {}; for (const m of B.movs) if (m.cat) u[m.cat] = (u[m.cat] || 0) + 1; el.innerHTML = [...B.cats].filter(x => x.t === t).sort((a, b) => /^otros/.test(a.id) - /^otros/.test(b.id) || (u[b.id] || 0) - (u[a.id] || 0)).map(x => `<button type="button" role="radio" aria-checked="${x.id === eleg}" data-chip="${esc(x.id)}">${ico(x.id)}${esc(x.nombre)}</button>`).join('') + '<button type="button" data-chip="+">Nueva categoría</button>'; };
  const marca = (el, id) => { for (const b of el.querySelectorAll('[role=radio]')) b.setAttribute('aria-checked', b.dataset.chip === id); };
  const tipoDe = d => d.querySelector('[name^=tipo]:checked').value, ponTipo = (d, t) => { d.querySelector(`[name^=tipo][value=${t}]`).checked = true; };

  let ed = null, cat = null, manual = false; const dM = $('dlgMov');
  function abrirMov(m = null, base = {}) {
    if (!B.cuentas.length) { A.ver('inicio'); $('altB').focus(); return A.placa('Primero, cuánto tienes', 'Después ya puedes apuntar movimientos', null, true); }
    ed = m; const x = m || { t: 'g', fecha: hoy, ...base }; manual = !!m || !!base.cat; cat = x.cat || null; $('movT').textContent = m ? 'Cambiar movimiento' : 'Apuntar'; ponTipo(dM, x.t === 'm' ? 'g' : x.t);
    ponMonto($('movI'), x.nat, x.mon); ponMonto($('movL'), x.ed || null, 'EUR', true); $('movN').value = x.nota || ''; $('movF').value = x.fecha; opCuentas($('movC'), x.cuenta); opCuentas($('movD'), x.destino || B.cuentas.find(c => c.id !== $('movC').value)?.id);
    $('movR').value = ''; $('movRL').hidden = !!m; $('movB').hidden = !m; tipoMov(); pintaFrec(); abre(dM); if (!m) $('movI').focus(); else $('movT').focus();
  }
  function tipoMov() { const t = tipoDe(dM), tr = t === 't'; if (!B.cats.some(x => x.id === cat && x.t === t)) { cat = null; manual = false; } $('movCats').hidden = $('movNL').hidden = tr; $('movDL').hidden = !tr; $('movRL').hidden = !!ed || tr; verCambio(); dM.querySelector('[value=t]').closest('label').hidden = B.cuentas.length < 2; if (!tr) { if (!manual) cat = adivina($('movN').value, t); chips($('movCats'), t, cat); } }
  function pintaFrec() { // repetir lo de siempre con un toque
    const c = {}; if (!ed) for (const m of B.movs.slice(0, 400)) if (m.t === 'g' && m.nota && !m.pago && !m.fijo) { const k = F.llano(m.nota); (c[k] ??= { n: 0, m }).n++; }
    const l = Object.values(c).filter(x => x.n > 1).sort((a, b) => b.n - a.n).slice(0, 4); $('movFr').hidden = !l.length; $('movFr').innerHTML = l.map(x => `<button type="button" data-frec="${esc(x.m.id)}">${esc(x.m.nota)} ${en(x.m.nat, x.m.mon)}</button>`).join('');
  }
  function verCambio() { // si la cuenta va en otra divisa, se dice cuánto es allí
    const x = F.leerCuenta($('movI').value), mon = divisaDe($('movI')), c = B.cuentas.find(y => y.id === $('movC').value), d = B.cuentas.find(y => y.id === $('movD').value), tr = tipoDe(dM) === 't', q = tr && d && d.mon !== mon;
    $('movK').textContent = x > 0 && c && c.mon !== mon ? `En ${c.nombre} son ${dinero(convertir(x, mon, c.mon), c.mon, true)}, al cambio de hoy.` : x > 0 && mon !== moneda() ? `Son ${dinero(convertir(x, mon))}.` : ''; $('movLL').hidden = !q; if (q) { ponDivisa($('movL'), d.mon, true); $('movL').placeholder = x > 0 ? num(convertir(x, mon, d.mon)) : '0'; }
  }
  dM.addEventListener('input', verCambio); dM.addEventListener('divisa', verCambio);
  dM.addEventListener('change', e => { if (/^tipo/.test(e.target.name)) tipoMov(); else verCambio(); });
  $('movN').addEventListener('input', () => { if (!manual) { cat = adivina($('movN').value, tipoDe(dM)); marca($('movCats'), cat); } });
  $('movFr').addEventListener('click', e => { const m = B.movs.find(x => x.id === e.target.closest('[data-frec]')?.dataset.frec); if (m) { ponMonto($('movI'), m.nat, m.mon); $('movN').value = m.nota; cat = m.cat; manual = true; marca($('movCats'), cat); } });
  $('movCats').addEventListener('click', e => { const c = e.target.closest('[data-chip]')?.dataset.chip; if (!c) return; if (c === '+') return nuevaCat(tipoDe(dM), id => { cat = id; manual = true; chips($('movCats'), tipoDe(dM), cat); }); cat = c; manual = true; marca($('movCats'), c); });
  alEnviar(dM, () => {
    const t = tipoDe(dM), importe = F.leerCuenta($('movI').value), fecha = $('movF').value, cuenta = $('movC').value;
    if (!(importe > 0) || importe > 1e8) return falla(dM, 'Escribe el importe, por ejemplo 12,50.', $('movI')); if (!/^\d{4}-\d\d-\d\d$/.test(fecha) || fecha < '2000') return falla(dM, 'Elige una fecha.', $('movF'));
    if (t === 't' && $('movD').value === cuenta) return falla(dM, 'Elige dos cuentas distintas.', $('movD'));
    guarda('libreta_cuenta', cuenta); const mon = divisaDe($('movI')), ll = t === 't' && !$('movLL').hidden && $('movL').value.trim() ? F.leerCuenta($('movL').value) : 0; if (Number.isNaN(ll)) return falla(dM, 'Escribe en números lo que ha llegado.', $('movL')); const m = { t, importe, mon, fecha, cuenta, ...(ll > 0 && { ed: ll }), ...(t === 't' ? { destino: $('movD').value } : { cat: cat || (t === 'i' ? 'otrosi' : 'otros'), nota: $('movN').value.trim().slice(0, 80) }) };
    if (!ed) return void apuntar(m, t !== 't' && $('movR').value || null); if (ed.fijo) m.fijo = ed.fijo; if (ed.creado) m.creado = ed.creado; if (!m.nota) delete m.nota;
    const g = sellar(m); if (ed.mon === mon && ed.tc) { g.tc = ed.tc; if (cent(ed.nat) === cent(importe) && ed.cuenta === cuenta && ed.ec !== null) g.ec = ed.ec; } hacer({ ['movimientos/' + ed.id]: g }, 'Movimiento cambiado', `${m.nota || B.cat[m.cat]?.nombre || 'Traspaso'}, ${en(importe, mon)}`);
  });
  const borraMov = m => { const u = { ['movimientos/' + m.id]: null }; if (m.fijo && B.fijos.some(f => f.auto && m.fijo.startsWith(f.id + '_'))) u['saltos/' + m.fijo] = true; hacer(u, 'Movimiento borrado', `${m.nota || B.cat[m.cat]?.nombre || ''} ${en(Math.abs(m.nat), m.mon)}`); };
  $('movB').onclick = () => { dM.close(); borraMov(ed); };

  /* «¿cuánto al mes en comida?»: un solo formulario para cualquier gasto del mes */
  const dS = $('dlgSobre'); let catS = null; const GOLPE = ['casa', 'suministros', 'subs', 'banco'];
  function abrirSobre(id) {
    if (id === '+') { catS = null; chips($('sobCats'), 'g', null, true); $('sobCats').hidden = false; $('sobT').textContent = 'Otro gasto del mes'; } else { catS = id; $('sobCats').hidden = true; $('sobT').textContent = PRE.find(x => x[0] === id)?.[1] || B.cat[id]?.nombre; }
    const p = B.presupuestos[id]; ponMonto($('sobI'), p?.nat, p?.mon); $('sobD').value = '1'; ponTipo(dS, p || !GOLPE.includes(id) ? 'poco' : 'golpe'); $('sobB').hidden = !p; dS.querySelector('.seg3').hidden = !!p; verSobre(); abre(dS); id === '+' ? $('sobT').focus() : $('sobI').focus();
  }
  function verSobre() { const g = tipoDe(dS) === 'golpe'; $('sobDL').hidden = !g; $('sobH').textContent = g ? 'Ese día se descuenta entero, todos los meses.' : 'Cada gasto que apuntes de esto se va restando, y ves cuánto te queda.'; }
  dS.addEventListener('change', e => { if (/^tipo/.test(e.target.name)) verSobre(); });
  $('sobCats').addEventListener('click', e => { const c = e.target.closest('[data-chip]')?.dataset.chip; if (!c) return; if (c === '+') return nuevaCat('g', id => { catS = id; chips($('sobCats'), 'g', id, true); }); catS = c; marca($('sobCats'), c); const p = B.presupuestos[c]; if (p) ponMonto($('sobI'), p.nat, p.mon); if (!p) ponTipo(dS, GOLPE.includes(c) ? 'golpe' : 'poco'); verSobre(); });
  alEnviar(dS, () => {
    if (!catS) return falla(dS, 'Elige de qué es el gasto.', $('sobCats').querySelector('button')); const x = F.leerCuenta($('sobI').value), mon = divisaDe($('sobI')); if (!(x > 0)) return falla(dS, 'Escribe cuánto es, por ejemplo 300.', $('sobI')); const n = PRE.find(p => p[0] === catS)?.[1] || B.cat[catS].nombre;
    if (tipoDe(dS) === 'poco') return void hacer({ ['presupuestos/' + catS]: conDivisa({ importe: x }, mon) }, `${n}: ${en(x, mon)} al mes`, 'Lo tienes en la cuenta de cada mes');
    const d = Math.round(+$('sobD').value); if (!(d >= 1 && d <= 31)) return falla(dS, 'Pon un día del 1 al 31.', $('sobD')); const y = hoy.slice(0, 7), este = `${y}-${String(Math.min(d, F.diasMes(y))).padStart(2, '0')}`, desde = este >= hoy ? este : F.masMeses(y + '-01', 1, d);
    hacer({ ['fijos/r' + id9()]: conDivisa({ t: 'g', nombre: n, importe: x, cat: catS, cada: 'mes', desde, auto: true, ...(cuentaUsual() && { cuenta: cuentaUsual() }) }, mon) }, `${n}: ${en(x, mon)} al mes`, `El próximo, el ${fTxt(F.aFecha(desde), false)}`);
  });
  $('sobB').onclick = () => { dS.close(); hacer({ ['presupuestos/' + catS]: null }, 'Quitado de tu mes', B.cat[catS]?.nombre); };
  /* ingreso recién apuntado → cómo queda el mes */
  const dR = $('dlgRep');
  function abrirReparto(val) { if (document.querySelector('dialog[open]') || !$('ceremonia').hidden) return; const c = F.cuentaMeses(B, hoy, 1), i = c[0].lineas.length || !c[1].lineas.length ? 0 : 1; $('drT').textContent = `Han entrado ${val}`; $('drS').textContent = `Así queda tu ${nMes(c[i].ym)}:`; $('drL').innerHTML = recibo(c[i]).replace(/<button type="button"[^>]*class/g, '<div class').replace(/<\/button>/g, '</div>'); $('drA').hidden = !R.resta; $('drA').onclick = () => { dR.close(); abrirCap(); }; $('drM').hidden = !B.metas.length; $('drM').onclick = () => { dR.close(); abrirAporta(B.metas.find(x => F.ahorrado(B, x.id) < x.objetivo) || B.metas[0]); }; abre(dR); }

  /* todas las deudas en los meses que digas */
  const dK = $('dlgCap'); let plan = null, nK = 6;
  function abrirCap() {
    if (!R.proximo) return A.placa('No hay deudas pendientes', 'Ya está todo pagado', null, true);
    nK = Math.max(1, R.meses.filter(m => m.resta > 0).length); ponTipo(dK, 'meses'); ponMonto($('capR'), B.reserva); abre(dK); verCap(); $('capT').focus();
  }
  function verCap() {
    limpia(dK); plan = null; $('capOk').disabled = true; const rap = tipoDe(dK) === 'antes', hayI = B.fijos.some(f => f.t === 'i'); $('capM').hidden = rap; $('capRL').hidden = !rap; $('capN').textContent = nK === 1 ? '1 mes' : `${nK} meses`; $('capMenos').disabled = nK <= 1; $('capMas').disabled = nK >= 60;
    if (rap && !(hayI && B.cuentas.length)) { $('capL').innerHTML = ''; $('capS').textContent = ''; return falla(dK, 'Para esto necesito saber cuánto tienes y cuánto cobras. Ponlo en Inicio.', null); }
    const rs = $('capR').value.trim() ? F.leerCuenta($('capR').value) : 0; if (rap && !(rs >= 0)) { $('capL').innerHTML = ''; return falla(dK, 'Escribe la reserva en números, por ejemplo 100.', null); }
    const p = rap ? F.planMedida(B, hoy, { reserva: convertir(rs, divisaDe($('capR'))), adelantar: true }) : F.planMeses(B, hoy, nK); if (!p) return falla(dK, 'Pon antes la fecha de pago en «Cambiar fechas».', null);
    const ult = p.pagos.at(-1)?.fecha, B2 = F.conCuotas(B, p.cuotas), ms = hayI && B.cuentas.length && ult ? Object.fromEntries(F.cuentaMeses(B2, hoy, Math.max(0, (+ult.slice(0, 4) - +hoy.slice(0, 4)) * 12 + +ult.slice(5, 7) - +hoy.slice(5, 7))).map(c => [c.ym, c.fin])) : null, mx = Math.max(...p.pagos.map(x => x.importe), 1);
    $('capL').innerHTML = p.pagos.map((x, i) => { const y = x.fecha?.slice(0, 7), q = ms?.[y < hoy.slice(0, 7) ? hoy.slice(0, 7) : y]; return `<li class="cat"><span>${y ? `${cap(nMes(y))} ${y.slice(0, 4)}` : `Mes ${i + 1}`}${ms ? `<small class="${q < 0 ? 'mal' : ''}">${q < 0 ? 'Te faltarían' : 'Te quedarían'} ${eur(Math.abs(q))}</small>` : ''}</span><em>${eur(x.importe)}</em><i style="--w:${(x.importe / mx * 100).toFixed(1)}%"></i></li>`; }).join('');
    if (!p.cabe) { $('capS').textContent = ''; return falla(dK, p.pagos.length ? `No llega: quedarían sin pagar ${eur(p.falta)}. Baja la reserva o los gastos del mes.` : 'Con lo que has apuntado no queda nada para deudas.', null); }
    plan = p; $('capOk').disabled = false; $('capS').textContent = `${p.fin ? `Libre el ${fTxt(F.aFecha(p.fin))}. ` : ''}${hayI ? '' : 'Pon lo que cobras en Inicio y te digo si te llega cada mes.'}`;
  }
  $('capMenos').onclick = () => { nK--; verCap(); }; $('capMas').onclick = () => { nK++; verCap(); }; $('capR').addEventListener('input', verCap); dK.addEventListener('change', e => { if (/^tipo/.test(e.target.name)) verCap(); });
  alEnviar(dK, () => { if (!plan) return false; const u = {}; for (const d of B.L.deudas) { const n = aNativa(d, plan.cuotas[d.id]); if (JSON.stringify(n) !== JSON.stringify(d.nat)) u[`deudas/${d.id}/cuotas`] = n; } if (tipoDe(dK) === 'antes') { const x = F.leerCuenta($('capR').value || '0'), c = divisaDe($('capR')); u['banca/reserva'] = x; u['banca/monReserva'] = c; } const f = plan.fin; if (Object.keys(u).length) hacer(u, 'Deudas repartidas', f ? `Libre el ${fTxt(F.aFecha(f))}` : 'Cuotas guardadas', false); });

  let trasCat = null, tCat = 'g'; const dC = $('dlgCat'); function nuevaCat(t, fn) { trasCat = fn; tCat = t; $('catN').value = ''; limpia(dC); dC.showModal(); $('catN').focus(); }
  alEnviar(dC, () => { const n = $('catN').value.trim(); if (!n) return falla(dC, 'Ponle un nombre.', $('catN')); const y = B.cats.find(x => x.t === tCat && F.llano(x.nombre) === F.llano(n)); if (y) return void trasCat(y.id); const id = 'p' + id9(); hacer({ ['categorias/' + id]: { nombre: n, t: tCat } }); trasCat(id); });

  const dF = $('dlgFijo'); let edF = null, catF = null, confirma = null;
  function abrirFijo(f = null, base = {}) {
    edF = f; const x = f || { t: 'g', cada: 'mes', auto: true, ...base }; catF = x.cat || null; $('fijT').textContent = f ? f.nombre : x.t === 'i' ? 'Lo que cobras' : 'Añadir algo fijo'; ponTipo(dF, x.t); $('fijN').value = x.nombre || ''; ponMonto($('fijI'), x.nat, x.mon); $('fijC').value = x.cada; $('fijF').value = f ? F.siguiente(B, f, hoy) || f.desde : base.desde || hoy; $('fijA').checked = !!x.auto; opCuentas($('fijQ'), x.cuenta); $('fijQL').hidden = B.cuentas.length < 2; $('fijB').hidden = !f; chips($('fijCats'), x.t, catF); abre(dF); f ? $('fijT').focus() : $('fijN').focus();
  }
  dF.addEventListener('change', e => { if (/^tipo/.test(e.target.name)) { const t = tipoDe(dF); catF = adivina($('fijN').value, t); if (!edF) $('fijA').checked = t === 'g'; chips($('fijCats'), t, catF); } });
  $('fijN').addEventListener('input', () => { if (!edF) { catF = adivina($('fijN').value, tipoDe(dF)); marca($('fijCats'), catF); } });
  $('fijCats').addEventListener('click', e => { const c = e.target.closest('[data-chip]')?.dataset.chip; if (!c) return; if (c === '+') return nuevaCat(tipoDe(dF), id => { catF = id; chips($('fijCats'), tipoDe(dF), id); }); catF = c; marca($('fijCats'), c); });
  alEnviar(dF, () => {
    const t = tipoDe(dF), importe = F.leerCuenta($('fijI').value), nombre = $('fijN').value.trim(), desde = $('fijF').value; if (!nombre) return falla(dF, 'Ponle un nombre.', $('fijN')); if (!(importe > 0)) return falla(dF, 'Escribe el importe, por ejemplo 12,99.', $('fijI')); if (!/^\d{4}-\d\d-\d\d$/.test(desde)) return falla(dF, 'Elige cuándo toca la próxima vez.', $('fijF')); if (desde < F.masDias(hoy, -62)) return falla(dF, 'Pon la próxima vez que toca, no la primera de hace tiempo.', $('fijF'));
    const f = { t, nombre: nombre.slice(0, 60), importe, cat: catF || (t === 'i' ? 'otrosi' : 'otros'), cada: $('fijC').value, desde, auto: $('fijA').checked }; conDivisa(f, divisaDe($('fijI'))); if ($('fijQ').value) f.cuenta = $('fijQ').value;
    // si no se toca la fecha, se conserva el ancla original: un 31 sigue siendo 31
    if (edF && desde === F.siguiente(B, edF, hoy) && f.cada === edF.cada) f.desde = edF.desde;
    hacer({ ['fijos/' + (edF?.id || 'r' + id9())]: f }, 'Guardado', `${f.nombre}: ${en(importe, f.mon || 'EUR')} ${F.CADA[f.cada].txt}`);
  });
  $('fijB').onclick = () => { dF.close(); hacer({ ['fijos/' + edF.id]: null }, 'Borrado', `${edF.nombre} ya no se repite`); };

  const dU = $('dlgCuenta'); let edU = null;
  function abrirCuenta(c = null) { edU = c; $('ctaT').textContent = c ? c.nombre : 'Añadir cuenta'; $('ctaN').value = c?.nombre || ''; ponMonto($('ctaS'), c ? S.nat[c.id] || null : null, c?.mon, !!c); if (c && !S.nat[c.id]) $('ctaS').value = '0'; $('ctaH').textContent = c ? 'Si no cuadra con tu banco, pon el saldo real y se ajusta solo.' : 'Lo que hay ahora mismo. Lo que apuntes con fecha anterior no lo cambiará.'; $('ctaB').hidden = !c || B.cuentas.length < 2; abre(dU); c ? $('ctaT').focus() : $('ctaN').focus(); }
  alEnviar(dU, () => {
    const n = $('ctaN').value.trim(), raw = $('ctaS').value.trim(), neg = /^[-−]/.test(raw), s = raw ? F.leerCuenta(raw) : 0; if (!n) return falla(dU, 'Ponle un nombre.', $('ctaN')); if (Number.isNaN(s) || (neg && s > 0)) return falla(dU, 'Escribe el saldo en números, por ejemplo 1.250,40.', $('ctaS'));
    if (!edU) return void hacer({ ['cuentas/c' + id9()]: conDivisa({ nombre: n, inicial: s, desde: hoy, orden: Math.max(0, ...B.cuentas.map(x => x.orden)) + 1 }, divisaDe($('ctaS'))) }, 'Cuenta añadida', `${n}: ${en(s, divisaDe($('ctaS')))}`);
    const d = cent(s) - cent(S.nat[edU.id]), u = {}; if (n !== edU.nombre) u[`cuentas/${edU.id}/nombre`] = n; if (d) u['movimientos/' + id9()] = { ...sellar({ t: d > 0 ? 'i' : 'g', cat: 'ajuste', importe: Math.abs(d) / 100, mon: edU.mon, fecha: hoy, cuenta: edU.id }), creado: Date.now() }; if (Object.keys(u).length) hacer(u, 'Cuenta al día', `${n}: ${en(s, edU.mon)}`);
  });
  $('ctaB').onclick = () => { dU.close(); hacer({ ['cuentas/' + edU.id]: null }, 'Cuenta borrada', `${edU.nombre}. Sus movimientos se conservan`); };
  $('alta').addEventListener('submit', e => { e.preventDefault(); const b = $('altB').value.trim() ? F.leerCuenta($('altB').value) : 0, f = $('altE').value.trim() ? F.leerCuenta($('altE').value) : 0; if (Number.isNaN(b) || Number.isNaN(f) || !($('altB').value.trim() || $('altE').value.trim())) { $('altX').textContent = 'Escribe al menos una cantidad, por ejemplo 1.250,40.'; return; } $('altX').textContent = ''; const cb = divisaDe($('altB')), ce = divisaDe($('altE')); A.escribir({ 'cuentas/banco': conDivisa({ nombre: 'Banco', inicial: b, desde: hoy, orden: 1 }, cb), 'cuentas/efectivo': conDivisa({ nombre: 'Efectivo', inicial: f, desde: hoy, orden: 2 }, ce), ...(cb !== 'EUR' && !B.L.deudas.length && { 'banca/moneda': cb }) }); A.celebra(200); scrollTo({ top: 0, behavior: 'smooth' }); });

  const dE = $('dlgMeta'), dA = $('dlgAporta'); let edE = null;
  function abrirMeta(m = null) { edE = m; $('metT').textContent = m ? m.nombre : 'Añadir una meta'; $('metN').value = m?.nombre || ''; ponMonto($('metO'), m?.natObjetivo, m?.mon); $('metF').value = m?.fecha || ''; $('metI').value = m ? num(antes(`metas/${m.id}/inicial`) || 0) : ''; $('metIL').hidden = !!m; $('metB').hidden = !m; abre(dE); m ? $('metT').focus() : $('metN').focus(); }
  alEnviar(dE, () => { const n = $('metN').value.trim(), o = F.leerCuenta($('metO').value), i = $('metI').value.trim() ? F.leerCuenta($('metI').value) : 0; if (!n) return falla(dE, 'Ponle un nombre.', $('metN')); if (!(o > 0)) return falla(dE, 'Escribe cuánto quieres juntar.', $('metO')); if (!(i >= 0)) return falla(dE, 'Escribe lo que ya tienes en números.', $('metI')); const m = { nombre: n.slice(0, 40), objetivo: o, inicial: i, orden: edE?.orden || Math.max(0, ...B.metas.map(x => x.orden)) + 1 }; conDivisa(m, divisaDe($('metO'))); if ($('metF').value) m.fecha = $('metF').value; hacer({ ['metas/' + (edE?.id || 'm' + id9())]: m }, 'Meta guardada', `${n}: ${en(o, divisaDe($('metO')))}`); });
  $('metB').onclick = () => { dE.close(); const u = { ['metas/' + edE.id]: null }; for (const m of B.movs) if (m.t === 'm' && m.meta === edE.id) u['movimientos/' + m.id] = null; hacer(u, 'Meta borrada', 'Lo guardado vuelve a tus cuentas'); };
  function abrirAporta(m, x = 0) { edE = m; $('apoT').textContent = m.nombre; ponTipo(dA, 'mete'); ponMonto($('apoI'), x); opCuentas($('apoC')); abre(dA); $('apoI').focus(); }
  alEnviar(dA, () => {
    const nx = F.leerCuenta($('apoI').value), mx = divisaDe($('apoI')), x = nx > 0 ? convertir(nx, mx) : nx, saca = tipoDe(dA) === 'saca', a = F.ahorrado(B, edE.id); if (!(x > 0)) return falla(dA, 'Escribe la cantidad, por ejemplo 50.', $('apoI')); if (saca && cent(x) > cent(a)) return falla(dA, `Ahí solo hay ${eur(a)}.`, $('apoI'));
    const cumple = !saca && cent(a) < cent(edE.objetivo) && cent(a) + cent(x) >= cent(edE.objetivo), m = edE; hacer({ ['movimientos/' + id9()]: { ...sellar({ t: 'm', importe: saca ? -nx : nx, mon: mx, meta: m.id, fecha: hoy, cuenta: $('apoC').value }), creado: Date.now() } }, saca ? 'Sacado de la meta' : 'Guardado', `${m.nombre}: ${eur(a + (saca ? -x : x))} de ${eur(m.objetivo)}`, saca); if (!saca) A.celebra(x, !cumple); if (cumple) A.ceremonia({ tipo: 'mes', n: eur(m.objetivo), t: `${m.nombre}, conseguido`, p: 'Lo dijiste y lo has hecho.', b: 'Seguir', banca: true });
  });

  /* extracto del banco */
  const dX = $('dlgCSV'); let ext = null, txtCSV = '';
  $('csvF').addEventListener('change', async e => { const f = e.target.files[0]; if (!f) return; if (/\.(xlsx?|pdf|numbers)$/i.test(f.name)) { txtCSV = ''; ext = null; pon($('csvR'), ''); $('csvOk').disabled = true; return falla(dX, 'Ese formato no lo leo. En la web del banco, elige descargar en CSV.', null); } const b = await f.arrayBuffer(); txtCSV = new TextDecoder('utf-8').decode(b); if (txtCSV.includes('\ufffd')) txtCSV = new TextDecoder('windows-1252').decode(b); verCSV(); });
  $('csvC').addEventListener('change', () => txtCSV && verCSV());
  function verCSV() { limpia(dX); ext = F.leerExtracto(txtCSV, B, $('csvC').value); $('csvOk').disabled = !ext.nuevos?.length; if (ext.error) { pon($('csvR'), ''); return falla(dX, ext.error, null); } const o = [ext.repetidos && `${ext.repetidos} ya los tenías`, ext.moneda && `${ext.moneda} en una divisa que no conozco`, ext.malos && `${ext.malos} filas no se entienden`].filter(Boolean).join(', '); $('csvOk').textContent = ext.nuevos.length ? `Añadir ${ext.nuevos.length}` : 'Añadir'; pon($('csvR'), `<p><b>${ext.nuevos.length === 1 ? 'Un movimiento nuevo' : ext.nuevos.length + ' movimientos nuevos'}.</b> ${cap(o)}${o ? '.' : ''}</p><ul>${ext.nuevos.slice(0, 6).map(x => fila({ ...x.mov, id: x.id, nat: x.mov.importe, importe: convertir(x.mov.importe, x.mov.mon) }).replace(/<button[^>]*>/, '<div class="mov">').replace('</button>', '</div>')).join('')}</ul>`); }
  alEnviar(dX, () => { if (!ext?.nuevos?.length) return false; const n = ext.nuevos, t = Date.now(); for (const x of n) x.mov = sellar(x.mov); for (let i = 0; i < n.length; i += 400) if (i) A.escribir(Object.fromEntries(n.slice(i, i + 400).map((x, k) => ['movimientos/' + x.id, { ...x.mov, creado: t - i - k }]))); A.escribir(Object.fromEntries(n.slice(0, 400).map((x, k) => ['movimientos/' + x.id, { ...x.mov, creado: t - k }]))); A.placa(`${n.length} movimientos añadidos`, 'Revisa las categorías: aprendo de lo que corrijas', () => A.escribir(Object.fromEntries(n.map(x => ['movimientos/' + x.id, null]))), true); ymVisto = n.reduce((a, x) => x.mov.fecha > a ? x.mov.fecha : a, '').slice(0, 7); A.ver('mov'); });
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
    if ((x = q('[data-sobre]', 'sobre'))) return abrirSobre(x);
    if (q('[data-bajar]', 'bajar')) return $('cuT').scrollIntoView({ block: 'start', behavior: A.quieto ? 'instant' : 'smooth' });
    if (q('[data-todas]', 'todas')) { todas = true; return movimientos(); }
    if ((x = q('[data-ym]', 'ym'))) { ymVisto = x; $('mQ').value = ''; return movimientos(); }
    if ((x = q('[data-cuenta]', 'cuenta'))) return abrirCuenta(B.cuentas.find(y => y.id === x));
    if ((x = q('[data-fijo]', 'fijo'))) return abrirFijo(B.fijos.find(y => y.id === x));
    if ((x = q('[data-aporta]', 'aporta'))) return B.cuentas.length ? abrirAporta(B.metas.find(y => y.id === x)) : A.ver('inicio');
    if ((x = q('[data-meta]', 'meta'))) return abrirMeta(B.metas.find(y => y.id === x));
    if ((x = q('[data-ir]', 'ir'))) return A.ver(x);
    if ((x = q('[data-res]', 'res'))) return resolver(x);
    if ((x = q('[data-nuevo]', 'nuevo'))) return { cuenta: () => abrirCuenta(), fijo: () => abrirFijo(), ingreso: () => abrirFijo(null, { t: 'i', auto: false }), meta: () => abrirMeta(), gasto: () => abrirMov(), entra: () => abrirMov(null, { t: 'i' }), sobre: () => B.cuentas.length ? abrirSobre('+') : abrirMov(), deuda: () => A.deuda(), medida: () => abrirCap(), csv: () => { if (!B.cuentas.length) return A.ver('inicio'); txtCSV = ''; ext = null; $('csvF').value = ''; pon($('csvR'), ''); $('csvOk').disabled = true; $('csvOk').textContent = 'Añadir'; opCuentas($('csvC')); abre(dX); } }[x]?.();
  });
  function resolver(x) {
    const [q, ...z] = x.split(':'), id = z.join(':');
    if (q === 'av') { const a = F.avisos(B, hoy).filter(a => a.tipo !== 'ingreso')[+id]; if (!a) return; if (a.tipo === 'medida') return abrirCap(); if (a.tipo === 'ingreso') return abrirFijo(null, { t: 'i', auto: false, nombre: 'Nómina', cat: 'nomina' }); if (a.tipo === 'cat') { ymVisto = hoy.slice(0, 7); filtro = a.cat; return A.ver('mov'); } return A.ver(a.tipo === 'deudas' ? 'deudas' : 'prev'); }
    const p = F.pendientes(B, hoy).find(y => y.id === id); if (!p) return;
    if (q === 'no') return hacer({ ['saltos/' + id]: true }, 'Entendido', `${p.f.nombre}: esta vez no cuenta`);
    if (q === 'otro') { confirma = p; $('conT').textContent = p.f.nombre; ponMonto($('conI'), p.f.nat, p.f.mon); $('conF').value = hoy; abre($('dlgConf')); $('conI').select(); return; }
    apuntar({ ...F.movDeVez(p), cuenta: p.f.cuenta && nomCuenta(p.f.cuenta) ? p.f.cuenta : cuentaUsual() }, null, 'f_' + id);
  }
  alEnviar($('dlgConf'), () => { const x = F.leerCuenta($('conI').value); if (!(x > 0)) return falla($('dlgConf'), 'Escribe el importe, por ejemplo 850.', $('conI')); if (!/^\d{4}-\d\d-\d\d$/.test($('conF').value)) return falla($('dlgConf'), 'Elige una fecha.', $('conF')); apuntar({ ...F.movDeVez(confirma, x, $('conF').value), mon: divisaDe($('conI')), cuenta: confirma.f.cuenta && nomCuenta(confirma.f.cuenta) ? confirma.f.cuenta : cuentaUsual() }, null, 'f_' + confirma.id); });
  $('mQ').addEventListener('input', movimientos); $('mX').onclick = () => { filtro = null; movimientos(); };

  const api = {
    pintar(v, deNube) {
      V = v || {}; hoy = fechaLocal(); B = F.leerBanca(V); adivina = F.aprender(B); S = F.saldos(B, hoy); prev = F.prever(B, hoy);
      const us = {}; for (const c of [B.moneda, B.moneda2, ...B.cuentas.map(x => x.mon), ...B.L.deudas.map(x => x.mon), ...B.movs.slice(0, 60).map(x => x.mon)]) if (c) us[c] = 1; ponUsadas(Object.keys(us)); for (const k of ['altB', 'altE', 'perV']) if (!$(k).value) ponDivisa($(k), moneda()); R = resumir(B.L);
      if (deNube && B.cuentas.length) { // lo automático se apunta solo; el identificador fijo evita duplicados entre móviles
        const u = {}; for (const p of F.pendientes(B, hoy)) if (p.f.auto) u['movimientos/f_' + p.id] = { ...sellar({ ...F.movDeVez(p), cuenta: nomCuenta(p.f.cuenta) ? p.f.cuenta : B.cuentas[0].id }), creado: Date.now() }; if (Object.keys(u).length) return void A.escribir(u);
      }
      api.vista(document.body.dataset.vista); opCuentas($('cPagos'), B.cuentaPagos); $('cPagosL').hidden = B.cuentas.length < 2; if ($('rQ').value) vistaRapida();
    },
    vista(v) { if (!B) return; if (v === 'inicio') inicio(); else if (v === 'mov') movimientos(); else if (v === 'prev') prevision(); },
    entra(v) { if (v !== 'mov') filtro = null; if (v !== 'prev') extra = 0; if (v !== 'inicio') ymPlan = null; api.vista(v); },
    abrirMov: () => abrirMov(),
    cuentaPagos: () => B?.cuentaPagos || null, destino: () => $('bN').getBoundingClientRect(), hayCuentas: () => !!B?.cuentas.length, cambiaDivisa,
    /** lo que un pago de deuda mueve en la cuenta, si va en otra divisa */
    enCuentaPago(d, i) { const c = B?.cuentas.find(x => x.id === B.cuentaPagos); return c && c.mon !== d.mon ? { ec: convertir(d.nat[i], d.mon, c.mon) } : {}; },
  };
  return api;
}
