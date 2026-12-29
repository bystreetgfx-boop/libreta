// El logo en 3D: barras macizas, blancas por delante y de oro por los cantos, que crecen a lo largo de su trazo según lo pagado.
import * as T from '../lib/three.js';
import { TRAZOS, OJOS, OJO0, tramo, enPlano } from './logo.js';

const TAU = Math.PI * 2, FONDO = .088;
/** Barre un rectángulo redondeado por la línea. Las puntas acaban en semicírculo. q = momento en que aparece cada punto. */
function barra(pts, w, a, b, sal) {
  const n = pts.length, r = w / 2, L = [0]; for (let i = 1; i < n; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const tan = i => { const p = pts[Math.max(0, i - 1)], q = pts[Math.min(n - 1, i + 1)], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; };
  const an = [], C = 5; for (let i = C; i > 0; i--) { const f = i / C * Math.PI / 2; an.push([0, -Math.sin(f) * r, Math.cos(f)]); } for (let i = 0; i < n; i++) an.push([i, 0, 1]); for (let i = 1; i <= C; i++) { const f = i / C * Math.PI / 2; an.push([n - 1, Math.sin(f) * r, Math.cos(f)]); }
  const bi = Math.min(r * .62, FONDO * .55), per = []; for (const [sx, sz, f0] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (let k = 0; k <= 3; k++) { const f = (f0 + k / 3) * Math.PI / 2; per.push([sx * (r - bi), sz * (FONDO - bi), Math.cos(f), Math.sin(f)]); } per.push(per[0]);
  const base = sal.p.length / 3, m = per.length;
  for (const [i, d, k] of an) {
    const [tx, ty] = tan(i), nx = ty, ny = -tx, [x, y] = pts[i], q = a + (b - a) * Math.max(0, Math.min(1, (L[i] + d) / L[n - 1])), cap = d ? d / r : 0;
    for (const [px, pz, cx, cz] of per) { const u = (px + cx * bi) * k, z = pz + cz * bi; sal.p.push(x + nx * u + tx * d, y + ny * u + ty * d, z); const h = Math.hypot(cx, cz) || 1; sal.n.push((nx * cx * Math.sqrt(1 - cap * cap) + tx * cap * Math.abs(cx)) / h, (ny * cx * Math.sqrt(1 - cap * cap) + ty * cap * Math.abs(cx)) / h, cz / h); sal.q.push(q); }
  }
  for (let j = 0; j < an.length - 1; j++) for (let k = 0; k < m - 1; k++) { const A = base + j * m + k, B = A + m; sal.i.push(A, A + 1, B, B, A + 1, B + 1); }
}
function geometria() {
  const s = { p: [], n: [], q: [], i: [] };
  for (const [que, w, a, b, pts] of TRAZOS) {
    if (que !== 'boca') { barra(pts, w, a, b, s); continue; }
    let l = 0; const D = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1])), tot = D.reduce((x, y) => x + y); D.forEach((d, i) => { barra([pts[i], pts[i + 1]], w, a + (b - a) * l / tot, a + (b - a) * (l + d) / tot, s); l += d; });
  }
  for (const [x, y, r] of OJOS) { const g = new T.SphereGeometry(r, 26, 18), P = g.attributes.position, N = g.attributes.normal, base = s.p.length / 3; for (let i = 0; i < P.count; i++) { s.p.push(x + P.getX(i), y + P.getY(i), P.getZ(i) * .85); const v = [N.getX(i), N.getY(i), N.getZ(i) / .85], h = Math.hypot(...v); s.n.push(...v.map(e => e / h)); s.q.push(OJO0 + .002 + (1 - OJO0 - .004) * (P.getY(i) / r + 1) / 2); } for (const i of g.index.array) s.i.push(base + i); g.dispose(); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(s.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(s.n, 3)); g.setAttribute('q', new T.Float32BufferAttribute(s.q, 1)); g.setIndex(s.i); return g;
}
/** Dónde está ahora mismo la punta que crece (una o dos). */
function puntas(p) {
  const r = []; if (p <= 0 || p >= 1) return r;
  for (const [, , a, b, pts] of TRAZOS) { if (p <= a || p > b) continue; const D = pts.slice(1).map((q, i) => Math.hypot(q[0] - pts[i][0], q[1] - pts[i][1])); let l = tramo(p, a, b) * D.reduce((x, y) => x + y), i = 0; while (i < D.length - 1 && l > D[i]) l -= D[i++]; const k = l / D[i]; r.push([pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k]); }
  if (p > OJO0) for (const [x, y, R] of OJOS) r.push([x, y - R + 2 * R * tramo(p, OJO0, 1)]); return r;
}

/** El objeto 3D, para meterlo en cualquier escena. Mide 2 de alto, centrado. */
export function crearLogo({ claro = false } = {}) {
  const g = new T.Group(), geo = geometria(), u = { p: { value: 0 }, luz: { value: 0 }, t: { value: 0 } };
  const mat = (fantasma) => {
    const m = new T.MeshStandardMaterial({ color: 0xffffff, roughness: .25, metalness: 0, side: T.DoubleSide, transparent: fantasma, depthWrite: !fantasma });
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, u); s.vertexShader = 'attribute float q;varying float vQ;varying vec3 vN0;varying vec3 vP0;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvQ=q;vN0=normal;vP0=position;');
      s.fragmentShader = 'varying float vQ;varying vec3 vN0;varying vec3 vP0;uniform float p,luz,t;\n' + s.fragmentShader
        .replace('#include <color_fragment>', `#include <color_fragment>
bool hecho=p>=1.||(p>0.&&vQ<=p);if(${fantasma ? 'hecho' : '!hecho'})discard;
float cara=smoothstep(.42,.72,abs(vN0.z));float ojo=step(${OJO0.toFixed(3)}+.0015,vQ);cara=max(cara,ojo);
${fantasma ? (claro ? 'diffuseColor=vec4(vec3(.16,.06,.02),mix(.42,.34,cara));' : 'diffuseColor=vec4(mix(vec3(1.,.72,.34),vec3(1.,.93,.8),cara),mix(.40,.12,cara));') : 'diffuseColor.rgb=mix(vec3(1.,.66,.25),vec3(.50),cara);'}`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(.2,.3,cara);')
        .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>\nmetalnessFactor=${fantasma ? '0.' : '1.-cara'};`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
${fantasma ? (claro ? '' : 'totalEmissiveRadiance+=vec3(.5,.3,.1);') : `float filo=p<1.?exp(-(p-vQ)*70.):0.;totalEmissiveRadiance+=vec3(1.,.55,.14)*filo*(1.5+.5*sin(t*6.))+vec3(1.,.985,.96)*cara*(.62+.25*vN0.z*vN0.z)+vec3(1.,.8,.5)*luz*(.25+.5*exp(-abs(vP0.y-1.3+mod(t*1.6,3.4)-.4)*5.))+vec3(1.)*ojo*step(1.,p)*(.55+.25*sin(t*2.4));`}`);
    };
    m.customProgramCacheKey = () => 'logo' + fantasma + claro; return m;
  };
  const hecho = new T.Mesh(geo, mat(false)), falta = new T.Mesh(geo, mat(true)); falta.renderOrder = 1; g.add(hecho, falta); hecho.castShadow = true;
  // chispas en la punta que crece
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, '#fff'); gr.addColorStop(.25, 'rgba(255,214,130,.9)'); gr.addColorStop(1, 'rgba(255,140,30,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
  const N = 70, gc = new T.BufferGeometry(), pc = new Float32Array(N * 3).fill(99), ch = Array.from({ length: N }, () => ({ v: [0, 0, 0], q: 0 })); gc.setAttribute('position', new T.Float32BufferAttribute(pc, 3)); const chis = new T.Points(gc, new T.PointsMaterial({ map: new T.CanvasTexture(c), size: .13, transparent: true, depthWrite: false })); chis.frustumCulled = false; g.add(chis); let ci = 0, toca = 0;
  let meta = 0, va = 0, t = 0, luz = 0, vel = .22;
  return {
    g, get valor() { return va; }, get meta() { return meta; }, get creciendo() { return Math.abs(meta - va) > 1e-4; },
    /** ya: sin animar. seg: cuánto tarda en construirse */
    poner(p, ya = false, seg = 0) { meta = p; if (ya) va = p; vel = seg ? Math.max(.02, Math.abs(p - va)) / seg : .22; u.p.value = va; },
    desde(p) { va = p; u.p.value = p; }, brilla() { luz = 1; },
    mover(dt) {
      t += dt; u.t.value = t; const d = meta - va, crece = d > 1e-4; if (Math.abs(d) <= vel * dt || d < 0) { if (crece && meta >= 1) luz = 1; va = meta; } else va += Math.sign(d) * vel * dt; u.p.value = va;
      luz = Math.max(va >= 1 ? .35 : 0, luz - dt * .4); u.luz.value = luz; const P = puntas(va); toca -= dt;
      if (P.length && toca <= 0) { toca = crece ? .012 : .28; for (const [a, b] of P) { const s = ch[ci], k = ci++ % N; if (ci >= N) ci = 0; pc.set([a, b, FONDO], k * 3); const f = Math.random() * TAU, m = (crece ? .9 : .35) * (.4 + Math.random()); s.v = [Math.cos(f) * m, Math.sin(f) * m + .35, Math.random() * m]; s.q = .3 + Math.random() * .5; } }
      const A = gc.attributes.position; ch.forEach((s, k) => { if (s.q > 0) { s.q -= dt; s.v[1] -= 2.2 * dt; for (let i = 0; i < 3; i++) pc[k * 3 + i] += s.v[i] * dt; if (s.q <= 0) pc[k * 3] = 99; } A.setXYZ(k, pc[k * 3], pc[k * 3 + 1], pc[k * 3 + 2]); }); A.needsUpdate = true;
    },
  };
}

/** La insignia que va contigo por todas las pantallas: un solo lienzo que se muda de hueco en hueco. */
export function crearInsignia({ foto, quieto }) {
  const cv = document.createElement('canvas'); cv.className = 'logo3d'; cv.setAttribute('aria-hidden', 'true');
  const R = new T.WebGLRenderer({ canvas: cv, alpha: true, antialias: true, powerPreference: 'low-power' }); R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.05;
  const S = new T.Scene(), cam = new T.PerspectiveCamera(22, 1, .1, 50), logo = crearLogo(), eje = new T.Group(); S.add(eje); eje.add(logo.g);
  { const s = new T.Scene(), tex = new T.Texture(foto); tex.colorSpace = T.SRGBColorSpace; tex.needsUpdate = true; s.add(new T.Mesh(new T.SphereGeometry(50, 32, 16), new T.MeshBasicMaterial({ map: tex, side: T.BackSide }))); for (const [w, h, a, b, c, f] of [[26, 9, -14, 22, 24, 8], [7, 26, 30, 6, 14, 7], [6, 22, -32, 2, 8, 5]]) { const m = new T.Mesh(new T.BoxGeometry(w, h, .5), new T.MeshBasicMaterial({ color: new T.Color(0xffdca8).multiplyScalar(f) })); m.position.set(a, b, c); m.lookAt(0, 0, 0); s.add(m); } const p = new T.PMREMGenerator(R); S.environment = p.fromScene(s, .02).texture; S.environmentIntensity = .8; p.dispose(); }
  const l = new T.DirectionalLight(0xfff0dc, 2.2); l.position.set(-3, 4, 6); S.add(l);
  let hueco = null, visible = false, raf = 0, ult = 0, t = 0, yaw = 0, vy = 0, arr = false, vivo = true;
  const medir = () => { const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return; R.setPixelRatio(Math.min(devicePixelRatio || 1, 2.5)); R.setSize(w, h, false); cam.aspect = w / h; cam.position.z = Math.max(1.16, .92 / cam.aspect) / Math.tan(11 * Math.PI / 180); cam.updateProjectionMatrix(); };
  const pinta = dt => { t += dt; if (!arr) { const o = Math.round(yaw / TAU) * TAU; if (Math.abs(vy) < 2.6) { vy += (o - yaw) * 6 * dt; vy *= Math.exp(-3 * dt); } else vy *= Math.exp(-1.1 * dt); yaw += vy * dt; } logo.mover(dt); eje.rotation.set(Math.sin(t * .7) * .05, yaw + (quieto ? -.32 : Math.sin(t * .8) * .42), 0); eje.position.y = quieto ? 0 : Math.sin(t * 1.3) * .015; R.render(S, cam); };
  const paso = a => { raf = 0; const dt = Math.min((a - (ult || a - 16)) / 1000, .05); ult = a; pinta(dt); sigue(); };
  const sigue = () => { if (vivo && visible && !quieto && !document.hidden && !raf) raf = requestAnimationFrame(paso); };
  const para = () => { cancelAnimationFrame(raf); raf = 0; ult = 0; };
  new IntersectionObserver(e => { visible = e.at(-1).isIntersecting; if (visible) { medir(); pinta(0); sigue(); } else para(); }).observe(cv); new ResizeObserver(() => { medir(); pinta(0); }).observe(cv);
  document.addEventListener('visibilitychange', () => document.hidden ? para() : sigue());
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); vivo = false; para(); document.documentElement.classList.remove('con-logo'); }); cv.addEventListener('webglcontextrestored', () => { vivo = true; document.documentElement.classList.add('con-logo'); medir(); sigue(); });
  let x0 = 0, x = 0, id = null, mov = false, v = 0;
  cv.addEventListener('pointerdown', e => { id = e.pointerId; x0 = x = e.clientX; mov = false; v = 0; }); addEventListener('pointermove', e => { if (e.pointerId !== id) return; if (!mov && Math.abs(e.clientX - x0) < 7) return; mov = arr = true; v = (e.clientX - x) * .9; yaw += (e.clientX - x) * .014; x = e.clientX; if (quieto) pinta(0); });
  for (const f of ['pointerup', 'pointercancel']) addEventListener(f, e => { if (e.pointerId !== id) return; id = null; arr = false; if (mov) vy = Math.max(-14, Math.min(14, v)); }); cv.addEventListener('click', e => { if (mov) { e.stopPropagation(); e.preventDefault(); mov = false; } });
  document.documentElement.classList.add('con-logo');
  return {
    en(el) { if (!el || el === hueco) return; hueco = el; el.append(cv); medir(); pinta(0); sigue(); },
    poner(p, ya) { logo.poner(p, ya || quieto, Math.min(3.2, 1.1 + Math.abs(p - logo.valor) * 6)); if (quieto || !raf) pinta(0); },
    repite() { if (quieto) return; const m = logo.meta; if (m > 0) { logo.desde(0); logo.poner(m, false, 1 + m * 2.4); } vy = 9; logo.brilla(); sigue(); },
    get info() { return { valor: logo.valor, meta: logo.meta, hueco: hueco?.className, tri: R.info.render.triangles }; },
  };
}
export { enPlano };
