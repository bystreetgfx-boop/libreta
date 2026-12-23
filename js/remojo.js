// Don Remojo, el cocodrilo de la casa: cuerpo, cara y gestos. Su humor (0 mustio, 1 eufórico) es la parte de deudas que llevas pagada.
import * as T from '../lib/three.js';

const TAU = Math.PI * 2, V = (x, y, z) => new T.Vector3(x, y, z), mez = (a, b, k) => a + (b - a) * k;
export const limpia = g => { const q = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(q.attributes)) if (k !== 'position' && k !== 'normal') q.deleteAttribute(k); return q; };
export const junta = l => T.mergeGeometries(l.map(limpia));
export const M = (color, roughness = .6, metalness = 0, x = {}) => new T.MeshStandardMaterial({ color, roughness, metalness, ...x });
export const torno = (pts, seg = 72) => new T.LatheGeometry(pts.map(([x, y]) => new T.Vector2(x, y)), seg);

export function crearRemojo({ ORO, sombras = true }) {
  const coco = new T.Group(), pon = (g, m, p, x = 0, y = 0, z = 0) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = sombras; p.add(o); return o; };
  /* Don Remojo: rechoncho, color menta, turbante de toalla y coco en la mano */
  const PIEL = M(0x3fae92, .42), OSC = M(0x23806f, .45), TRIPA = M(0xf6e3b4, .5), RIZO = M(0xfff6ea, .97), CORAL = M(0xf0785e, .95), NEGRO = M(0x1a1410, .12), HUESO = M(0xfffdf4, .3), CEJA = M(0x1c6455, .5);
  const esf = (r, sx, sy, sz, a = 32, b = 24) => new T.SphereGeometry(r, a, b).scale(sx, sy, sz);
  pon(esf(.86, 1.06, 1.08, .86), PIEL, coco, 0, .5, 0); pon(esf(.74, .92, 1.08, .55), TRIPA, coco, 0, .5, .40); pon(esf(.45, 1.15, .8, 1), PIEL, coco, 0, 1.22, .03);
  const cab = new T.Group(); cab.position.set(0, 1.55, .1); coco.add(cab);
  pon(esf(.52, 1.12, .86, 1), PIEL, cab, 0, .1, 0); for (const s of [-1, 1]) pon(esf(.27, 1, .85, 1), PIEL, cab, s * .4, -.06, .2);
  // hocico ancho y redondo, de caricatura
  const morro = (l, w, h, y0) => { const n = 24, m = 16, p = [], ix = []; for (let j = 0; j <= m; j++) { const v = j / m, tapa = Math.sqrt(Math.max(0, 1 - Math.pow(Math.max(0, (v - .78) / .22), 2))), a = w * (1 - .30 * Math.sin(v * 2.4) + .20 * Math.pow(v, 3)) * tapa, b = h * (1 - .38 * v) * (.25 + .75 * tapa); for (let i = 0; i <= n; i++) { const q = i / n * TAU, c = Math.cos(q), s = Math.sin(q); p.push(Math.sign(c) * Math.pow(Math.abs(c), .8) * a, y0 + Math.sign(s) * Math.pow(Math.abs(s), .85) * b * (tapa > .02 ? 1 : 0), v * l); } } for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + n + 1; ix.push(a, a + 1, b, a + 1, b + 1, b); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return g; };
  const L = 1.02; pon(morro(L, .43, .19, 0), PIEL, cab, 0, .04, .28); for (const s of [-1, 1]) { pon(esf(.095, 1.1, .8, 1), PIEL, cab, s * .15, .19, .28 + L * .87); pon(esf(.035, 1, .6, 1), NEGRO, cab, s * .16, .255, .28 + L * .9); pon(esf(.085, 1, .7, 1), M(0xf08a78, .6), cab, s * .5, -.03, .36); }
  const mand = new T.Group(); mand.position.set(0, -.13, .24); cab.add(mand); pon(morro(L * .96, .40, .105, 0), TRIPA, mand); pon(morro(L * .86, .30, .05, .075), M(0xc8443f, .45), mand); 
  { const l = [], c = v => .43 * (1 - .30 * Math.sin(v * 2.4) + .20 * v * v * v); for (const s of [-1, 1]) for (const v of [.2, .36, .52, .68, .8]) l.push(new T.ConeGeometry(.036, .1, 10).rotateX(Math.PI).translate(s * c(v) * .93, -.10, .28 + v * L)); pon(junta(l), HUESO, cab); }
  const parp = [], cejas = []; for (const s of [-1, 1]) { const o = new T.Group(); o.position.set(s * .27, .45, .27); cab.add(o); pon(esf(.215, 1, 1, .95), PIEL, o); pon(esf(.18, 1, 1, .9), HUESO, o, 0, .02, .065); pon(esf(.105, 1, 1, .5), M(0xc77a1e, .25), o, -s * .012, .015, .178); pon(esf(.062, .8, 1, .5), NEGRO, o, -s * .012, .015, .212); pon(esf(.02, 1, 1, .6), M(0xffffff, .1, 0, { emissive: 0xffffff }), o, .03, .055, .242); const pa = new T.Mesh(new T.SphereGeometry(.2, 24, 12, 0, TAU, 0, Math.PI / 2), OSC); pa.position.set(0, .02, .065); pa.castShadow = true; o.add(pa); parp.push(pa); const ce = new T.Mesh(new T.CapsuleGeometry(.04, .24, 6, 12).rotateZ(Math.PI / 2), CEJA); ce.position.set(0, .25, .16); o.add(ce); cejas.push({ ce, s }); }
  { const l = []; for (let i = 0; i < 6; i++) l.push(new T.ConeGeometry(.1 - i * .006, .2, 8).rotateX(-.9 - i * .12).translate(0, .28 - i * .27, -.55 - Math.sin(i * .6) * .22)); pon(junta(l), OSC, cab); }
  // turbante de rizo con raya coral
  const tur = new T.Group(); tur.position.set(0, .52, -.1); tur.rotation.set(-.2, 0, -.1); cab.add(tur); pon(new T.TorusGeometry(.38, .15, 16, 48).rotateX(Math.PI / 2).scale(1.08, 1, 1), RIZO, tur); pon(new T.TorusGeometry(.30, .15, 16, 48).rotateX(Math.PI / 2 + .12), CORAL, tur, 0, .17, 0); pon(new T.TorusGeometry(.20, .15, 16, 40).rotateX(Math.PI / 2 - .15), RIZO, tur, .02, .33, -.01); pon(esf(.2, 1, .8, 1), RIZO, tur, .05, .43, 0); pon(esf(.13, .75, 1.7, .6), RIZO, tur, .42, -.12, -.12).rotation.z = .35;
  // cadena con moneda
  pon(new T.TorusGeometry(.46, .035, 10, 60).rotateX(1.15), ORO, coco, 0, 1.0, .26); pon(junta([new T.CylinderGeometry(.17, .17, .045, 40).rotateX(Math.PI / 2), new T.TorusGeometry(.17, .025, 10, 40), new T.TorusGeometry(.1, .014, 8, 30).translate(0, 0, .024)]), ORO, coco, 0, .77, .84);
  // brazos
  const brazo = (s) => { const g = new T.Group(); g.position.set(s * .8, .92, .1); coco.add(g); pon(new T.CapsuleGeometry(.185, .42, 8, 18).translate(0, -.2, 0), PIEL, g); const a = new T.Group(); a.position.y = -.44; g.add(a); pon(new T.CapsuleGeometry(.16, .4, 8, 18).translate(0, -.24, 0), PIEL, a); const m = new T.Group(); m.position.y = -.55; a.add(m); pon(esf(.18, 1, .8, .95), PIEL, m); for (let i = -1; i <= 1; i++) pon(new T.CapsuleGeometry(.062, .11, 6, 12), PIEL, m, i * .105, -.13, .03).rotation.z = i * .22; pon(new T.CapsuleGeometry(.058, .08, 6, 12), PIEL, m, -s * .17, -.02, .06).rotation.z = -s * 1.1; return { g, a, m }; };
  const bi = brazo(1), bd = brazo(-1);
  const copa = new T.Group(); copa.position.set(0, -.2, .1); bd.m.add(copa); pon(torno([[0, -.24], [.17, -.2], [.25, -.05], [.235, .1], [.2, .14], [.175, .1]], 36), M(0x7a4b28, .85, 0, { side: T.DoubleSide }), copa); pon(new T.CircleGeometry(.19, 30).rotateX(-Math.PI / 2), M(0xfff6e0, .3), copa, 0, .09, 0); pon(new T.CylinderGeometry(.017, .017, .5, 8), M(0xf0785e, .5), copa, .07, .28, .03).rotation.z = -.28; pon(new T.ConeGeometry(.2, .1, 10, 1, true), M(0x1f8f93, .7, 0, { side: T.DoubleSide }), copa, -.09, .4, 0).rotation.z = .3; pon(new T.CylinderGeometry(.008, .008, .36, 6), M(0xcaa06a, .8), copa, -.05, .24, 0).rotation.z = .3;
  // patas y cola: solo se ven cuando sale del agua
  const bajo = new T.Group(); coco.add(bajo); for (const s of [-1, 1]) { const g = new T.Group(); g.position.set(s * .46, -.18, .18); g.rotation.set(-.9, 0, s * .35); bajo.add(g); pon(esf(.3, .9, 1.25, .95), PIEL, g); pon(esf(.21, 1, .7, 1.45), PIEL, g, 0, -.36, .14); for (let i = -1; i <= 1; i++) pon(esf(.07, 1, .8, 1.2), HUESO, g, i * .12, -.38, .42); }
  { const c = new T.CatmullRomCurve3([V(0, .15, -.5), V(0, -.15, -1.15), V(.1, -.1, -1.75), V(.25, .25, -2.2)]), g = new T.TubeGeometry(c, 30, .36, 16), p = g.attributes.position; for (let i = 0; i <= 30; i++) { const q = c.getPoint(i / 30), k = 1.05 - i / 30 * .95; for (let j = 0; j <= 16; j++) { const n = i * 17 + j; p.setXYZ(n, q.x + (p.getX(n) - q.x) * k, q.y + (p.getY(n) - q.y) * k, q.z + (p.getZ(n) - q.z) * k); } } g.computeVertexNormals(); pon(g, PIEL, bajo); const l = []; for (let i = 0; i < 7; i++) { const u = .1 + i * .125, q = c.getPoint(u); l.push(new T.ConeGeometry(.1 - i * .009, .22 - i * .015, 8).translate(q.x, q.y + .37 * (1.05 - u * .95) + .06, q.z)); } pon(junta(l), OSC, bajo); }
  // lágrima
  const lagr = pon(junta([new T.SphereGeometry(.05, 14, 10), new T.ConeGeometry(.043, .1, 14).translate(0, .07, 0)]), M(0x9fdcf5, .05, 0, { transparent: true, opacity: .85, emissive: 0x3a90b0, emissiveIntensity: .3 }), cab);
  let hu = 0, saluda = 0;
  /** pose de cada instante. habla: segundos de charla; risa: 0..1; modo: 'sentado' | 'vuelo' | 'nado' */
  function posar(t, dt, { humor, habla = 0, risa = 0, modo = 'sentado' }) {
    hu += (humor - hu) * Math.min(1, dt * 2.5); const m = hu, tr = 1 - Math.min(1, m * 1.9), fel = Math.max(0, (m - .45) / .55), h = Math.min(1, habla * 3), br = Math.sin(t * mez(1.2, 2.1, m)), ja = risa * Math.abs(Math.sin(t * 13));
    bajo.visible = modo !== 'sentado'; const e = 1.2; coco.scale.set(e - br * .006 + ja * .03, e + br * .012 - tr * .035 - ja * .05, e - br * .006 + ja * .03);
    cab.position.y = 1.55 - tr * .13; cab.rotation.set(.05 + tr * .30 + Math.sin(t * .8) * .025 - h * .06 - risa * .45 - fel * .07, mez(.52, .40, m) + Math.sin(t * mez(.3, .47, m)) * .13, Math.sin(t * mez(.4, 1.1, m)) * mez(.02, .07, m) + h * Math.sin(t * 5) * .03 + tr * .10);
    mand.rotation.x = .015 + fel * .17 + h * (.13 + .17 * Math.abs(Math.sin(t * 10.5))) + risa * (.28 + .22 * Math.abs(Math.sin(t * 13)));
    const pz = t % 4.1, pp = pz < .16 ? Math.sin(pz / .16 * Math.PI) : 0; for (const p of parp) p.rotation.x = -1.02 + pp * 1.85 * (1 - risa) + tr * .62 + fel * .12 + risa * .75;
    for (const { ce, s } of cejas) { ce.rotation.z = s * mez(-.78, -.10, Math.min(1, m * 1.8)) - s * risa * .05; ce.position.y = .235 + fel * .05 + h * .03; }
    tur.rotation.set(-.2, 0, -.1 - tr * .16); lagr.visible = m < .06; if (lagr.visible) { const u = (t * .22) % 1; lagr.position.set(-.34, .28 - u * .5, .47 + Math.sin(u * 2.4) * .05); lagr.scale.setScalar(u < .15 ? u / .15 : u > .85 ? (1 - u) / .15 : 1); }
    copa.visible = m >= .12 && modo === 'sentado';
    if (modo === 'vuelo') { bi.g.rotation.set(0, 0, 2.5); bd.g.rotation.set(0, 0, -2.5); bi.a.rotation.set(0, 0, .2); bd.a.rotation.set(0, 0, -.2); bi.m.rotation.set(0, 0, 0); bd.m.rotation.set(0, 0, 0); return; }
    if (modo === 'nado') { const r = Math.sin(t * 5); bi.g.rotation.set(-.4, 0, 1.75 + r * .45 + risa * .5); bd.g.rotation.set(-.4, 0, -1.75 - r * .45 - risa * .5); bi.a.rotation.set(-.4, 0, .3); bd.a.rotation.set(-.4, 0, -.3); bi.m.rotation.set(0, 0, 0); bd.m.rotation.set(0, 0, 0); return; }
    const sal = fel * (.5 + .5 * Math.sin(t * .37)) > .72 ? 1 : 0; saluda += (sal - saluda) * Math.min(1, dt * 4);       // de buen humor, de vez en cuando saluda
    bi.g.rotation.set(-.15, 0, mez(.42, .95, m) + br * .02 + saluda * 1.45); bi.a.rotation.set(-.35 * (1 - saluda), 0, mez(-.1, -.35, m) + h * Math.sin(t * 7) * .12 + saluda * (.9 + Math.sin(t * 9) * .35)); bi.m.rotation.set(0, 0, -.45 * (1 - saluda));
    if (copa.visible) { const b = .5 + .5 * Math.sin(t * .55); bd.g.rotation.set(-.55 - b * .18 - h * .2, 0, -.42); bd.a.rotation.set(-1.35 - b * .22 - h * .15, 0, .25); bd.m.rotation.set(1.9 + b * .40 + h * .35, 0, .17); }
    else { bd.g.rotation.set(-.15, 0, -.42 - br * .02); bd.a.rotation.set(-.35, 0, .1); bd.m.rotation.set(0, 0, .45); }
  }
  return { g: coco, tur, posar, pieles: { PIEL, OSC }, ya(h) { hu = h; } };
}
