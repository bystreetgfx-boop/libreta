import test from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../js/banca.js';
const HOY = '2026-12-23', base = (x = {}) => F.leerBanca({ cuentas: { b: { nombre: 'Banco', inicial: 1000, desde: '2026-12-20', orden: 1 }, e: { nombre: 'Efectivo', inicial: 50, desde: '2026-12-20', orden: 2 } }, ...x });
const m = (t, importe, fecha, o = {}) => ({ t, importe, fecha, cuenta: 'b', cat: t === 'i' ? 'nomina' : 'super', ...o });

test('saldos: cuenta desde su fecha, ignora futuro, traspasos y metas', () => {
  const B = base({ movimientos: { a: m('g', 10.1, '2026-12-19'), b: m('g', 20.2, '2026-12-20'), c: m('i', 5, HOY), d: m('g', 99, '2026-12-24'), e: m('t', 30, HOY, { destino: 'e' }), f: m('m', 15, HOY, { meta: 'v' }) }, metas: { v: { nombre: 'Viaje', objetivo: 100, inicial: 5 } } });
  const s = F.saldos(B, HOY); assert.equal(s.por.b, 939.8); assert.equal(s.por.e, 80); assert.equal(s.total, 1019.8); assert.equal(F.ahorrado(B, 'v'), 20);
});
test('las cuotas pagadas cuentan una vez, y solo restan si llevan cuenta', () => {
  const v = { deudas: { x: { nombre: 'X', orden: 1, cuotas: [10, 100] } }, ajustes: { inicio: '2026-12', dia: 6 } };
  assert.equal(F.saldos(base({ ...v, pagos: { 'x--1': { pagado: true, fecha: HOY } } }), HOY).total, 1050);
  const B = base({ ...v, pagos: { 'x--1': { pagado: true, fecha: HOY, cuenta: 'b' } } }); assert.equal(F.saldos(B, HOY).total, 1040);
  assert.equal(F.mes(B, '2026-12').cats[0].id, 'deudas');
});
test('fijos: fin de mes, semanas, año bisiesto', () => {
  const f = (cada, desde) => ({ id: 'f', cada, desde });
  assert.deepEqual(F.veces(f('mes', '2027-01-31'), '2027-04-30'), ['2027-01-31', '2027-02-28', '2027-03-31', '2027-04-30']);
  assert.deepEqual(F.veces(f('quincena', '2027-03-20'), '2027-04-20'), ['2027-03-20', '2027-04-03', '2027-04-17']);
  assert.deepEqual(F.veces(f('ano', '2028-02-29'), '2030-12-31'), ['2028-02-29', '2029-02-28', '2030-02-28']);
});
test('ritmo: gastar justo eso cada día nunca deja en rojo; un poco más, sí', () => {
  let s = 99; const az = n => (s = s * 16807 % 2147483647) % n;
  for (let i = 0; i < 400; i++) {
    const fijos = {}; for (let k = 0; k < 1 + az(6); k++) fijos['f' + k] = { t: az(2) ? 'i' : 'g', nombre: 'F', importe: 1 + az(90000) / 100, cada: ['mes', 'semana', 'quincena'][az(3)], desde: F.masDias(HOY, az(40)), cuenta: 'b' };
    const p = F.prever(base({ fijos }), HOY), r = F.ritmo(p); if (r.dia < 0) { assert.ok(r.roja && r.falta > 0); continue; }
    p.forEach((x, d) => assert.ok(x.saldo - r.dia * (d + 1) > -.01)); assert.ok(p.some((x, d) => x.saldo - (r.dia + .02) * (d + 1) < 0)); assert.equal(r.roja, null);
  }
});
test('previsión: cuotas, atrasos y fijos ya apuntados', () => {
  const B = base({ deudas: { x: { nombre: 'X', orden: 1, cuotas: [100, 400] } }, ajustes: { inicio: '2026-12', dia: 6 }, fijos: { n: { t: 'i', nombre: 'Nómina', importe: 500, cada: 'mes', desde: '2026-12-22', cuenta: 'b' }, l: { t: 'g', nombre: 'Luz', importe: 40, cada: 'mes', desde: '2026-12-22', cuenta: 'b' } } });
  const p = F.prever(B, HOY, 20); assert.equal(p[0].saldo, 1050 - 100 - 40); assert.equal(p.at(-1).saldo, 910 - 400);        // un ingreso que no ha llegado no se da por hecho
  const B2 = base({ fijos: { l: { t: 'g', nombre: 'Luz', importe: 40, cada: 'mes', desde: '2026-12-22', cuenta: 'b' } }, movimientos: { q: m('g', 38, '2026-12-22', { fijo: 'l_2026-12-22' }) } }); assert.equal(F.prever(B2, HOY, 5)[0].saldo, 1012);
});
test('aviso de descubierto: el arreglo propuesto arregla de verdad', () => {
  const B = base({ deudas: { x: { nombre: 'X', orden: 1, cuotas: [1300, 300] } }, ajustes: { inicio: '2027-01', dia: 6 }, fijos: { n: { t: 'i', nombre: 'Nómina', importe: 900, cada: 'mes', desde: '2027-01-30', cuenta: 'b' } } });
  const a = F.avisos(B, HOY)[0]; assert.equal(a.tipo, 'medida'); assert.equal(a.mes, 1); assert.equal(a.puedo, 1050); assert.match(a.t, /250/);
});
test('plan a medida: cuadra, no toca lo pagado y nunca deja sin fijos ni sin comer', () => {
  let s = 11, cab = 0; const az = n => (s = s * 16807 % 2147483647) % n;
  for (let i = 0; i < 400; i++) {
    const deudas = {}, pagos = {}; for (let k = 0; k < 1 + az(6); k++) { const cuotas = Array.from({ length: 1 + az(7) }, () => az(4) ? az(60000) / 100 : 0); if (!cuotas.some(Boolean)) cuotas[0] = 10; deudas['d' + k] = { nombre: 'D' + k, orden: k + 1, cuotas }; cuotas.forEach((c, j) => { if (c && !az(4)) pagos[`d${k}--${j + 1}`] = { pagado: true, fecha: '2026-11-01' }; }); }
    const v = { deudas, pagos, ajustes: { inicio: ['2026-11', '2026-12', '2027-01', '2027-02'][az(4)], dia: 1 + az(31) }, fijos: { n: { t: 'i', nombre: 'N', importe: 500 + az(1500), cada: 'mes', desde: F.masDias(HOY, az(30)), cuenta: 'b' }, a: { t: 'g', nombre: 'A', importe: az(700), cada: 'mes', desde: F.masDias(HOY, az(30)), cuenta: 'b' } } }, B = base(v), vivir = 1 + az(20);
    for (const adelantar of [false, true]) {
      const p = F.planMedida(B, HOY, { vivir, adelantar }); if (!p) continue; const sm = a => a.reduce((x, y) => x + Math.round(y * 100), 0);
      const dif = B.L.deudas.reduce((x, d) => x + sm(d.cuotas) - sm(p.cuotas[d.id]), 0); assert.equal(dif, Math.round(p.falta * 100)); for (const d of B.L.deudas) d.cuotas.forEach((c, j) => { if (pagos[`${d.id}--${j + 1}`]) assert.equal(p.cuotas[d.id][j], c); });
      if (!p.cabe) continue; cab++; const B2 = base({ ...v, deudas: Object.fromEntries(Object.entries(deudas).map(([id, d]) => [id, { ...d, cuotas: p.cuotas[id] }])) }), a = F.prever(B, HOY, 400, true), b = F.prever(B2, HOY, 400); b.forEach((x, d) => { if (a.slice(d).every((y, e) => y.saldo - vivir * (d + e + 1) >= 0) && x.saldo !== a[d].saldo) assert.ok(x.saldo - vivir * (d + 1) > -.01, `${i} ${x.fecha} ${x.saldo}`); });
    }
    const n = F.repartirNueva(B, HOY, 777.77, vivir); assert.equal(n.cuotas.reduce((x, y) => x + Math.round(y * 100), 0) + Math.round(n.falta * 100), 77777);
  }
  assert.ok(cab > 200, 'casos que caben: ' + cab);
});
test('reparto de un ingreso: todo suma y las prioridades mandan', () => {
  const v = { deudas: { x: { nombre: 'X', orden: 1, cuotas: [300, 300] } }, ajustes: { inicio: '2027-01', dia: 6 }, banca: { vivir: 10 }, fijos: { n: { t: 'i', nombre: 'N', importe: 900, cada: 'mes', desde: '2027-01-22', cuenta: 'b' }, a: { t: 'g', nombre: 'A', importe: 200, cada: 'mes', desde: '2027-01-02', cuenta: 'b' } } };
  let r = F.repartir(base(v), HOY); assert.equal(r.dias, 30); assert.equal(r.fijos.importe, 200); assert.equal(r.vivir.importe, 300); assert.equal(r.deudas.importe, 300); assert.equal(+(r.fijos.importe + r.vivir.importe + r.deudas.importe + r.reserva + r.libre).toFixed(2), 1050); assert.ok(r.libre > 0);
  r = F.repartir(base({ ...v, cuentas: { b: { nombre: 'B', inicial: 400, desde: HOY } } }), HOY); assert.equal(r.vivir.importe, 200); assert.equal(r.vivir.falta, 100); assert.equal(r.deudas.falta, 300); assert.equal(r.libre, 0);
});
test('lo libre tiene en cuenta hasta la última cuota, no solo tres meses', () => {
  const v = n => base({ deudas: { x: { nombre: 'X', orden: 1, cuotas: [100, 100, 100, 100, 100, 100, 100, n] } }, ajustes: { inicio: '2027-01', dia: 6 }, banca: { vivir: 1 }, fijos: { n: { t: 'i', nombre: 'N', importe: 200, cada: 'mes', desde: '2027-01-01', cuenta: 'b' } } });
  assert.ok(F.repartir(v(100), HOY).libre > 500); const r = F.repartir(v(1400), HOY); assert.ok(r.libre < 600 && r.reserva > 0); assert.equal(F.avisos(v(2400), HOY)[0].tipo, 'medida');
});
test('la reserva se respeta en el plan y en lo libre; con pocos gastos no se inventa la media', () => {
  const v = r => base({ deudas: { x: { nombre: 'X', orden: 1, cuotas: [300, 300, 300] } }, ajustes: { inicio: '2027-01', dia: 6 }, banca: { vivir: 5, reserva: r }, fijos: { n: { t: 'i', nombre: 'N', importe: 700, cada: 'mes', desde: '2027-01-22', cuenta: 'b' } } });
  assert.equal(Math.round(F.repartir(v(0), HOY).libre - F.repartir(v(150), HOY).libre), 150); assert.ok(F.planMedida(v(0), HOY, { adelantar: true }).pagos[0].importe - F.planMedida(v(150), HOY, { adelantar: true }).pagos[0].importe >= 145);
  assert.equal(F.mediaDiaria(base({ movimientos: { a: m('g', 5, '2026-11-01'), b: m('g', 5, HOY) } }), HOY), null); assert.equal(F.paraVivir(base(), HOY), 10);
});
test('¿me lo puedo permitir?', () => {
  const f = { n: { t: 'i', nombre: 'Nómina', importe: 900, cada: 'mes', desde: '2027-01-01', cuenta: 'b' }, a: { t: 'g', nombre: 'Alquiler', importe: 700, cada: 'mes', desde: '2027-01-02', cuenta: 'b' } };
  assert.equal(F.permitir(base({ fijos: f }), HOY, 50).r, 'si'); const no = F.permitir(base({ fijos: f }), HOY, 1200); assert.equal(no.r, 'no'); assert.equal(no.cuando, '2027-01-01'); assert.equal(F.permitir(base({ fijos: f }), HOY, 9999).cuando, null);
});
test('frases', () => {
  const ad = F.aprender(base()), q = t => F.leerFrase(t, HOY, ad), es = (t, o) => { const r = q(t); for (const k in o) assert.equal(r[k], o[k], `${t} → ${k}: ${r[k]}`); };
  es('12,50 mercadona', { t: 'g', importe: 12.5, cat: 'super', fecha: HOY, nota: 'Mercadona' });
  es('café 1.40 ayer', { importe: 1.4, cat: 'bares', fecha: '2026-12-22', nota: 'Café' });
  es('me han pagado 300 de un encargo', { t: 'i', importe: 300, cat: 'extra', nota: 'Encargo' });
  es('nómina 1.200 €', { t: 'i', importe: 1200, cat: 'nomina', nota: 'Nómina' });
  es('netflix 12,99 cada mes', { importe: 12.99, cat: 'subs', cada: 'mes', nota: 'Netflix' });
  es('gasolina 40 el 5', { importe: 40, fecha: '2026-12-05', cat: 'transporte' }); es('gasolina 40 el 28', { fecha: '2026-11-28' });
  es('cena 25 euros el viernes', { importe: 25, fecha: '2026-12-18', cat: 'bares', nota: 'Cena' });
  es('zapatos 60 30/11', { importe: 60, fecha: '2026-11-30' }); es('gasté 20 en el dia', { importe: 20, cat: 'super' }); es('+50 bizum', { t: 'i', importe: 50, nota: 'Bizum' });
  es('hace 3 días 15 taxi', { importe: 15, fecha: '2026-12-20' }); es('100', { importe: 100, nota: '', cat: 'otros' }); es('2 cervezas 5,60€', { importe: 5.6, cat: 'bares' });
  assert.equal(q('mercadona').falta, 'importe'); assert.ok(q('2500 ft').error); assert.ok(q('$20 hotel').error); assert.equal(q('  '), null);
  assert.equal(F.leerCuenta('12,50+3 - 1'), 14.5); assert.ok(Number.isNaN(F.leerCuenta('a+1')));
});
test('aprende de lo que corriges', () => { const ad = F.aprender(base({ movimientos: { a: m('g', 5, HOY, { nota: 'Paco', cat: 'ropa' }) } })); assert.equal(ad('paco', 'g'), 'ropa'); });
test('extractos: español, Revolut, cargo/abono, repetidos', () => {
  const es = 'Titular;Pablo\nFecha operación;Fecha valor;Concepto;Importe;Saldo\n21/12/2026;21/12/2026;COMPRA MERCADONA;-1.034,20;500,00\n22/12/2026;22/12/2026;"NOMINA; EMPRESA";1.200,00;1.700,00\n22/12/2026;22/12/2026;CAFE;-1,40;1\n22/12/2026;22/12/2026;CAFE;-1,40;1\n';
  let r = F.leerExtracto(es, base(), 'b'); assert.equal(r.nuevos.length, 4); assert.equal(r.nuevos[0].mov.importe, 1034.2); assert.equal(r.nuevos[0].mov.cat, 'super'); assert.equal(r.nuevos[1].mov.t, 'i'); assert.equal(new Set(r.nuevos.map(x => x.id)).size, 4);
  const B = base({ movimientos: Object.fromEntries(r.nuevos.map(x => [x.id, x.mov])) }), r2 = F.leerExtracto(es, B, 'b'); assert.equal(r2.nuevos.length, 0); assert.equal(r2.repetidos, 4);
  r = F.leerExtracto('Type,Started Date,Completed Date,Description,Amount,Fee,Currency,State\nCARD,2026-12-20 10:00:00,2026-12-21 11:00:00,"Lidl, Budapest",-12.50,0,EUR,COMPLETED\nCARD,2026-12-20,2026-12-21,Spar,-2500,0,HUF,COMPLETED\nCARD,2026-12-20,,X,-5,0,EUR,REVERTED', base(), 'b'); assert.equal(r.nuevos.length, 1); assert.equal(r.nuevos[0].mov.fecha, '2026-12-21'); assert.equal(r.nuevos[0].mov.cat, 'super'); assert.equal(r.moneda, 1);
  r = F.leerExtracto('Fecha\tConcepto\tCargo\tAbono\n1/12/26\tLuz\t40,00\t\n2/12/26\tVenta\t\t30\n', base(), 'b'); assert.deepEqual(r.nuevos.map(x => [x.mov.t, x.mov.importe]), [['g', 40], ['i', 30]]);
  assert.ok(F.leerExtracto('hola\nmundo', base(), 'b').error);
});
test('exportar: decimales con coma y sin fórmulas coladas', () => { const t = F.exportar(base({ movimientos: { a: m('g', 5.5, HOY, { nota: '=1+1;x' }) } })); assert.match(t, /2026-12-23;Gasto;Supermercado;"'=1\+1;x";-5,50;Banco/); });
test('datos raros no rompen nada', () => { const B = F.leerBanca({ movimientos: { a: { t: 'z', importe: 'x', fecha: 'ayer' }, b: null, c: { fecha: HOY } }, fijos: { x: {} }, cuentas: { y: {} }, metas: { z: {} } }); assert.equal(B.movs.length, 1); F.avisos(B, HOY); F.exportar(B); F.avisos(F.leerBanca(null), HOY); });
