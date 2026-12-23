import test from 'node:test';
import assert from 'node:assert/strict';
import * as P from '../js/plan.js';

const libreta = () => P.normalizar({
  ajustes: { inicio: '2027-02', dia: 6 },
  deudas: {
    a: { nombre: 'A', orden: 1, cuotas: [50] }, b: { nombre: 'B', orden: 2, cuotas: [320, 400, 180] },
    c: { nombre: 'C', orden: 3, cuotas: [100, 97.5, 0, 50] }, d: { nombre: 'D', orden: 4, cuotas: [200, 200, 555, 900] },
  }, pagos: { 'a--1': { pagado: true, fecha: '2027-02-01' } },
});
const suma = c => c.reduce((s, x) => s + P.cent(x), 0);

test('fechas: día 6, día 31 en febrero y salto de año', () => {
  assert.equal(P.fechaLocal(P.fechaMes({ inicio: '2027-02', dia: 6 }, 1)), '2027-02-06');
  assert.equal(P.fechaLocal(P.fechaMes({ inicio: '2027-02', dia: 6 }, 7)), '2027-08-06');
  assert.equal(P.fechaLocal(P.fechaMes({ inicio: '2027-01', dia: 31 }, 2)), '2027-02-28');
  assert.equal(P.fechaLocal(P.fechaMes({ inicio: '2027-11', dia: 6 }, 3)), '2028-01-06');
});
test('días: el cambio de hora no resta uno', () => {
  assert.equal(P.diasHasta(new Date(2027, 3, 6), new Date(2027, 2, 6, 23, 59)), 31);
});
test('importes con coma, punto y miles', () => {
  for (const [t, v] of [['97,5', 97.5], ['1.000', 1000], ['1.234,50', 1234.5], ['97.5', 97.5], ['80 €', 80], ['0', 0]]) assert.equal(P.leerImporte(t), v, t);
  for (const t of ['', 'abc', '-5', '1,2,3']) assert.ok(Number.isNaN(P.leerImporte(t)), t);
});
test('lista con huecos de Firebase', () => {
  assert.deepEqual(P.normalizar({ deudas: { x: { nombre: 'X', cuotas: { 0: 10, 2: 5 } } } }).deudas[0].cuotas, [10, 0, 5]);
  assert.deepEqual(P.normalizar(null), { deudas: [], pagos: {}, ajustes: null });
});
test('resumen', () => {
  const r = P.resumir(libreta(), new Date(2027, 1, 1));
  assert.equal(r.total, 3052.5); assert.equal(r.pagado, 50); assert.equal(r.proximo.resta, 620);
  assert.equal(r.personas[0].saldado, true); assert.equal(P.fechaLocal(r.fin), '2027-05-06');
});
test('reajustar: conserva cada deuda, respeta límites y no mueve lo pagado', () => {
  let s = 7; const az = n => (s = s * 16807 % 2147483647) % n;
  for (let v = 0; v < 4000; v++) {
    const deudas = [], pagos = {}, mes = 1 + az(4);
    for (let i = 0; i < 1 + az(8); i++) {
      const cuotas = Array.from({ length: 1 + az(8) }, () => az(4) ? az(90000) / 100 : 0);
      deudas.push({ id: 'd' + i, nombre: 'D', orden: i, cuotas });
      cuotas.forEach((c, j) => { if (c && !az(4)) pagos[P.clave('d' + i, j + 1)] = true; });
    }
    const puedo = az(3) ? az(90000) / 100 : 0, tope = 50 + az(150000) / 100;
    const n = P.reajustar({ deudas, pagos }, mes, puedo, tope);
    for (const d of deudas) {
      assert.equal(suma(n[d.id]), suma(d.cuotas), 'suma ' + v);
      d.cuotas.forEach((c, j) => { if (j + 1 < mes || pagos[P.clave(d.id, j + 1)]) assert.equal(P.cent(n[d.id][j] || 0), P.cent(c), 'pagado ' + v); });
    }
    const pend = k => deudas.reduce((t, d) => t + (pagos[P.clave(d.id, k)] ? 0 : P.cent(n[d.id][k - 1] || 0)), 0);
    assert.ok(pend(mes) <= P.cent(puedo), 'puedo ' + v);
    if (puedo > 0) for (let k = mes + 1; k < 60; k++) assert.ok(pend(k) <= P.cent(tope), 'tope ' + v);
  }
});
test('reajustar con 0 € corre el plan un mes', () => {
  assert.deepEqual(P.reajustar(libreta(), 1, 0, 1100), { a: [50], b: [0, 320, 400, 180], c: [0, 100, 97.5, 0, 50], d: [0, 200, 200, 555, 900] });
});
test('aplicar no muta y borra con null', () => {
  const b = { pagos: { x: { pagado: true } } }, r = P.aplicar(b, { 'pagos/x': null, 'pagos/y': { pagado: true } });
  assert.deepEqual(r, { pagos: { y: { pagado: true } } }); assert.ok(b.pagos.x);
});
test('calendario: un aviso por mes pendiente, líneas de 75 bytes como mucho', () => {
  const t = P.calendario(P.resumir(libreta()));
  assert.equal(t.match(/BEGIN:VEVENT/g).length, 4); assert.match(t, /DTSTART;VALUE=DATE:20270206/);
  for (const l of t.split('\r\n')) assert.ok(new TextEncoder().encode(l).length <= 75);
});
