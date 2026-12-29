// La piscina se llena con cada pago: arriba del todo, chorros, jacuzzi hirviendo y Don Remojo dando volteretas. Todo modelado aquí, sin archivos 3D.
import * as T from '../lib/three.js';
import { crearLogo } from './logo3d.js';
import { crearRemojo, junta, M, torno } from './remojo.js';

const TAU = Math.PI * 2, V = (x, y, z) => new T.Vector3(x, y, z);
const RUIDO = `float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}`;
export function abrirPiscina({ caja, foto, quieto, nivel, logo = 0, alTocarCoco, alReir }) {
  const R = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }), cv = R.domElement; caja.prepend(cv);
  R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = .60 + .24 * Math.min(1, nivel * 1.4); R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap;
  const S = new T.Scene(), cam = new T.PerspectiveCamera(46, 1, .1, 200); S.fog = new T.Fog(0xd9803a, 26, 95);
  const tex = new T.Texture(foto); tex.colorSpace = T.SRGBColorSpace; tex.needsUpdate = true;
  { // reflejos: la misma puesta de sol
    const s = new T.Scene(); s.add(new T.Mesh(new T.SphereGeometry(50, 32, 16), new T.MeshBasicMaterial({ map: tex, side: T.BackSide })));
    for (const [w, h, x, y, z, c, f] of [[26, 7, -14, 24, 24, '#ffe2b0', 8], [8, 26, 30, 8, 10, '#ffb45e', 6], [6, 22, -32, 4, 6, '#ff8a3c', 5]]) { const m = new T.Mesh(new T.BoxGeometry(w, h, .5), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(f) })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); }
    const p = new T.PMREMGenerator(R); S.environment = p.fromScene(s, .03).texture; S.environmentIntensity = .75; p.dispose();
  }
  const llena = nivel >= 1, ORO = M(new T.Color(1, .68, .27), .22, 1), pon = (g, m, p = S, x = 0, y = 0, z = 0, sombra = true) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = sombra; o.receiveShadow = true; p.add(o); return o; };

  /* cielo y luces */
  const fondo = new T.Mesh(new T.PlaneGeometry(150, 109), new T.MeshBasicMaterial({ map: tex, color: new T.Color(0x9a7a78).lerp(new T.Color(0xffdca4), Math.min(1, nivel * 1.4)), fog: false, toneMapped: false })); fondo.position.set(-16, 4, -62); S.add(fondo);
  const sol = new T.DirectionalLight(0xffd2a0, 3); sol.position.set(-7, 13, 12); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); Object.assign(sol.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, far: 50 }); sol.shadow.bias = -.0005; sol.shadow.normalBias = .04; sol.shadow.radius = 4; S.add(sol);
  const contra = new T.DirectionalLight(0xff8a3a, 3.2); contra.position.set(3, 5, -20); S.add(contra, new T.HemisphereLight(0xffc890, 0x3a6070, .8));

  /* suelo con el hueco de la piscina */
  const PX = 6.4, PZ = 4.3, CZ = -3.6, RR = 1.7, rect = (F, a, b, r) => { const s = new F(); s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.absarc(a - r, -b + r, r, -Math.PI / 2, 0); s.lineTo(a, b - r); s.absarc(a - r, b - r, r, 0, Math.PI / 2); s.lineTo(-a + r, b); s.absarc(-a + r, b - r, r, Math.PI / 2, Math.PI); s.lineTo(-a, -b + r); s.absarc(-a + r, -b + r, r, Math.PI, Math.PI * 1.5); return s; };
  const losa = document.createElement('canvas'); losa.width = losa.height = 256; { const x = losa.getContext('2d'); let s = 5; const az = () => (s = s * 16807 % 2147483647) / 2147483647; x.fillStyle = '#d9b183'; x.fillRect(0, 0, 256, 256); for (let i = 0; i < 2600; i++) { x.fillStyle = `rgba(${az() < .5 ? '110,70,35' : '255,235,200'},${az() * .13})`; x.fillRect(az() * 256, az() * 256, 1 + az() * 5, 1 + az() * 3); } x.strokeStyle = '#8d6540'; x.lineWidth = 5; x.strokeRect(0, 0, 256, 256); }
  const tl = new T.CanvasTexture(losa); tl.colorSpace = T.SRGBColorSpace; tl.wrapS = tl.wrapT = T.RepeatWrapping; tl.repeat.set(.62, .62); tl.anisotropy = 8;
  const suelo = new T.Shape(); suelo.moveTo(-40, -22); suelo.lineTo(40, -22); suelo.lineTo(40, 9.5); suelo.lineTo(-40, 9.5); suelo.closePath(); { const h = rect(T.Path, PX, PZ, RR); suelo.holes.push(new T.Path(h.getPoints(20).map(p => new T.Vector2(p.x, p.y - CZ)))); }
  pon(new T.ShapeGeometry(suelo, 20).rotateX(-Math.PI / 2), M(0xffffff, .7, 0, { map: tl }), S, 0, 0, 0, false);
  { const b = rect(T.Shape, PX + .42, PZ + .42, RR + .42); b.holes.push(rect(T.Path, PX, PZ, RR)); pon(new T.ExtrudeGeometry(b, { depth: .16, bevelEnabled: true, bevelSize: .05, bevelThickness: .05, bevelSegments: 3, curveSegments: 20 }).rotateX(-Math.PI / 2), M(0xf3e3c8, .5), S, 0, 0, CZ); }

  /* vaso: azulejo a la vista mientras no está llena, con la marca de hasta dónde llega */
  const HON = 2.5, YA = -HON + .05 + (HON - .11) * Math.pow(nivel, .8);
  { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#e9fbf7'; x.fillRect(0, 0, 128, 128); for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) { x.fillStyle = ['#3fa9ad', '#48b3b4', '#379da5', '#52bbb8'][(i * 3 + k * 5) % 4]; x.fillRect(i * 32 + 1.5, k * 32 + 1.5, 29, 29); } const az = new T.CanvasTexture(c); az.colorSpace = T.SRGBColorSpace; az.wrapS = az.wrapT = T.RepeatWrapping; az.anisotropy = 8; az.repeat.set(1, 1);
    const f = rect(T.Shape, PX, PZ, RR), pts = f.getPoints(20), v = [], uv = []; let L = 0; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length], l = a.distanceTo(b); for (const [q, y, u] of [[a, 0, L], [b, 0, L + l], [a, -HON, L], [b, 0, L + l], [b, -HON, L + l], [a, -HON, L]]) { v.push(q.x, y, q.y + CZ); uv.push(u, y); } L += l; }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); const m = M(0xffffff, .3, 0, { map: az, side: T.DoubleSide }); pon(g, m, S, 0, .03, 0, false); pon(new T.ShapeGeometry(f, 20).rotateX(-Math.PI / 2), m, S, 0, -HON, CZ, false);
    const e = new T.TubeGeometry(new T.CatmullRomCurve3([V(PX * .42, 1.0, CZ + PZ - .25), V(PX * .42, 1.05, CZ + PZ + .1), V(PX * .42, .1, CZ + PZ + .45)]), 16, .05, 10); for (const d of [0, .62]) pon(e, ORO, S, d); const es = []; for (let i = 0; i < 4; i++) es.push(new T.BoxGeometry(.62, .05, .1).translate(PX * .42 + .31, -.15 - i * .36, CZ + PZ - .25)); for (const d of [0, .62]) es.push(new T.CylinderGeometry(.045, .045, 2.5, 10).translate(PX * .42 + d, -.25, CZ + PZ - .25)); pon(junta(es), ORO); }

  /* agua */
  const N_ONDAS = 6, ondas = Array.from({ length: N_ONDAS }, () => V(0, 0, 99)), chorros = [];
  for (const lado of [-1, 1]) for (const z of [-2.35, 0, 2.35]) chorros.push({ a: V(lado * (PX + .1), .42, CZ + z), b: V(lado * 2.35, 0, CZ + z * .82), alto: 2.15 });
  const agua = (extra, u = {}) => new T.ShaderMaterial({
    uniforms: { t: { value: 0 }, ondas: { value: ondas }, caen: { value: chorros.map(c => new T.Vector2(c.b.x, c.b.z)) }, ...u },
    vertexShader: 'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
    fragmentShader: `varying vec3 w;uniform float t;uniform vec3 ondas[${N_ONDAS}];uniform vec2 caen[6];${RUIDO}
vec2 grad(vec2 p){float e=.06;float a=n(p*1.3+t*.45)+.5*n(p*3.1-t*.6),b=n((p+vec2(e,0))*1.3+t*.45)+.5*n((p+vec2(e,0))*3.1-t*.6),c=n((p+vec2(0,e))*1.3+t*.45)+.5*n((p+vec2(0,e))*3.1-t*.6);return vec2(b-a,c-a)/e;}
float caus(vec2 p){float v=0.;for(int i=0;i<2;i++){float k=float(i);vec2 q=p*(1.6+k)+vec2(sin(t*.5+k*2.),cos(t*.4+k));q+=.55*vec2(n(q+t*.3),n(q-t*.25+7.));v+=pow(1.-abs(2.*n(q*1.5)-1.),7.);}return v;}
void main(){vec2 p=w.xz;vec3 ojo=normalize(cameraPosition-w);vec2 g=grad(p)*.13;float esp=0.;
${extra}
vec3 nn=normalize(vec3(-g.x,1.,-g.y));float fr=.03+.75*pow(1.-max(dot(ojo,nn),0.),4.);vec3 r=reflect(-ojo,nn);
vec3 cielo=mix(vec3(1.,.50,.16),vec3(.42,.20,.24),smoothstep(.02,.65,r.y));
vec2 f=p-ojo.xz/max(ojo.y,.25)*.55+g*1.4;vec2 az=abs(fract(f*2.2)-.5);float junta=smoothstep(.45,.485,max(az.x,az.y));
vec3 fon=mix(HONDO,CLARO,.5+.5*n(f*.5));fon=mix(fon,fon*1.35+.05,junta*.6);fon+=vec3(.55,.75,.62)*caus(f)*.24;
vec3 c=mix(fon,cielo,clamp(fr,0.,.8));
float br=pow(max(dot(r,normalize(vec3(.10,.17,-1.))),0.),90.);c+=vec3(1.,.72,.35)*br*2.2;
c=mix(c,vec3(.96,.99,1.),clamp(esp,0.,1.));gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` });
  const ANILLOS = `for(int i=0;i<6;i++){vec2 d=p-caen[i];float l=length(d);g+=d/max(l,.05)*sin(l*13.-t*9.)*exp(-l*1.5)*.55;esp+=smoothstep(.42,.0,l)*(.5+.6*n(p*14.+t*4.));}
for(int i=0;i<${N_ONDAS};i++){vec2 d=p-ondas[i].xy;float l=length(d),e=ondas[i].z;g+=d/max(l,.05)*sin((l-e*2.4)*9.)*exp(-pow((l-e*2.4)*1.5,2.))*exp(-e*1.1)*1.3;}`;
  const conColor = (m, hondo, claro) => { m.fragmentShader = m.fragmentShader.replace('HIERVE', Math.min(1, nivel * 1.6 + .02).toFixed(3)); m.fragmentShader = m.fragmentShader.replace('HONDO', `vec3(${hondo})`).replace('CLARO', `vec3(${claro})`); return m; };
  const mAgua = conColor(agua(ANILLOS), '.01,.27,.36', '.05,.52,.56'), piscina = new T.Mesh(new T.ShapeGeometry(rect(T.Shape, PX, PZ, RR), 20).rotateX(-Math.PI / 2), mAgua); piscina.position.set(0, YA, CZ); piscina.scale.set(Math.min(1, .4 + nivel * 5), 1, Math.min(1, .34 + nivel * 5)); S.add(piscina);   // casi vacía: un charco
  const activos = Math.min(6, Math.floor(nivel * 6 + 1e-6)), caudal = i => i < activos ? 1 : 0;        // cada sexto pagado abre un chorro
  mAgua.uniforms.caen.value = chorros.map((c, i) => new T.Vector2(caudal(i) ? c.b.x : 999, c.b.z));

  /* chorros: gotas en parábola que salen de bocas doradas */
  const O = new T.Object3D(), GOTAS = 170, gotas = new T.InstancedMesh(new T.SphereGeometry(.036, 6, 4).scale(1.9, 1, 1), M(0xe9fbff, .08, 0, { transparent: true, opacity: .82, emissive: 0x7fc4d4, emissiveIntensity: .35 }), chorros.length * GOTAS); gotas.frustumCulled = false; S.add(gotas);
  chorros.sort((a, b) => a.b.z - b.b.z); for (const c of chorros) c.b.y = YA;
  for (const c of chorros) { const s = Math.sign(c.a.x), b = pon(junta([new T.CylinderGeometry(.1, .15, .5, 20).rotateZ(s * .62), new T.TorusGeometry(.12, .035, 10, 24).rotateX(Math.PI / 2).rotateZ(s * .62).translate(-s * .145, .205, 0), new T.CylinderGeometry(.26, .3, .1, 24).translate(s * .1, -.21, 0)]), ORO); b.position.copy(c.a).add(V(s * .12, -.02, 0)); }
  const moja = (t) => { let k = 0; chorros.forEach((c, q) => { for (let i = 0; i < GOTAS; i++, k++) { const u = (i / GOTAS + t * .95 + q * .13) % 1, j = (i * 7.13 + q * 3.7) % TAU, ca = caudal(q), a = .012 + u * u * .10; O.rotation.z = Math.atan2(4 * c.alto * (1 - 2 * u) * .82 - c.a.y, c.b.x - c.a.x); O.position.set(c.a.x + (c.b.x - c.a.x) * u + Math.cos(j) * a, c.a.y * (1 - u) + c.b.y * u + 4 * c.alto * u * (1 - u) * .82 + Math.sin(j) * a, c.a.z + (c.b.z - c.a.z) * u + Math.cos(j * 1.7) * a); O.scale.setScalar(ca * (.85 + .5 * Math.sin(j * 5)) + 1e-5); O.updateMatrix(); gotas.setMatrixAt(k, O.matrix); } }); gotas.instanceMatrix.needsUpdate = true; };

  /* jacuzzi */
  const JZ = 4.1, JY = .72 + .30 * Math.min(1, nivel * 1.3), jac = new T.Group(); jac.position.z = JZ; S.add(jac);
  pon(torno([[2.32, 0], [2.32, .1], [2.2, .14], [2.2, .92], [2.26, 1.0], [2.26, 1.14], [2.16, 1.2], [1.86, 1.2], [1.78, 1.13], [1.76, .5]]), M(0xf0dfc4, .48, 0, { side: T.DoubleSide }), jac);
  for (const y of [.2, .88]) pon(new T.TorusGeometry(2.215, .035, 10, 96).rotateX(Math.PI / 2), ORO, jac, 0, y, 0);
  { const l = []; for (let i = 0; i < 26; i++) { const a = i / 26 * TAU; l.push(new T.SphereGeometry(.075, 14, 10).scale(1, 1, .5).rotateY(-a + Math.PI / 2).translate(Math.cos(a) * 2.21, .54, Math.sin(a) * 2.21)); } pon(junta(l), ORO, jac); }
  pon(new T.CylinderGeometry(2.75, 2.85, .13, 72), M(0xe6cda6, .6), jac, 0, .065, 0);
  const mJac = conColor(agua('float l=length(p-vec2(0.,4.1)),hier=HIERVE;g*=mix(.7,2.6,hier);esp=hier*smoothstep(.50,.92,n(p*5.+vec2(t*.7,-t*.9))*.6+n(p*13.-t*1.6)*.5)*(.45+.75*smoothstep(.7,1.75,l));'), '.03,.42,.46', '.12,.68,.68'), aguaJ = new T.Mesh(new T.CircleGeometry(1.8, 72).rotateX(-Math.PI / 2), mJac); aguaJ.position.y = JY; jac.add(aguaJ);
  const luzJ = new T.PointLight(0x7ff0e6, 5, 5, 1.6); luzJ.position.set(0, .95, 1.0); jac.add(luzJ);
  const BUR = 90, burb = new T.InstancedMesh(new T.SphereGeometry(.07, 10, 7), M(0xffffff, .05, 0, { transparent: true, opacity: .55, emissive: 0x9fd8d4, emissiveIntensity: .3 }), BUR), sem = Array.from({ length: BUR }, (_, i) => { const a = i * 2.39996, r = 1.7 * Math.sqrt((i + .5) / BUR); return [Math.cos(a) * r, Math.sin(a) * r, (i * .618) % 1, .5 + (i * .37) % 1]; }); burb.frustumCulled = false; jac.add(burb);
  const hierve = t => { O.rotation.set(0, 0, 0); sem.forEach(([x, z, f, v], i) => { const u = (t * v * .8 + f) % 1, s = u < .85 && i < BUR * Math.min(1, nivel * 1.6) ? u / .85 : 0; O.position.set(x + Math.sin(t * 2 + i) * .03, JY - .03 + u * .05, z); O.scale.setScalar(s * (.5 + v * .6) + .001); O.updateMatrix(); burb.setMatrixAt(i, O.matrix); }); burb.instanceMatrix.needsUpdate = true; };
  const nube = document.createElement('canvas'); nube.width = nube.height = 64; { const x = nube.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,240,222,.5)'); g.addColorStop(1, 'rgba(255,240,222,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); }
  const VAP = 26, gv = new T.BufferGeometry(), pv = new Float32Array(VAP * 3); gv.setAttribute('position', new T.Float32BufferAttribute(pv, 3)); const vapor = new T.Points(gv, new T.PointsMaterial({ map: new T.CanvasTexture(nube), size: 1.5, transparent: true, opacity: .05 + .21 * Math.min(1, nivel * 1.5), depthWrite: false })); vapor.frustumCulled = false; jac.add(vapor);
  const humea = t => { const a = gv.attributes.position; for (let i = 0; i < VAP; i++) { const u = (t * .11 + i / VAP) % 1, r = 1.5 * ((i * .618) % 1), q = i * 2.4; a.setXYZ(i, Math.cos(q) * r + Math.sin(t * .5 + i) * .2, u < .97 ? JY + u * 2.3 : -9, Math.sin(q) * r); } a.needsUpdate = true; };

  /* columnas de oro, palmeras, tumbonas y barquito de papel */
  { const l = [], h = 4.1; for (let i = 0; i < 6; i++) { const x = (i - 2.5) * 2.3; l.push(torno([[.42, 0], [.42, .16], [.31, .24], [.27, h * .55], [.235, h - .3], [.36, h - .12], [.38, h]], 28).translate(x, 0, -10.4), new T.BoxGeometry(.86, .16, .86).translate(x, h + .08, -10.4)); } l.push(new T.BoxGeometry(12.9, .42, .95).translate(0, h + .37, -10.4), new T.BoxGeometry(13.3, .13, 1.2).translate(0, h + .64, -10.4)); pon(junta(l), ORO); }
  const palmas = [], verde = M(0x3f7a35, .62, 0, { side: T.DoubleSide }), tronco = M(0x8a5f3c, .85);
  for (const [x, z, e, inc] of [[-8.3, -6.6, 1.15, .9], [8.5, -7.4, 1.3, -1.1], [-9.6, 1.2, 1, .8], [9.4, .4, 1.05, -.9]]) {
    const g = new T.Group(); g.position.set(x, 0, z); g.scale.setScalar(e); S.add(g); const c = new T.CatmullRomCurve3([V(0, 0, 0), V(inc * .15, 1.7, 0), V(inc * .55, 3.4, 0), V(inc * 1.25, 4.9, 0)]);
    pon(new T.TubeGeometry(c, 26, .15, 10), tronco, g); { const l = []; for (let i = 1; i < 22; i++) { const p = c.getPoint(i / 22); l.push(new T.CylinderGeometry(.195, .15, .1, 10).translate(p.x, p.y, p.z)); } pon(junta(l), tronco, g); }
    const copa = new T.Group(); copa.position.copy(c.getPoint(1)); g.add(copa); const p = [], K = 13;
    for (let k = 0; k < K; k++) { const a = k / K * TAU + (k % 2) * .2, L = 2.3 + (k % 3) * .25, cae = 1.2 + (k % 3) * .45, q = s => [Math.cos(a) * L * s, .55 * Math.sin(s * 2.4) - cae * s * s, Math.sin(a) * L * s], n = 26, px = -Math.sin(a), pz = Math.cos(a); for (let j = 0; j < n; j++) { const s = .1 + .9 * j / n, A = q(s), B = q(Math.min(1, s + .075)), w = .66 * Math.sin(Math.PI * Math.min(1, s * .9 + .1)) + .06; for (const d of [1, -1]) p.push(...A, ...B, A[0] + px * w * d + Math.cos(a) * w * .55, A[1] - w * .42, A[2] + pz * w * d + Math.sin(a) * w * .55); } }
    const gp = new T.BufferGeometry(); gp.setAttribute('position', new T.Float32BufferAttribute(p, 3)); gp.computeVertexNormals(); pon(gp, verde, copa); { const l = []; for (let i = 0; i < 4; i++) l.push(new T.SphereGeometry(.16, 12, 10).translate(Math.cos(i * 1.6) * .2, -.16, Math.sin(i * 1.6) * .2)); pon(junta(l), M(0x6b4423, .7), copa); } palmas.push(copa);
  }
  for (const l of [-1, 1]) { const g = new T.Group(); g.position.set(l * 5.5, 0, 3.1); g.rotation.y = -l * .45; S.add(g); pon(junta([new T.BoxGeometry(.8, .1, 1.5).translate(0, .38, .35), new T.BoxGeometry(.8, .1, 1).rotateX(.75).translate(0, .7, -.72), ...[[-.33, .95], [.33, .95], [-.33, -.3], [.33, -.3]].map(([x, z]) => new T.BoxGeometry(.07, .36, .07).translate(x, .18, z))]), M(0xf5ead6, .6), g); pon(junta([new T.BoxGeometry(.6, .035, 1.42).translate(0, .45, .35), new T.BoxGeometry(.6, .035, .95).rotateX(.75).translate(0, .76, -.68)]), M(l < 0 ? 0xb3402c : 0x1f7a80, .95), g);
    pon(new T.CylinderGeometry(.035, .035, 2.6, 10), ORO, g, l * .75, 1.3, -.5); const t = []; for (let i = 0; i < 8; i += 2) t.push(new T.ConeGeometry(1.5, .62, 3, 1, true, i / 8 * TAU, TAU / 8)); const u = []; for (let i = 1; i < 8; i += 2) u.push(new T.ConeGeometry(1.5, .62, 3, 1, true, i / 8 * TAU, TAU / 8)); pon(junta(t), M(0xf7ecd8, .8, 0, { side: T.DoubleSide }), g, l * .75, 2.6, -.5); pon(junta(u), M(0xd9993a, .8, 0, { side: T.DoubleSide }), g, l * .75, 2.6, -.5); }
  const barco = new T.Group(); S.add(barco); { const f = (...p) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p.flat(), 3)); g.computeVertexNormals(); return g; }, A = [-.75, .34, 0], B = [.75, .34, 0], C = [-.36, 0, 0], D = [.36, 0, 0], E = [0, .27, .27], F = [0, .27, -.27], G = [0, .8, 0]; pon(f(A, C, E, C, D, E, D, B, E, A, F, C, C, F, D, D, F, B, [-.33, .24, 0], [.33, .24, 0], G), M(0xdfeec8, .7, 0, { side: T.DoubleSide, flatShading: true }), barco); }

  /* Don Remojo */
  const rem = crearRemojo({ ORO }), coco = rem.g, { PIEL, OSC } = rem.pieles; S.add(coco); rem.ya(nivel);
  // punta de la cola, que asoma y chapotea
  const cola = new T.Group(); cola.position.set(1.12, JY - .1, .72); jac.add(cola); { const c = new T.CatmullRomCurve3([V(0, -.3, 0), V(.06, .15, 0), V(.02, .5, .05), V(-.18, .78, .08)]), g = new T.TubeGeometry(c, 24, .13, 14), p = g.attributes.position; for (let i = 0; i <= 24; i++) { const q = c.getPoint(i / 24), k = 1.15 - i / 24 * .98; for (let j = 0; j <= 14; j++) { const n = i * 15 + j; p.setXYZ(n, q.x + (p.getX(n) - q.x) * k, q.y + (p.getY(n) - q.y) * k, q.z + (p.getZ(n) - q.z) * k); } } g.computeVertexNormals(); pon(g, PIEL, cola); const l = []; for (let i = 0; i < 4; i++) { const q = c.getPoint(.35 + i * .17); l.push(new T.ConeGeometry(.055 - i * .007, .14, 8).rotateZ(-1.3 + i * .28).translate(q.x + .12 - i * .014, q.y + .03, q.z)); } pon(junta(l), OSC, cola); }

  /* tu logo, flotando detrás de él: lo que lleves construido; si ya está todo, se arma delante de ti */
  const lg = crearLogo({ claro: true }), LG = new T.Group(), dir = V(0, 0, 0); LG.add(lg.g); S.add(LG); lg.g.traverse(o => { o.castShadow = false; }); lg.poner(logo >= 1 && !quieto ? 0 : logo, true); let lt = 0;
  const ponLogo = dt => { lt += dt; lg.mover(dt); const alta = cam.aspect < 1, d = alta ? 13 : 9, tg = Math.tan(cam.fov / 2 * Math.PI / 180), al = alta ? .25 : .44, e = d * tg * al; cam.updateMatrixWorld(); dir.set((alta ? 0 : .46) * d * tg * cam.aspect, (alta ? .50 : .28) * d * tg, -d).applyMatrix4(cam.matrixWorld); LG.position.copy(dir); LG.quaternion.copy(cam.quaternion); LG.scale.setScalar(e); lg.g.rotation.set(Math.sin(lt * .7) * .06, Math.sin(lt * .8) * .45, 0); lg.g.position.y = Math.sin(lt * 1.3) * .03; };

  /* movimiento */
  let t = 0, ult = 0, raf = 0, habla = 0, salto = 0, risa = 0, vuelo = null, enAgua = false, toca = 0, cz = 0, giro = 0, gMeta = 0, vivo = true, lentos = 0, cal = 1, oi = 0, entra = quieto ? 1 : 0;
  const medir = () => { const w = caja.clientWidth, h = caja.clientHeight; if (!w || !h) return; R.setPixelRatio(Math.min(devicePixelRatio || 1, 2) * cal); R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); };
  function encuadre() { const tg = Math.tan(cam.fov / 2 * Math.PI / 180), alta = cam.aspect < 1, d = Math.max(7.4, 1.95 / (tg * cam.aspect)), e = 1 - Math.pow(1 - entra, 3), D = d + (1 - e) * 9, a = giro; cam.position.set(Math.sin(a) * D, 2.5 + D * (alta ? .36 : .20) + (1 - e) * 4, JZ + Math.cos(a) * D); cam.position.y += foco * .9; cam.lookAt(0, (alta ? 2.5 : 2.05) - foco * .45, JZ - (alta ? 2.6 : 2.2) - foco * 3.4); }
  const mez = (a, b, k) => a + (b - a) * k;
  /* salpicadura */
  const SP = 150, sp = new T.InstancedMesh(new T.SphereGeometry(.07, 7, 5), gotas.material, SP), spd = Array.from({ length: SP }, () => ({ t: 9, p: V(0, 0, 0), v: V(0, 0, 0) })); sp.frustumCulled = false; S.add(sp);
  const salpica = (x, z, f = 1) => { ondas[oi++ % N_ONDAS].set(x, z, 0); spd.forEach((d, i) => { const a = i * 2.4, r = 1 + (i * .618 % 1) * 2.2; d.t = 0; d.p.set(x, YA, z); d.v.set(Math.cos(a) * r * f, (3 + (i * .37 % 1) * 4.4) * f, Math.sin(a) * r * f); }); };
  const caenGotas = dt => { spd.forEach((d, i) => { d.t += dt; d.v.y -= 9.8 * dt; d.p.addScaledVector(d.v, dt); O.position.copy(d.p); O.rotation.set(0, 0, 0); O.scale.setScalar(d.t < 1.6 && d.p.y > YA - .1 ? 1 : 1e-5); O.updateMatrix(); sp.setMatrixAt(i, O.matrix); }); sp.instanceMatrix.needsUpdate = true; };
  /* voltereta: parábola con vueltas completas, y al agua */
  const SITIO = V(0, JY - .5, JZ - .42), AGUA = V(0, YA - .75, CZ + 1.1);
  function volar(a, b, alto, vueltas, dura) { vuelo = { a: a.clone(), b: b.clone(), alto, vueltas, dura, u: 0 }; }
  const zambullir = () => { if (!llena || vuelo) return; if (!enAgua) volar(SITIO, AGUA, 4.0, 2, 1.55); else { const b = V(Math.sin(t * 1.7) * 2.6, AGUA.y, CZ + .5 + Math.cos(t * 1.3) * 1.3); salpica(coco.position.x, coco.position.z, .6); volar(coco.position, b, 3.3, 1 + Math.floor(t) % 2, 1.35); } };
  function moverCoco(dt) {
    habla = Math.max(0, habla - dt); salto = Math.max(0, salto - dt * 1.7); risa = Math.max(0, risa - dt); caenGotas(dt); const ri = Math.min(1, risa * 2.5);
    if (vuelo) {
      const v = vuelo; v.u = Math.min(1, v.u + dt / v.dura); const u = v.u; coco.position.lerpVectors(v.a, v.b, u); coco.position.y += 4 * v.alto * u * (1 - u); coco.rotation.set(-TAU * v.vueltas * (u * u * (3 - 2 * u)), .3 * (1 - u), 0); rem.posar(t, dt, { humor: 1, risa: 1, modo: 'vuelo' });
      if (u >= 1) { vuelo = null; enAgua = true; cz = 0; salpica(v.b.x, v.b.z, 1.25); coco.rotation.set(0, 0, 0); risa = 2.9; toca = t + 7.5; alReir?.(); }
    } else if (enAgua) {
      cz = Math.min(1, cz + dt * 1.6); const y = AGUA.y + .28 * (1 - Math.pow(1 - cz, 3)) - (1 - cz) * .9; coco.position.y = y + Math.sin(t * 2.1) * .06; coco.position.x += Math.sin(t * .4) * dt * .25; coco.rotation.set(-.08, Math.sin(t * .6) * .25, Math.sin(t * 1.6) * .05); rem.posar(t, dt, { humor: 1, habla, risa: ri, modo: 'nado' }); if (t > toca && !habla) zambullir();
    } else { const sa = Math.sin(salto * Math.PI) * mez(.12, .42, nivel); coco.position.copy(SITIO); coco.position.y += sa; coco.rotation.set(0, .06 + Math.sin(t * .4) * .05, 0); rem.posar(t, dt, { humor: nivel, habla, risa: ri }); }
    const f = enAgua || vuelo ? 1 : 0; foco += (f - foco) * Math.min(1, dt * 1.6);
  }
  let foco = 0;
  function pinta(dt) {
    t += dt; entra = Math.min(1, entra + dt / 2.6); giro += (gMeta - giro) * Math.min(1, dt * 6); if (!arr) gMeta += ((quieto ? 0 : Math.sin(t * .16) * .10) - gMeta) * Math.min(1, dt * .7);
    mAgua.uniforms.t.value = mJac.uniforms.t.value = t; for (const o of ondas) o.z += dt; moja(t); hierve(t); humea(t);
    palmas.forEach((p, i) => { p.rotation.z = Math.sin(t * .9 + i) * .05; p.rotation.x = Math.sin(t * .7 + i * 2) * .04; });
    barco.position.set(Math.sin(t * .13) * 1.35, .02 + Math.sin(t * 1.4) * .03, CZ + .4 + Math.cos(t * .17) * 1.6); barco.rotation.set(Math.sin(t * 1.2) * .06, t * .15, Math.cos(t * 1.1) * .07);
    moverCoco(dt);
    cola.visible = !enAgua && !vuelo; cola.rotation.set(0, 0, Math.sin(t * mez(.7, 3, nivel)) * mez(.05, .22, nivel) - (1 - nivel) * .25); luzJ.intensity = 5 + Math.sin(t * 3) * .5;
    encuadre(); ponLogo(dt); R.render(S, cam);
  }
  function paso(a) { raf = 0; if (!vivo) return; const dt = Math.min((a - (ult || a - 16)) / 1000, .1); ult = a; if (t > 2 && dt > .042 && dt < .1) lentos++; else if (lentos > 0) lentos -= .5; if (lentos > 30 && cal > .5) { cal *= .78; lentos = 0; medir(); } pinta(Math.min(dt, .05)); if (!document.hidden) raf = requestAnimationFrame(paso); }
  const sigue = () => { ult = 0; if (vivo && !quieto && !raf && !document.hidden) raf = requestAnimationFrame(paso); }; document.addEventListener('visibilitychange', sigue);
  const ro = new ResizeObserver(() => { medir(); if (quieto) pinta(0); }); ro.observe(caja);

  /* tocar: girar la vista, salpicar el agua, hablar con el cocodrilo */
  let arr = false, x0 = 0, gx = 0, movido = false; const ray = new T.Raycaster(), plano = new T.Plane(V(0, 1, 0), -YA);
  cv.addEventListener('pointerdown', e => { arr = true; movido = false; x0 = e.clientX; gx = gMeta; try { cv.setPointerCapture(e.pointerId); } catch { /* puntero sintético */ } });
  cv.addEventListener('pointermove', e => { if (!arr) return; const d = e.clientX - x0; if (Math.abs(d) > 7) movido = true; if (movido) { gMeta = Math.max(-.5, Math.min(.5, gx - d * .0035)); if (quieto) { giro = gMeta; pinta(0); } } });
  const suelta = e => { if (!arr) return; arr = false; if (movido || e.type !== 'pointerup') return; const r = cv.getBoundingClientRect(); ray.setFromCamera(new T.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), cam); if (ray.intersectObject(coco, true).length) return alTocarCoco(); const q = ray.ray.intersectPlane(plano, V()); if (q && Math.abs(q.x) < PX && Math.abs(q.z - CZ) < PZ) { if (nivel > .1) salpica(q.x, q.z, .35); else ondas[oi++ % N_ONDAS].set(q.x, q.z, 0); if (quieto) pinta(0); } };
  cv.addEventListener('pointerup', suelta); cv.addEventListener('pointercancel', suelta);

  medir(); pinta(quieto ? 3 : 0); sigue();
  return {
    logra() { lg.poner(1, quieto, 3); if (quieto) pinta(0); },
    hablar(seg) { habla = seg; salto = 1; if (quieto) pinta(0); },
    /** dónde poner el bocadillo, en píxeles */
    zambullir, reir(seg) { risa = seg; if (quieto) pinta(0); },
    boca() { const p = V(0, 0, 0); rem.tur.getWorldPosition(p); const q = p.clone(); q.y -= 1.8; q.project(cam); p.y += .95; p.project(cam); return { bajo: (1 - q.y) / 2 * caja.clientHeight, x: (p.x + 1) / 2 * caja.clientWidth, y: (1 - p.y) / 2 * caja.clientHeight }; },
    cerrar() { vivo = false; cancelAnimationFrame(raf); ro.disconnect(); document.removeEventListener('visibilitychange', sigue); S.traverse(o => { o.geometry?.dispose(); for (const m of [o.material].flat()) m?.dispose?.(); }); R.dispose(); R.forceContextLoss(); cv.remove(); },
    get info() { return { tri: R.info.render.triangles, cal, llamadas: R.info.render.calls }; },
  };
}
