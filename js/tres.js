// Lo que es 3D de verdad: el templo (una columna por mes, piedra que se vuelve oro), la corona y la moneda de las ceremonias.
// El plano z=0 coincide con los píxeles de la página, así que cada pieza se coloca leyendo la caja de su elemento HTML.
import * as T from '../lib/three.js';
import { crearRemojo, junta, M as mat, torno } from './remojo.js';

const DIST = 1500, TAU = Math.PI * 2, suave = (a, b, v, dt) => a + (b - a) * (1 - Math.exp(-v * dt));
const HOR = -.27, INCL = .12;                                                // giro de reposo: se le ve el costado

export function crearTres({ cielo, templo, corona, mascota, foto, quieto }) {
  const canvas = document.createElement('canvas'); canvas.className = 'tres'; canvas.setAttribute('aria-hidden', 'true');
  const R = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
  R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.12; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap;
  cielo.append(canvas);

  /* el propio atardecer ilumina y se refleja en el oro */
  const entorno = (() => {
    const s = new T.Scene(), tex = new T.Texture(foto); tex.colorSpace = T.SRGBColorSpace; tex.needsUpdate = true;
    s.add(new T.Mesh(new T.SphereGeometry(50, 32, 16), new T.MeshBasicMaterial({ map: tex, side: T.BackSide })));
    const foco = (w, h, x, y, z, c, f) => { const m = new T.Mesh(new T.BoxGeometry(w, h, .5), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(f) })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
    foco(26, 7, -14, 22, 24, '#ffe2b0', 9); foco(6, 26, 30, 6, 14, '#ffb45e', 7); foco(5, 22, -32, 2, 8, '#ff8a3c', 5); foco(30, 3, 0, -6, 34, '#fff0d0', 2.2);
    const p = new T.PMREMGenerator(R), e = p.fromScene(s, .02).texture; p.dispose(); return e;
  })();

  /* materiales */
  const piedraOro = () => {
    const m = new T.MeshStandardMaterial({ color: 0xffffff, envMapIntensity: 1 }); m.u = { nivel: { value: -1e4 }, tope: { value: 1 }, brasa: { value: 0 } };
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, m.u);
      s.vertexShader = 'varying vec3 vL;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvL=position;');
      s.fragmentShader = `varying vec3 vL;uniform float nivel,tope,brasa;
float hh(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float nn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(hh(i),hh(i+vec3(1,0,0)),f.x),mix(hh(i+vec3(0,1,0)),hh(i+vec3(1,1,0)),f.x),f.y),mix(mix(hh(i+vec3(0,0,1)),hh(i+vec3(1,0,1)),f.x),mix(hh(i+vec3(0,1,1)),hh(i+vec3(1,1,1)),f.x),f.y),f.z);}
` + s.fragmentShader
        .replace('#include <color_fragment>', `#include <color_fragment>
float veta=nn(vL*.09+40.)*.6+nn(vL*.33+9.)*.4;
float borde=nivel+(nn(vec3(vL.xz*.35,3.))-.5)*3.;
float oro=1.-smoothstep(borde-.6,borde+.6,vL.y);
diffuseColor.rgb=mix(vec3(.27,.20,.145)*(.62+.66*veta),vec3(.98,.64,.25),oro);`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(.86,.23+.10*veta,oro);')
        .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor=oro;')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vec3(1.,.55,.16)*(exp(-abs(vL.y-borde)*.55)*step(.5,nivel)*step(nivel,tope-.5)*(.7+brasa*2.)+oro*brasa*.35);');
    };
    return m;
  };
  const ORO = new T.MeshStandardMaterial({ color: new T.Color(1, .70, .29), metalness: 1, roughness: .2 });
  const RUBI = new T.MeshStandardMaterial({ color: 0x9c0f1c, metalness: .15, roughness: .08, emissive: 0x3a0206 });

  /* escena principal */
  const S = new T.Scene(); S.environment = entorno;
  const cam = new T.PerspectiveCamera(20, 1, 200, 4000); cam.position.z = DIST;
  const luz = new T.DirectionalLight(0xffd9a0, 3); luz.castShadow = true; luz.shadow.mapSize.set(1024, 1024); luz.shadow.bias = -.0006; luz.shadow.normalBias = 1.2; luz.shadow.radius = 3;
  const contra = new T.DirectionalLight(0xff9a45, 2.2); S.add(luz, luz.target, contra, contra.target);
  const giro = new T.Group(), gCor = new T.Group(); S.add(giro, gCor);
  let G = null, W = 0, H = 0, activa = false;

  function superficie(nu, nv, fn) {                              // malla paramétrica cerrada en u
    const p = [], ix = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) p.push(...fn(i / nu, j / nv));
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; ix.push(a, b, a + 1, b, b + 1, a + 1); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals();
    const n = g.attributes.normal;                               // cose la junta
    for (let j = 0; j <= nv; j++) { const a = j * (nu + 1), b = a + nu, v = [0, 1, 2].map(k => n.array[a * 3 + k] + n.array[b * 3 + k]), l = Math.hypot(...v) || 1; v.forEach((x, k) => { n.array[a * 3 + k] = n.array[b * 3 + k] = x / l; }); }
    return g;
  }
  const limpia = g => { const q = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(q.attributes)) if (k !== 'position' && k !== 'normal') q.deleteAttribute(k); return q; };
  const caja = (w, h, d, x, y, z) => limpia(new T.BoxGeometry(w, h, d).translate(x, y, z));
  function columna(h, r) {
    const hc = h * .085, hb = h * .05, f = h - hc * 1.55 - hb;
    const fuste = superficie(96, 10, (u, v) => { const a = -u * TAU, k = Math.abs(Math.sin(a * 8)), rr = r * (1 - .20 * v - .035 * Math.sin(v * Math.PI) * -1) * (.90 + .10 * (1 - Math.pow(k, .8))); return [Math.cos(a) * rr, hb + v * f, Math.sin(a) * rr]; });
    const torno = pts => limpia(new T.LatheGeometry(pts.map(([x, y]) => new T.Vector2(x, y)), 40));
    const t = hb + f;
    return T.mergeGeometries([limpia(fuste),
      torno([[0, 0], [r * 1.22, 0], [r * 1.27, hb * .3], [r * 1.2, hb * .62], [r * 1.02, hb * .8], [r, hb]]),
      torno([[r * .78, t], [r * .86, t + hc * .12], [r * .82, t + hc * .25], [r * 1.0, t + hc * .5], [r * 1.24, t + hc * .85], [r * 1.26, t + hc], [0, t + hc]]),
      caja(r * 2.7, hc * .55, r * 2.7, 0, t + hc * 1.275, 0)]);
  }
  const quitar = g => { g.traverse(o => { if (o.isMesh) { o.geometry.dispose(); if (o.material.u) o.material.dispose(); } }); g.clear(); };

  function construirTemplo(xs, h, paso) {
    quitar(giro);
    const n = xs.length, r = Math.min(paso * .25, h * .115), sd = Math.min(Math.max(paso, r * 3), h * .5), filas = 3, D = sd * (filas - 1), ancho = xs[n - 1] - xs[0], vuelo = r * 1.75;
    const geo = columna(h, r), cols = [], sombra = (g, m) => { const o = new T.Mesh(g, m); o.castShadow = o.receiveShadow = true; giro.add(o); return o; };
    for (let i = 0; i < n; i++) { const m = piedraOro(); m.u.tope.value = h; cols.push({ mat: m, v: 0, meta: 0 }); for (let k = 0; k < filas; k++) if (k !== 1 || i === 0 || i === n - 1) sombra(geo, m).position.set(xs[i], 0, D / 2 - k * sd); }
    // gradas
    const mB = piedraOro(), A = ancho + vuelo * 2, B = D + vuelo * 2, e = h * .036;
    sombra(T.mergeGeometries([0, 1, 2].map(i => caja(A + i * e * 2.2, e, B + i * e * 2.2, 0, -e * (i + .5), 0))), mB);
    // techo
    const mT = piedraOro(), al = h * .10, gt = Math.min(A * .115 + h * .06, h * .5), y0 = h, y1 = h + al * 1.35, sh = new T.Shape();
    const hw = A / 2 + e; sh.moveTo(-hw, 0); sh.lineTo(hw, 0); sh.lineTo(0, gt); sh.closePath();
    const nucleo = limpia(new T.ExtrudeGeometry(sh, { depth: B - e * 1.6, bevelEnabled: false }).translate(0, y1, -(B - e * 1.6) / 2));
    const ang = Math.atan2(gt, hw), lar = Math.hypot(gt, hw) + e * 1.2, alero = s => limpia(new T.BoxGeometry(lar, e * .9, B + e * 2.4).translate(lar / 2 - e * .2, 0, 0).rotateZ(-ang).scale(s, 1, 1).translate(0, y1 + gt + e * .35, 0));
    const a2 = alero(1), a3 = limpia(new T.BoxGeometry(lar, e * .9, B + e * 2.4).translate(-lar / 2 + e * .2, 0, 0).rotateZ(ang).translate(0, y1 + gt + e * .35, 0));
    const tejas = [], nj = Math.max(8, Math.round(B / (e * 3.4)));
    for (let i = 0; i <= nj; i++) for (const s of [-1, 1]) tejas.push(limpia(new T.CylinderGeometry(e * .5, e * .5, lar * .985, 7).rotateZ(Math.PI / 2).translate(s * (lar / 2 - e * .2), 0, 0).rotateZ(-s * ang).translate(0, y1 + gt + e * .8, -B / 2 - e + i * (B + e * 2) / nj)));
    tejas.push(limpia(new T.CylinderGeometry(e * .8, e * .8, B + e * 2.6, 10).rotateX(Math.PI / 2).translate(0, y1 + gt + e * .7, 0)));
    const tri = []; const nt = Math.max(n * 2, 6); for (let i = 0; i <= nt; i++) for (const z of [1, -1]) for (const q of [-1, 0, 1]) tri.push(caja(r * .13, al * .5, e * .5, -ancho / 2 + i * ancho / nt + q * r * .22, y0 + al * .55, z * (B / 2 - e * .1)));
    sombra(T.mergeGeometries([caja(A, al, B, 0, y0 + al / 2, 0), caja(A + e * 2.4, al * .35, B + e * 2.4, 0, y0 + al * 1.175, 0), nucleo, a2, a3, ...tejas, ...tri]), mT);
    const sol = new T.Mesh(new T.SphereGeometry(gt * .2, 32, 16), ORO); sol.scale.z = .35; sol.position.set(0, y1 + gt * .38, (B - e * 1.6) / 2); giro.add(sol);
    G = { cols, h, alto: y1 + gt + e, mB, mT, mbv: 0, mtv: 0, D, B, A };
    for (const m of [mB, mT]) m.u.tope.value = 1e6;
    const L = Math.max(A, h * 1.6); luz.shadow.camera.left = luz.shadow.camera.bottom = -L * .62; luz.shadow.camera.right = luz.shadow.camera.top = L * .62; luz.shadow.camera.near = 10; luz.shadow.camera.far = 2600; luz.shadow.camera.updateProjectionMatrix();
  }
  function construirCorona(r) {
    quitar(gCor); const P = 7, alto = r * 1.15, pico = u => { const k = Math.abs(((u * P) % 1) - .5) * 2; return Math.pow(k, 1.25); };
    const pared = d => superficie(140, 8, (u, v) => { const a = -u * TAU * (d > 0 ? 1 : -1), uu = d > 0 ? u : 1 - u, y = v * (alto * .40 + alto * .60 * pico(uu)), rr = r * (.86 + .20 * y / alto) + d * r * .035; return [Math.cos(a) * rr, y, Math.sin(a) * rr]; });
    const canto = superficie(140, 1, (u, v) => { const a = -u * TAU, y = alto * .40 + alto * .60 * pico(u), rr = r * (.86 + .20 * y / alto) + (.5 - v) * r * .07; return [Math.cos(a) * rr, y, Math.sin(a) * rr]; });
    const g = [limpia(pared(1)), limpia(pared(-1)), limpia(canto)], gemas = [];
    for (const [y, k] of [[.03, .06], [.30, .042]]) g.push(limpia(new T.TorusGeometry(r * (.88 + .2 * y), r * k, 12, 80).rotateX(Math.PI / 2).translate(0, alto * y, 0)));
    for (let i = 0; i < P; i++) { const a = -i / P * TAU, b = -(i + .5) / P * TAU, R1 = r * 1.06; g.push(limpia(new T.SphereGeometry(r * .1, 16, 12).translate(Math.cos(a) * R1, alto * 1.05, Math.sin(a) * R1))); for (const q of [a, b]) gemas.push(limpia(new T.SphereGeometry(r * .068, 14, 10).translate(Math.cos(q) * r * .935, alto * .165, Math.sin(q) * r * .935))); }
    const m = new T.MeshStandardMaterial({ color: ORO.color, metalness: 1, roughness: .2, side: T.DoubleSide });
    const c = new T.Mesh(T.mergeGeometries(g), m), j = new T.Mesh(T.mergeGeometries(gemas), RUBI); c.position.y = j.position.y = -alto / 2; gCor.add(c, j);
  }

  /* Don Remojo en su barreño: el agua sube con lo pagado */
  const rem = crearRemojo({ ORO, sombras: false }), gM = new T.Group(); S.add(gM); gM.add(rem.g); rem.g.position.y = -.12; let humor = 0, habla = 0, aguaM; gM.visible = false;
  { const b = (g, m) => { const o = new T.Mesh(g, m); gM.add(o); return o; }; b(torno([[.98, -.62], [1.30, .30], [1.36, .36], [1.30, .42], [1.22, .36], [.94, -.55], [0, -.55]], 56), mat(0xa86a3a, .62, 0, { side: T.DoubleSide })); b(junta([[1.07, -.34], [1.23, .10]].map(([r, y]) => new T.TorusGeometry(r, .035, 10, 60).rotateX(Math.PI / 2).translate(0, y, 0))), ORO); { const l = []; for (let i = 0; i < 22; i++) { const a = i / 22 * TAU; l.push(new T.BoxGeometry(.012, .92, .012).rotateZ(-.33).translate(1.155, -.14, 0).rotateY(a)); } b(junta(l), mat(0x5c3417, .8)); } aguaM = b(new T.CircleGeometry(1, 48).rotateX(-Math.PI / 2), mat(0x4fc3cf, .06, .1, { transparent: true, opacity: .88 })); }
  const burM = new T.InstancedMesh(new T.SphereGeometry(.07, 10, 8), mat(0xffffff, .05, 0, { transparent: true, opacity: .7 }), 26), OM = new T.Object3D(); burM.frustumCulled = false; gM.add(burM);
  function moverMascota(dt) {
    habla = Math.max(0, habla - dt); const y = -.42 + .66 * Math.min(1, humor * 1.15 + .02), r = 1.0 + (y + .55) * .33; aguaM.position.y = y + Math.sin(t * 2) * .008; aguaM.scale.set(r, 1, r);
    for (let i = 0; i < 26; i++) { const u = (t * (.4 + i % 5 * .12) + i * .618) % 1, a = i * 2.4, q = r * .92 * Math.sqrt((i + .5) / 26); OM.position.set(Math.cos(a) * q, y + u * .05, Math.sin(a) * q); OM.scale.setScalar(i < 26 * humor ? Math.sin(u * Math.PI) * 1.2 + .001 : .001); OM.updateMatrix(); burM.setMatrixAt(i, OM.matrix); } burM.instanceMatrix.needsUpdate = true;
    rem.posar(t, dt, { humor, habla, risa: humor >= 1 ? Math.min(1, habla) : 0 }); gM.rotation.set(.16, -.16 + mx * .5, 0);
  }

  /* moneda de las ceremonias */
  const M = new T.Scene(); M.environment = entorno; M.environmentIntensity = 1.9; const camM = new T.PerspectiveCamera(26, 1, .1, 50); camM.position.z = 5.6;
  const lm = new T.DirectionalLight(0xffe8c0, 2.4); lm.position.set(-2, 3, 4); M.add(lm);
  const mon = new T.Group(); M.add(mon); let marr = false, enMedalla = false, mt = 0, mv = 0, mg = 0, mAng = 0;
  function cara(txt) {
    const c = document.createElement('canvas'); c.width = c.height = 1024; const x = c.getContext('2d');
    x.fillStyle = '#555'; x.fillRect(0, 0, 1024, 1024); x.translate(512, 512); x.strokeStyle = x.fillStyle = '#fff'; x.lineJoin = 'round';
    x.lineWidth = 12; x.beginPath(); x.arc(0, 0, 418, 0, TAU); x.stroke();
    for (let i = 0; i < 72; i++) { const a = i / 72 * TAU; x.beginPath(); x.arc(Math.cos(a) * 452, Math.sin(a) * 452, 9, 0, TAU); x.fill(); }
    if (txt) {
      let t = 250; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; do { x.font = `600 ${t}px Cinzel,serif`; t -= 6; } while (x.measureText(txt).width > 700);
      x.fillText(txt, 0, t * .36); corona2(x, 0, -245, 2.7);
      for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const a = Math.PI / 2 + s * (.16 + i * .135); x.save(); x.translate(Math.cos(a) * 340, Math.sin(a) * 340); x.rotate(a + s * (Math.PI / 2 + .45)); x.beginPath(); x.ellipse(0, 0, 32, 12, 0, 0, TAU); x.fill(); x.restore(); }
    } else { corona2(x, 0, -40, 8); x.font = '600 84px Cinzel,serif'; x.textAlign = 'center'; x.fillText('Yo consigo', 0, 260); }
    x.filter = 'blur(2px)'; x.setTransform(1, 0, 0, 1, 0, 0); x.drawImage(c, 0, 0); x.filter = 'none';
    return c;
  }
  function corona2(x, cx, cy, s) { x.save(); x.translate(cx, cy); x.scale(s, s); x.beginPath(); [[-23, 14], [-19, -10], [-9, 2], [0, -16], [9, 2], [19, -10], [23, 14]].forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.closePath(); x.fill(); x.fillRect(-23, 17, 46, 5); for (const [a, b] of [[-19, -13], [0, -19], [19, -13]]) { x.beginPath(); x.arc(a, b, 3, 0, TAU); x.fill(); } x.restore(); }
  function acunar(txt) {
    mon.traverse(o => { if (o.isMesh) { o.geometry.dispose(); for (const m of [o.material].flat()) { m.bumpMap?.dispose(); m.map?.dispose(); m.dispose(); } } }); mon.clear();
    const canto = superficie(360, 6, (u, v) => { const a = -u * TAU, s = v * 2 - 1, r = 1.02 - .045 * Math.pow(Math.abs(s), 6) + (Math.abs(s) < .8 ? .010 * Math.sin(a * 90) : 0); return [Math.cos(a) * r, Math.sin(a) * r, s * .085]; });
    mon.add(new T.Mesh(canto, new T.MeshStandardMaterial({ color: ORO.color, metalness: 1, roughness: .26, side: T.DoubleSide })));
    [txt, ''].forEach((t, i) => {
      const c = cara(t), b = new T.CanvasTexture(c), k = document.createElement('canvas'); k.width = k.height = 512; const x = k.getContext('2d'); x.drawImage(c, 0, 0, 512, 512); x.globalCompositeOperation = 'lighten'; x.fillStyle = '#c4b8a4'; x.fillRect(0, 0, 512, 512); const m = new T.CanvasTexture(k); m.colorSpace = T.SRGBColorSpace; b.anisotropy = m.anisotropy = 8;
      const g = new T.CylinderGeometry(.985, .985, .001, 96, 1); g.rotateX(Math.PI / 2).rotateZ(Math.PI / 2); // solo sirve su tapa delantera
      const o = new T.Mesh(g, [new T.MeshBasicMaterial({ visible: false }), new T.MeshStandardMaterial({ color: ORO.color, map: m, metalness: 1, roughness: .3, bumpMap: b, bumpScale: 5 }), new T.MeshBasicMaterial({ visible: false })]);
      o.position.z = i ? -.078 : .078; if (i) o.rotation.y = Math.PI; mon.add(o);
    });
  }

  /* medidas */
  let calidad = 1, firma = '';
  function medir() {
    if (enMedalla) { const c = canvas.clientWidth || 280; R.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); R.setSize(c, c, false); camM.aspect = 1; camM.updateProjectionMatrix(); return; }
    W = cielo.clientWidth; H = cielo.clientHeight; if (!W || !H) return;
    R.setPixelRatio(Math.min(devicePixelRatio || 1, 2) * calidad); R.setSize(W, H, false);
    cam.aspect = W / H; cam.fov = Math.atan(H / 2 / DIST) * 2 * 180 / Math.PI; cam.updateProjectionMatrix();
    const b0 = cielo.getBoundingClientRect(), co = corona.getBoundingClientRect();
    const rc = co.width * .43; if (rc !== medir.rc) { medir.rc = rc; construirCorona(rc); }
    gCor.position.set(co.left + co.width / 2 - b0.left - W / 2, H / 2 - (co.top + co.height / 2 - b0.top), 0);
    const mo = mascota.getBoundingClientRect(); gM.visible = mo.width > 0; if (gM.visible) { const k = mo.height / 3.55; gM.scale.setScalar(k); gM.position.set(mo.left + mo.width / 2 - b0.left - W / 2, H / 2 - (mo.bottom - b0.top) + k * .86, 0); }
    if (!templo.offsetParent) { luz.position.set(gM.position.x - 420, gM.position.y + 620, 760); luz.target.position.copy(gM.position); contra.position.set(gM.position.x + 500, gM.position.y + 300, -500); contra.target.position.copy(gM.position); activa = giro.visible = false; document.documentElement.classList.add('con3d'); return; }   // en Inicio solo se ve la corona
    const cs = [...templo.querySelectorAll('.col')], cabe = cs.length && templo.scrollWidth <= templo.clientWidth + 2;
    activa = !!cabe; document.documentElement.classList.toggle('con3d', activa); giro.visible = activa; if (!activa) { G = null; firma = ''; return; }
    const cj = cs.map(c => c.querySelector('svg').getBoundingClientRect()), paso = cs[0].getBoundingClientRect().width, h = cj[0].height, medio = (cj[0].left + cj[cj.length - 1].right) / 2, f = [cs.length, paso, h].join();
    if (f !== firma) { firma = f; construirTemplo(cj.map(c => (c.left + c.width / 2 - medio) * .9), h * .9, paso * .9); nivelar(true); }
    encajar(medio - b0.left - W / 2, H / 2 - (cj[0].bottom - b0.top) - 3, Math.min(W - 24, cj[cj.length - 1].right - cj[0].left + 34),
      cj[0].bottom - document.getElementById('cifra').getBoundingClientRect().bottom - 8);
    luz.target.position.copy(giro.position); contra.target.position.copy(giro.position);
    luz.position.copy(giro.position); luz.position.x -= 420; luz.position.y += 620; luz.position.z += 760;
    contra.position.copy(giro.position); contra.position.x += 500; contra.position.y += 260; contra.position.z -= 700;
  }

  /** Escala y coloca el templo para que, en reposo, ocupe justo el hueco entre los textos de arriba y los meses de abajo. */
  function encajar(cx, abajo, ancho, alto) {
    const mide = k => {
      let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; const c = Math.cos(HOR - .13), s = Math.sin(HOR - .13), cp = Math.cos(INCL), sp = Math.sin(INCL);
      for (const [x, y, z] of [-1, 1].flatMap(a => [-1, 1].flatMap(b => [[a * G.A * .53, -G.h * .11, b * G.B * .56], [a * G.A * .53, G.h * 1.14, b * G.B * .56], [0, G.alto, b * G.B * .54]]))) {
        const X = (x * c + z * s) * k, Z = (z * c - x * s) * k, Y = y * k * cp - Z * sp, f = DIST / (DIST - (Z * cp + y * k * sp));
        x0 = Math.min(x0, X * f); x1 = Math.max(x1, X * f); y0 = Math.min(y0, Y * f); y1 = Math.max(y1, Y * f);
      } return [x0, x1, y0, y1];
    };
    let k = 1; for (let i = 0; i < 4; i++) { const [a, b, c, d] = mide(k); k *= Math.min(ancho / (b - a), alto / (d - c)); }
    const [a, b, c] = mide(k); giro.scale.setScalar(k); giro.position.set(cx - (a + b) / 2, abajo - c, 0);
  }

  /* estado */
  let partes = [], libre = false, brasa = 0;
  const nivelar = ya => { if (!G) return; G.cols.forEach((c, i) => { c.meta = partes[i] || 0; if (ya || quieto) c.v = c.meta; }); if (ya || quieto) G.mtv = G.mbv = libre ? 1 : 0; };
  /* movimiento */
  let t = 0, ult = 0, raf = 0, visible = true, yaw = HOR, vy = 0, arr = false, yMeta = 0, cg = 0, cv = 0, mx = 0, lentos = 0, n0 = 0;
  function pintar(dt) {
    if (enMedalla) {
      mt += dt; const e = quieto ? 1 : 1 - Math.pow(1 - Math.min(mt / 1.5, 1), 4);
      if (!marr) { mg += mv * dt; mv *= Math.exp(-1.5 * dt); if (Math.abs(mv) < 1.2) { const o = Math.round(mg / TAU) * TAU; mg = suave(mg, o, 2.2, dt); } }
      mAng = (1 - e) * -TAU * 2.5 + mg + (quieto ? 0 : Math.sin(mt * 1.3) * .32 * e); mon.rotation.set(Math.sin(mt * .9) * .09 * e, mAng, 0); mon.scale.setScalar(.35 + .65 * e); mon.position.y = (1 - e) * 1.6;
      R.render(M, camM); return;
    }
    if (!activa && !gCor.children.length) return;
    brasa = Math.max(0, brasa - dt * .7);
    if (G) {
      for (const c of G.cols) { c.v = suave(c.v, c.meta, 2.4, dt); c.mat.u.nivel.value = c.v > .002 ? c.v * (G.h + 3) : -1e4; c.mat.u.brasa.value = brasa * (c.meta > c.v - .3 ? 1 : 0); }
      G.mtv = suave(G.mtv, libre ? 1 : 0, 1.6, dt); G.mbv = suave(G.mbv, libre ? 1 : 0, 1.6, dt);
      G.mT.u.nivel.value = G.mtv > .01 ? G.h + G.mtv * (G.alto - G.h + 6) : -1e4; G.mB.u.nivel.value = G.mbv > .5 ? 1e4 : -1e4;
    }
    if (!arr) { // vuelve al reposo como un péndulo muy amortiguado
      const o = Math.round((yaw - HOR) / TAU) * TAU + HOR + (quieto ? 0 : Math.sin(t * .42) * .12) + mx * .35;
      if (Math.abs(vy) < 2.4) { vy += (o - yaw) * 7 * dt; vy *= Math.exp(-3.4 * dt); } else vy *= Math.exp(-1.1 * dt);
      yaw += vy * dt;
    }
    giro.rotation.set(INCL + Math.min(scrollY, 500) * .0005, yaw, 0, 'XYZ');
    cv *= Math.exp(-1.1 * dt); cg += (quieto ? 0 : .55 + cv) * dt; gCor.rotation.set(.24, cg, Math.sin(t * .8) * .05);
    if (gM.visible) moverMascota(dt); R.render(S, cam);
  }
  function paso(a) {
    raf = 0; const dt = Math.min((a - (ult || a - 16)) / 1000, .1); ult = a; t += dt; n0++;
    if (n0 > 90 && !enMedalla) { if (dt > .042 && dt < .1) lentos++; else if (lentos > 0) lentos -= .5; if (lentos > 45 && calidad > .55) { calidad *= .8; lentos = 0; medir(); } }
    pintar(Math.min(dt, .05)); seguir();
  }
  const seguir = () => { if (!quieto && (visible || enMedalla) && !document.hidden && !raf) raf = requestAnimationFrame(paso); };
  const parar = () => { cancelAnimationFrame(raf); raf = 0; ult = 0; };
  const refrescar = () => { medir(); if (quieto || !raf) pintar(quieto ? 9 : 0); };

  new ResizeObserver(refrescar).observe(cielo);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; visible || enMedalla ? seguir() : parar(); }).observe(cielo);
  document.addEventListener('visibilitychange', () => document.hidden ? parar() : seguir());
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); parar(); document.documentElement.classList.remove('con3d'); });
  canvas.addEventListener('webglcontextrestored', () => { if (activa) document.documentElement.classList.add('con3d'); seguir(); });
  if (matchMedia('(hover:hover)').matches) cielo.addEventListener('pointermove', e => { mx = e.clientX / innerWidth - .5; }, { passive: true });

  /* girar con el dedo; un toque corto sigue eligiendo mes */
  function arrastre(el, coge, mueve, suelta) {
    let id = null, x0 = 0, x = 0, v = 0, tm = 0, movido = false;
    el.addEventListener('pointerdown', e => { if (e.button) return; id = e.pointerId; x0 = x = e.clientX; v = 0; tm = e.timeStamp; movido = false; });
    addEventListener('pointermove', e => { if (e.pointerId !== id) return; if (!movido && Math.abs(e.clientX - x0) < 7) return; if (!movido) { movido = true; x = e.clientX; coge(); } const d = e.clientX - x, dt = Math.max(e.timeStamp - tm, 1) / 1000; v = v * .6 + d / dt * .4; x = e.clientX; tm = e.timeStamp; mueve(d); });
    const fin = e => { if (e.pointerId !== id) return; id = null; if (movido) suelta(e.timeStamp - tm > 90 ? 0 : v); };
    addEventListener('pointerup', fin); addEventListener('pointercancel', fin);
    el.addEventListener('click', e => { if (movido) { e.stopPropagation(); e.preventDefault(); movido = false; } }, true);
  }
  const lim = v => Math.max(-14, Math.min(14, v));
  arrastre(templo, () => { if (activa) arr = true; }, d => { if (activa) { yaw += d * .0085; if (quieto) pintar(0); } }, v => { arr = false; vy = activa && !quieto ? lim(v * .0085) : 0; seguir(); });
  const caja3d = document.querySelector('.laurel');
  arrastre(caja3d, () => { marr = true; }, d => { mg += d * .012; if (quieto) pintar(0); }, v => { marr = false; mv = quieto ? 0 : lim(v * .012); });
  corona.addEventListener('click', () => { cv = 16; });

  return {
    poner(p, l) { partes = p; libre = l; refrescar(); nivelar(false); if (quieto) pintar(9); seguir(); },
    pago(gordo) { brasa = 1; cv += 9; if (!quieto) vy += gordo ? 9.5 : 1.6; seguir(); },
    async medalla(txt) {
      try { await document.fonts.load('600 80px Cinzel', '0€'); } catch { /* con la de reserva */ }
      if (caja3d.closest('[hidden]')) return;
      acunar(txt); enMedalla = true; mt = 0; mg = mv = 0; caja3d.append(canvas); medir(); pintar(quieto ? 9 : 0); seguir();
    },
    recoger() { if (!enMedalla) return; enMedalla = false; cielo.append(canvas); medir(); pintar(0); visible ? seguir() : parar(); },
    humor(h) { humor = h; if (quieto) pintar(9); }, hablar(seg) { habla = seg; if (quieto) pintar(0); },
    /** su cara, en imagen, para las pantallas sin 3D */
    retrato() {
      const r2 = new T.WebGLRenderer({ alpha: true, antialias: true }), s = new T.Scene(), c = new T.PerspectiveCamera(24, 1, .1, 50), q = crearRemojo({ ORO, sombras: false }); try {
        r2.setPixelRatio(1); r2.setSize(224, 224, false); r2.toneMapping = T.ACESFilmicToneMapping; r2.toneMappingExposure = 1.15; s.add(q.g); const a = new T.DirectionalLight(0xffe2b8, 3); a.position.set(-3, 4, 6); const b = new T.DirectionalLight(0xff9a50, 2); b.position.set(4, 2, -4); s.add(a, b, new T.AmbientLight(0xffe6c4, 1.1));
        q.ya(humor); q.posar(2.2, .001, { humor, habla: humor > .3 ? .15 : 0, risa: humor >= 1 ? .7 : 0 }); q.g.rotation.y = -.12; c.position.set(0, 2.45, 7.1); c.lookAt(.08, 2.02, 0); r2.render(s, c); return r2.domElement.toDataURL('image/png');
      } finally { s.traverse(o => { o.geometry?.dispose(); o.material?.dispose?.(); }); r2.dispose(); r2.forceContextLoss(); }
    },
    get info() { return { activa, calidad, yaw, tri: R.info.render.triangles, enMedalla }; },
  };
}
