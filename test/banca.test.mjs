import test from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../js/banca.js';
import * as P from '../js/plan.js';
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
test('previsión: cuotas, atrasos y fijos ya apuntados', () => {
  const B = base({ deudas: { x: { nombre: 'X', orden: 1, cuotas: [100, 400] } }, ajustes: { inicio: '2026-12', dia: 6 }, fijos: { n: { t: 'i', nombre: 'Nómina', importe: 500, cada: 'mes', desde: '2026-12-22', cuenta: 'b' }, l: { t: 'g', nombre: 'Luz', importe: 40, cada: 'mes', desde: '2026-12-22', cuenta: 'b' } } });
  const p = F.prever(B, HOY, 20); assert.equal(p[0].saldo, 1050 - 100 - 40); assert.equal(p.at(-1).saldo, 910 - 400);        // un ingreso que no ha llegado no se da por hecho
  const B2 = base({ fijos: { l: { t: 'g', nombre: 'Luz', importe: 40, cada: 'mes', desde: '2026-12-22', cuenta: 'b' } }, movimientos: { q: m('g', 38, '2026-12-22', { fijo: 'l_2026-12-22' }) } }); assert.equal(F.prever(B2, HOY, 5)[0].saldo, 1012);
});
test('aviso de descubierto: el arreglo propuesto arregla de verdad', () => {
  const B = base({ deudas: { x: { nombre: 'X', orden: 1, cuotas: [1300, 300] } }, ajustes: { inicio: '2027-01', dia: 6 }, fijos: { n: { t: 'i', nombre: 'Nómina', importe: 900, cada: 'mes', desde: '2027-01-30', cuenta: 'b' } } });
  const a = F.avisos(B, HOY)[0]; assert.equal(a.tipo, 'medida'); assert.equal(a.mes, 1); assert.equal(a.puedo, 1050); assert.match(a.t, /250/);
});
let s0 = 99; const az = n => (s0 = s0 * 16807 % 2147483647) % n;
const azar = () => {
  const deudas = {}, pagos = {}; for (let k = 0; k < 1 + az(6); k++) { const cuotas = Array.from({ length: 1 + az(7) }, () => az(4) ? az(60000) / 100 : 0); if (!cuotas.some(Boolean)) cuotas[0] = 10; deudas['d' + k] = { nombre: 'D' + k, orden: k + 1, cuotas }; cuotas.forEach((c, j) => { if (c && !az(4)) pagos[`d${k}--${j + 1}`] = { pagado: true, fecha: '2026-11-01' }; }); }
  return { deudas, pagos, ajustes: { inicio: ['2026-11', '2026-12', '2027-01', '2027-02'][az(4)], dia: 1 + az(31) }, presupuestos: { super: az(300), ocio: { importe: az(900), mon: 'NOK' } }, movimientos: { a: m('g', az(9000) / 100, HOY), b: m('g', az(9000) / 100, '2027-01-15') },
    fijos: { n: { t: 'i', nombre: 'N', importe: 500 + az(1500), cada: 'mes', desde: F.masDias(HOY, az(30) - 3), cuenta: 'b' }, a: { t: 'g', nombre: 'A', importe: az(700), cada: ['mes', 'semana'][az(2)], desde: F.masDias(HOY, az(30) - 3), cuenta: 'b' } } };
};
const sm = a => a.reduce((x, y) => x + Math.round(y * 100), 0);
test('la cuenta del mes y la curva diaria dicen lo mismo', () => {
  for (let i = 0; i < 300; i++) { const B = base(azar()), c = F.cuentaMeses(B, HOY, 6), p = F.prever(B, HOY, 250); for (const x of c) { const d = p.find(q => q.fecha === `${x.ym}-${F.diasMes(x.ym)}`); assert.equal(Math.round(d.saldo * 100), Math.round(x.fin * 100), `${i} ${x.ym}`); } c.slice(1).forEach((x, k) => assert.equal(x.ini, c[k].fin)); }
});
test('nada sale de la nada: sin apuntar gastos no se resta nada', () => { for (const x of F.cuentaMeses(base(), HOY, 12)) { assert.equal(x.fin, 1050); assert.equal(x.lineas.length, 0); } });
test('presupuesto: este mes solo lo que falta, y pasarse no suma', () => {
  const v = { presupuestos: { super: 300 }, movimientos: { a: m('g', 120, HOY), b: m('g', 10, '2026-12-01') } }; let l = F.cuentaMeses(base(v), HOY, 1); assert.equal(l[0].lineas[0].importe, 170); assert.equal(l[1].lineas[0].importe, 300); assert.equal(l[0].fin, 1050 - 120 - 170);
  v.movimientos.a.importe = 999; assert.equal(F.cuentaMeses(base(v), HOY)[0].lineas[0].importe, 0);
});
test('enPartes: suma exacta, cuotas casi iguales', () => { assert.deepEqual(P.enPartes(1000, 3), [334, 333, 333]); assert.deepEqual(P.enPartes(600, 6), Array(6).fill(100)); for (let i = 0; i < 500; i++) { const t = 1 + az(900000), n = 1 + az(40), c = P.enPartes(t / 100, n); assert.equal(sm(c), t); if (t >= n * 1000) assert.ok(Math.max(...c) - Math.min(...c) < 2.01, c.join()); } });
test('repartir en n meses y lo más rápido: no cambia lo que debes ni toca lo pagado', () => {
  let cab = 0; for (let i = 0; i < 400; i++) {
    const v = azar(), B = base(v), n = 1 + az(20), ps = [F.planMeses(B, HOY, n), F.planMedida(B, HOY, { adelantar: true })]; if (!ps[0]) continue; const R = P.resumir(B.L, F.aFecha(HOY));
    ps.forEach((p, q) => { const dif = B.L.deudas.reduce((x, d) => x + sm(d.cuotas) - sm(p.cuotas[d.id]), 0); assert.equal(dif, Math.round(p.falta * 100)); for (const d of B.L.deudas) { if (p.cabe) assert.equal(sm(d.cuotas), sm(p.cuotas[d.id])); d.cuotas.forEach((c, j) => { if (v.pagos[`${d.id}--${j + 1}`]) assert.equal(p.cuotas[d.id][j], c); }); } if (q && p.cabe) { cab++; const pr = F.prever(F.conCuotas(B, p.cuotas), HOY, 300), sin = F.prever(B, HOY, 300, true); pr.forEach((x, d) => { if (sin.slice(d).every(y => y.saldo >= 0) && x.saldo !== sin[d].saldo) assert.ok(x.saldo > -.01, `${i} ${x.fecha} ${x.saldo}`); }); } });
    if (!Object.keys(v.pagos).length) assert.ok(ps[0].pagos.length <= n);
  } assert.ok(cab > 100, String(cab));
});
test('divisas: cada importe conserva la suya', () => {
  P.ponTasas({ NOK: 10, HUF: 400, USD: 1.1 });
  const v = { cuentas: { n: { nombre: 'Noruega', mon: 'NOK', inicial: 2000, desde: '2026-12-20', orden: 1 }, b: { nombre: 'Banco', inicial: 100, desde: '2026-12-20', orden: 2 } }, movimientos: { a: m('g', 150.5, HOY, { mon: 'NOK', cuenta: 'n' }), b: m('g', 20, HOY, { mon: 'NOK', tc: 8 }), c: m('t', 500, HOY, { mon: 'NOK', cuenta: 'n', destino: 'b', ed: 49 }) }, deudas: { x: { nombre: 'X', orden: 1, mon: 'NOK', cuotas: [500, 333] }, y: { nombre: 'Y', orden: 2, cuotas: [10] } }, ajustes: { inicio: '2027-01', dia: 6 }, fijos: { f: { t: 'i', nombre: 'Lønn', importe: 30000, mon: 'NOK', cada: 'mes', desde: '2027-01-10', cuenta: 'n' } } };
  let B = F.leerBanca(v), s = F.saldos(B, HOY); assert.equal(s.nat.n, 1349.5); assert.equal(s.nat.b, 146.5); assert.equal(s.total, 281.45); assert.equal(P.resumir(B.L).total, 93.3); assert.equal(F.cuentaMeses(B, HOY, 1)[1].lineas[0].importe, 3000);
  B = F.leerBanca({ ...v, banca: { moneda: 'NOK' } }); s = F.saldos(B, HOY); assert.equal(s.total, 2814.5); assert.equal(P.resumir(B.L).total, 933); assert.equal(B.L.deudas[0].cuotas[1], 333); assert.match(P.eur(1234), /1\.234.kr/); assert.match(P.dinero(1234.5, 'EUR'), /1\.234,50.€/);
  // plan calculado en una divisa y guardado en otra: se debe exactamente lo mismo
  for (const mon of ['EUR', 'NOK', 'HUF', 'USD']) { B = F.leerBanca({ ...v, banca: { moneda: mon } }); for (let n = 1; n < 9; n++) { const p = F.planMeses(B, HOY, n); for (const d of B.L.deudas) assert.equal(sm(P.aNativa(d, p.cuotas[d.id])), sm(d.nat), mon + n); } }
  F.leerBanca(null); assert.equal(P.moneda(), 'EUR'); P.ponTasas({ NOK: 10.6206, HUF: 366.877, USD: 1.07024 });
});
test('¿me lo puedo permitir?', () => {
  const f = { n: { t: 'i', nombre: 'Nómina', importe: 900, cada: 'mes', desde: '2027-01-01', cuenta: 'b' }, a: { t: 'g', nombre: 'Alquiler', importe: 700, cada: 'mes', desde: '2027-01-02', cuenta: 'b' } };
  const si = F.permitir(base({ fijos: f }), HOY, 50); assert.equal(si.r, 'si'); assert.equal(si.queda, 1000); const no = F.permitir(base({ fijos: f }), HOY, 1200); assert.equal(no.r, 'no'); assert.equal(no.falta, 150); assert.equal(no.cuando, '2027-01-01'); assert.equal(F.permitir(base({ fijos: f }), HOY, 9999).cuando, null);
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
  assert.equal(q('mercadona').falta, 'importe'); es('2500 ft cena', { importe: 2500, mon: 'HUF', nota: 'Cena' }); es('$20 hotel', { importe: 20, mon: 'USD', cat: 'viajes' }); es('comida 350 kr', { mon: 'NOK', importe: 350, cat: 'super' }); es('me han pagado 15.000 coronas de nómina', { t: 'i', mon: 'NOK', importe: 15000, cat: 'nomina' }); es('alquiler 6000 coronas noruegas cada mes', { mon: 'NOK', cada: 'mes', cat: 'casa', nota: 'Alquiler' }); es('40 coronas suecas café', { mon: 'SEK', nota: 'Café' }); es('taxi 300 MAD', { mon: 'MAD', cat: 'transporte' }); es('30 dólares cine', { mon: 'USD' }); assert.equal(q('  '), null);
  assert.equal(F.leerCuenta('12,50+3 - 1'), 14.5); assert.ok(Number.isNaN(F.leerCuenta('a+1')));
});
test('aprende de lo que corriges', () => { const ad = F.aprender(base({ movimientos: { a: m('g', 5, HOY, { nota: 'Paco', cat: 'ropa' }) } })); assert.equal(ad('paco', 'g'), 'ropa'); });
test('extractos: español, Revolut, cargo/abono, repetidos', () => {
  const es = 'Titular;Pablo\nFecha operación;Fecha valor;Concepto;Importe;Saldo\n21/12/2026;21/12/2026;COMPRA MERCADONA;-1.034,20;500,00\n22/12/2026;22/12/2026;"NOMINA; EMPRESA";1.200,00;1.700,00\n22/12/2026;22/12/2026;CAFE;-1,40;1\n22/12/2026;22/12/2026;CAFE;-1,40;1\n';
  let r = F.leerExtracto(es, base(), 'b'); assert.equal(r.nuevos.length, 4); assert.equal(r.nuevos[0].mov.importe, 1034.2); assert.equal(r.nuevos[0].mov.cat, 'super'); assert.equal(r.nuevos[1].mov.t, 'i'); assert.equal(new Set(r.nuevos.map(x => x.id)).size, 4);
  const B = base({ movimientos: Object.fromEntries(r.nuevos.map(x => [x.id, x.mov])) }), r2 = F.leerExtracto(es, B, 'b'); assert.equal(r2.nuevos.length, 0); assert.equal(r2.repetidos, 4);
  r = F.leerExtracto('Type,Started Date,Completed Date,Description,Amount,Fee,Currency,State\nCARD,2026-12-20 10:00:00,2026-12-21 11:00:00,"Lidl, Budapest",-12.50,0,EUR,COMPLETED\nCARD,2026-12-20,2026-12-21,Spar,-2500,0,HUF,COMPLETED\nCARD,2026-12-20,,X,-5,0,EUR,REVERTED', base(), 'b'); assert.equal(r.nuevos.length, 2); assert.equal(r.nuevos[0].mov.fecha, '2026-12-21'); assert.equal(r.nuevos[0].mov.cat, 'super'); assert.equal(r.nuevos[1].mov.mon, 'HUF');
  r = F.leerExtracto('"Dato";"Forklaring";"Rentedato";"Ut fra konto";"Inn på konto"\n"21.12.2026";"REMA 1000";"21.12.2026";"1.250,50";""\n"22.12.2026";"Lønn";"22.12.2026";"";"30.000,00"', F.leerBanca({ cuentas: { n: { nombre: 'DNB', mon: 'NOK', orden: 1 } } }), 'n'); assert.deepEqual(r.nuevos.map(x => [x.mov.t, x.mov.importe, x.mov.mon, x.mov.cat]), [['g', 1250.5, 'NOK', 'super'], ['i', 30000, 'NOK', 'otrosi']]);
  r = F.leerExtracto('Fecha\tConcepto\tCargo\tAbono\n1/12/26\tLuz\t40,00\t\n2/12/26\tVenta\t\t30\n', base(), 'b'); assert.deepEqual(r.nuevos.map(x => [x.mov.t, x.mov.importe]), [['g', 40], ['i', 30]]);
  assert.ok(F.leerExtracto('hola\nmundo', base(), 'b').error);
});
test('exportar: decimales con coma y sin fórmulas coladas', () => { const t = F.exportar(base({ movimientos: { a: m('g', 5.5, HOY, { nota: '=1+1;x' }) } })); assert.match(t, /2026-12-23;Gasto;Comida;"'=1\+1;x";-5,50;EUR;Banco/); });
test('datos raros no rompen nada', () => { const B = F.leerBanca({ movimientos: { a: { t: 'z', importe: 'x', fecha: 'ayer' }, b: null, c: { fecha: HOY } }, fijos: { x: {} }, cuentas: { y: {} }, metas: { z: {} } }); assert.equal(B.movs.length, 1); F.avisos(B, HOY); F.exportar(B); F.avisos(F.leerBanca(null), HOY); });
