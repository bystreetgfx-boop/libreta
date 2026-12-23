// Guardado: Firebase + copia local + cola de cambios pendientes.
// Cada cambio se ve al instante, se apunta en la cola y sale de ella cuando la nube confirma. Si cierras sin conexión, se reenvía al volver.
import { aplicar } from './plan.js';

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

  const pintar = () => datos(cola.reduce((v, op) => aplicar(v, op.upd), base || {}));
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

/** Libreta inventada, solo en memoria, para probar las celebraciones sin tocar nada real (#demo). */
export function abrirDemo({ datos, estado }) {
  const hoy = new Date();
  let v = {
    ajustes: { inicio: `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, '0')}`, dia: Math.min(28, hoy.getDate() + 2) },
    deudas: {
      luz: { nombre: 'Luz', orden: 1, cuotas: [40] }, ana: { nombre: 'Ana', orden: 2, cuotas: [100, 100] },
      taller: { nombre: 'Taller', orden: 3, cuotas: [120, 250, 80] }, banco: { nombre: 'Banco', orden: 4, cuotas: [200, 200, 450] },
    }, pagos: {},
  };
  setTimeout(() => { datos(v); estado('demo'); });
  return { escribir(upd) { v = aplicar(v, upd); datos(v); } };
}
