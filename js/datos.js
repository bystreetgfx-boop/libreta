// Guardado: Firebase + copia local + cola de cambios pendientes.
// Cada cambio se ve al instante, se apunta en la cola y sale de ella cuando la nube confirma. Si cierras sin conexión, se reenvía al volver.
import { aplicar, fechaLocal } from './plan.js';

const FIREBASE = {
  apiKey: 'AIzaSyA325DK8bI8e3qMfyEW3fgQj3Sxi93egTU',
  authDomain: 'waxfest3.firebaseapp.com',
  databaseURL: 'https://waxfest3-default-rtdb.europe-west1.firebasedatabase.app',
  projectId: 'waxfest3',
  appId: '1:90011499327:web:ac20c3479e4a1fa178718a',
};
const leer = (k, def) => { try { return JSON.parse(localStorage.getItem(k)) ?? def; } catch { return def; } };
const poner = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* modo privado o lleno */ } };

export function nuevaClave() {
  const c = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789', a = crypto.getRandomValues(new Uint8Array(28));
  return [...a].map(x => c[x % c.length]).join('');
}

/** abrirLibreta(clave, {datos(valor), estado(tipo, detalle)}) → {escribir(upd)} */
export function abrirLibreta(clave, { datos, estado }) {
  const kCopia = 'libreta_copia_' + clave, kCola = 'libreta_cola_' + clave;
  let base = leer(kCopia, null), cola = leer(kCola, []), ref = null, conectado = false, hayNube = false;

  const pintar = () => datos(cola.reduce((v, op) => aplicar(v, op.upd), base || {}), hayNube);
  const avisar = () => estado(cola.length ? (conectado ? 'guardando' : 'pendiente') : conectado ? 'guardado' : 'sinred', cola.length);

  const enviar = op => {
    ref.update(op.upd).then(() => {
      // la nube ya lo tiene: pasa a formar parte de la copia base
      base = aplicar(base, op.upd); poner(kCopia, base);
      cola = cola.filter(x => x.id !== op.id); poner(kCola, cola); avisar();
    }, err => {
      cola = cola.filter(x => x.id !== op.id); poner(kCola, cola); pintar(); estado('error', err.code || err.message);
    });
  };

  if (base) pintar();                                            // lo último que vimos, sin esperar a la red
  avisar();

  (async () => {
    try {
      if (!window.firebase) throw new Error('sin-firebase');
      if (!firebase.apps.length) firebase.initializeApp(FIREBASE);
      const db = firebase.database();
      db.ref('.info/connected').on('value', s => { conectado = !!s.val(); avisar(); });
      await new Promise(ok => { const off = firebase.auth().onAuthStateChanged(u => { off(); ok(u); }); });
      if (!firebase.auth().currentUser) await reintentar(() => firebase.auth().signInAnonymously());
      ref = db.ref('libretas/' + clave);
      const antiguas = cola.slice();
      ref.on('value', s => { base = s.val(); hayNube = true; poner(kCopia, base); pintar(); avisar(); },
        err => estado('error', err.code || err.message));
      antiguas.forEach(enviar);
      cola.filter(op => !antiguas.includes(op)).forEach(enviar);
    } catch (e) { if (!hayNube) estado('error', e.code || e.message); }
  })();

  return {
    escribir(upd) {
      const op = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7), upd };
      cola.push(op); poner(kCola, cola); pintar(); avisar();
      if (ref) enviar(op);
    },
  };
}

async function reintentar(fn) {
  for (let espera = 1500; ; espera = Math.min(espera * 2, 30000)) {
    try { return await fn(); } catch (e) {
      if (e.code !== 'auth/network-request-failed') throw e;
      await new Promise(r => { const t = setTimeout(r, espera); addEventListener('online', () => { clearTimeout(t); r(); }, { once: true }); });
    }
  }
}

/** Economía inventada, solo en memoria: para probar (#demo) y para enseñar la app (#muestra). Nunca lee ni guarda nada. */
export function abrirDemo({ datos, estado }) {
  const hoy = new Date(), f = (n, d = hoy) => { const x = new Date(d); x.setDate(x.getDate() + n); return fechaLocal(x); }, m = (k, dia) => fechaLocal(new Date(hoy.getFullYear(), hoy.getMonth() + k, dia)), H = fechaLocal(hoy);
  const v = {
    ajustes: { inicio: m(-1, 1).slice(0, 7), dia: 10 }, cuentas: { banco: { nombre: 'Banco', inicial: 1480, desde: m(-3, 1), orden: 1 }, efectivo: { nombre: 'Efectivo', inicial: 60, desde: m(-3, 1), orden: 2 }, viaje: { nombre: 'Cuenta noruega', mon: 'NOK', inicial: 2400, desde: m(-3, 1), orden: 3 } },
    deudas: { coche: { nombre: 'Coche', orden: 1, cuotas: [180, 180, 180, 180, 180] }, ana: { nombre: 'Ana', orden: 2, cuotas: [50, 50, 50] }, dentista: { nombre: 'Dentista', orden: 3, cuotas: [0, 120, 120, 90] }, portatil: { nombre: 'Portátil', orden: 4, cuotas: [75, 75, 75, 75, 75, 75] } }, pagos: {},
    fijos: {}, movimientos: {}, presupuestos: { bares: 160, super: 260, transporte: 90 }, banca: { moneda2: 'NOK' }, metas: { colchon: { nombre: 'Colchón', objetivo: 1500, inicial: 350, orden: 1 }, japon: { nombre: 'Viaje a Japón', objetivo: 2400, inicial: 200, fecha: m(10, 1), orden: 2 } },
  };
  let s = 7, n = 0; const az = k => (s = s * 16807 % 2147483647) % k, mete = (t, importe, cat, nota, fecha, x = {}) => { if (fecha <= H) v.movimientos['d' + n++] = { t, importe, cat, nota, fecha, cuenta: 'banco', creado: n, ...x }; };
  for (const [id, t, nombre, importe, cat, dia] of [['nom', 'i', 'Nómina', 1650, 'nomina', 28], ['alq', 'g', 'Alquiler', 520, 'casa', 1], ['luz', 'g', 'Luz e internet', 68.4, 'suministros', 5], ['mov', 'g', 'Móvil', 15, 'suministros', 12], ['net', 'g', 'Netflix', 13.99, 'subs', 8], ['spo', 'g', 'Spotify', 10.99, 'subs', 17], ['gym', 'g', 'Gimnasio', 29.9, 'salud', 3]]) {
    let d = 0; while (m(d, dia) <= H) d++; v.fijos[id] = { t, nombre, importe, cat, cada: 'mes', desde: m(d, dia), cuenta: 'banco', auto: t === 'g' }; for (let k = -3; k <= 0; k++) mete(t, importe, cat, nombre, m(k, dia), { fijo: 'antes_' + id + k });
  }
  const G = [['super', 'Mercadona', 18, 46], ['super', 'Lidl', 12, 30], ['bares', 'Café', 1, 2], ['bares', 'Cena', 14, 24], ['bares', 'Cerveza', 3, 7], ['transporte', 'Gasolina', 30, 45], ['ocio', 'Cine', 8, 9], ['ropa', 'Zara', 20, 45], ['salud', 'Farmacia', 5, 14], ['transporte', 'Metro', 1, 3]];
  for (let d = -92; d <= 0; d++) for (let q = d ? az(3) : 1; q > 0; q--) { const [c, nota, a, b] = G[d ? az(G.length) : 2]; mete('g', a + az((b - a) * 100 + 1) / 100, c, nota, f(d), nota === 'Café' ? { cuenta: 'efectivo' } : {}); }
  for (let k = -3; k <= 0; k++) { mete('t', 40, null, '', m(k, 2), { destino: 'efectivo' }); mete('m', 60, null, '', m(k, 29), { meta: 'colchon' }); mete('i', 90 + az(120), 'extra', 'Encargo', m(k, 14)); }
  mete('g', 189, 'super', 'Rema 1000', f(-2), { mon: 'NOK', cuenta: 'viaje' }); mete('g', 42, 'transporte', 'Ruter', f(-2), { mon: 'NOK', cuenta: 'viaje' });
  for (const id in v.deudas) if (v.deudas[id].cuotas[0]) v.pagos[id + '--1'] = { pagado: true, fecha: m(-1, 10), cuenta: 'banco' };
  if (hoy.getDate() > 10) for (const id in v.deudas) if (id !== 'portatil') v.pagos[id + '--2'] = { pagado: true, fecha: m(0, 10), cuenta: 'banco' };
  let w = v; setTimeout(() => { datos(w, true); estado('demo'); });
  return { escribir(upd) { w = aplicar(w, upd); datos(w, true); } };
}
