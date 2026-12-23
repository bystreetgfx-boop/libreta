// El premio: piscina con chorros y jacuzzi, y Don Remojo, el cocodrilo de la casa. Todo modelado aquí, sin archivos 3D.
import * as T from '../lib/three.js';

const TAU = Math.PI * 2, V = (x, y, z) => new T.Vector3(x, y, z);
const RUIDO = `float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}`;
const limpia = g => { const q = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(q.attributes)) if (k !== 'position' && k !== 'normal') q.deleteAttribute(k); return q; };
const junta = l => T.mergeGeometries(l.map(limpia));

export function abrirPiscina({ caja, foto, quieto, alTocarCoco }) {
  const R = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }), cv = R.domElement; caja.prepend(cv);
  R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = .84; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap;
  const S = new T.Scene(), cam = new T.PerspectiveCamera(46, 1, .1, 200); S.fog = new T.Fog(0xd9803a, 26, 95);
  const tex = new T.Texture(foto); tex.colorSpace = T.SRGBColorSpace; tex.needsUpdate = true;
  { // reflejos: la misma puesta de sol
    const s = new T.Scene(); s.add(new T.Mesh(new T.SphereGeometry(50, 32, 16), new T.MeshBasicMaterial({ map: tex, side: T.BackSide })));
    for (const [w, h, x, y, z, c, f] of [[26, 7, -14, 24, 24, '#ffe2b0', 8], [8, 26, 30, 8, 10, '#ffb45e', 6], [6, 22, -32, 4, 6, '#ff8a3c', 5]]) { const m = new T.Mesh(new T.BoxGeometry(w, h, .5), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(f) })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); }
    const p = new T.PMREMGenerator(R); S.environment = p.fromScene(s, .03).texture; S.environmentIntensity = .75; p.dispose();
  }
  const M = (color, roughness = .6, metalness = 0, x = {}) => new T.MeshStandardMaterial({ color, roughness, metalness, ...x });
  const ORO = M(new T.Color(1, .68, .27), .22, 1), pon = (g, m, p = S, x = 0, y = 0, z = 0, sombra = true) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = sombra; o.receiveShadow = true; p.add(o); return o; };

  /* cielo y luces */
  const fondo = new T.Mesh(new T.PlaneGeometry(150, 109), new T.MeshBasicMaterial({ map: tex, color: 0xffdca4, fog: false, toneMapped: false })); fondo.position.set(-16, 4, -62); S.add(fondo);
  const sol = new T.DirectionalLight(0xffd2a0, 3); sol.position.set(-7, 13, 12); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); Object.assign(sol.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, far: 50 }); sol.shadow.bias = -.0005; sol.shadow.normalBias = .04; sol.shadow.radius = 4; S.add(sol);
  const contra = new T.DirectionalLight(0xff8a3a, 3.2); contra.position.set(3, 5, -20); S.add(contra, new T.HemisphereLight(0xffc890, 0x3a6070, .8));

  /* suelo con el hueco de la piscina */
  const PX = 6.4, PZ = 4.3, CZ = -3.6, RR = 1.7, rect = (F, a, b, r) => { const s = new F(); s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.absarc(a - r, -b + r, r, -Math.PI / 2, 0); s.lineTo(a, b - r); s.absarc(a - r, b - r, r, 0, Math.PI / 2); s.lineTo(-a + r, b); s.absarc(-a + r, b - r, r, Math.PI / 2, Math.PI); s.lineTo(-a, -b + r); s.absarc(-a + r, -b + r, r, Math.PI, Math.PI * 1.5); return s; };
  const losa = document.createElement('canvas'); losa.width = losa.height = 256; { const x = losa.getContext('2d'); let s = 5; const az = () => (s = s * 16807 % 2147483647) / 2147483647; x.fillStyle = '#d9b183'; x.fillRect(0, 0, 256, 256); for (let i = 0; i < 2600; i++) { x.fillStyle = `rgba(${az() < .5 ? '110,70,35' : '255,235,200'},${az() * .13})`; x.fillRect(az() * 256, az() * 256, 1 + az() * 5, 1 + az() * 3); } x.strokeStyle = '#8d6540'; x.lineWidth = 5; x.strokeRect(0, 0, 256, 256); }
  const tl = new T.CanvasTexture(losa); tl.colorSpace = T.SRGBColorSpace; tl.wrapS = tl.wrapT = T.RepeatWrapping; tl.repeat.set(.62, .62); tl.anisotropy = 8;
  const suelo = new T.Shape(); suelo.moveTo(-40, -22); suelo.lineTo(40, -22); suelo.lineTo(40, 9.5); suelo.lineTo(-40, 9.5); suelo.closePath(); { const h = rect(T.Path, PX, PZ, RR); suelo.holes.push(new T.Path(h.getPoints(20).map(p => new T.Vector2(p.x, p.y - CZ)))); }
  pon(new T.ShapeGeometry(suelo, 20).rotateX(-Math.PI / 2), M(0xffffff, .7, 0, { map: tl }), S, 0, 0, 0, false);
  { const b = rect(T.Shape, PX + .42, PZ + .42, RR + .42); b.holes.push(rect(T.Path, PX, PZ, RR)); pon(new T.ExtrudeGeometry(b, { depth: .16, bevelEnabled: true, bevelSize: .05, bevelThickness: .05, bevelSegments: 3, curveSegments: 20 }).rotateX(-Math.PI / 2), M(0xf3e3c8, .5), S, 0, 0, CZ); }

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
  const conColor = (m, hondo, claro) => { m.fragmentShader = m.fragmentShader.replace('HONDO', `vec3(${hondo})`).replace('CLARO', `vec3(${claro})`); return m; };
  const mAgua = conColor(agua(ANILLOS), '.01,.27,.36', '.05,.52,.56'), piscina = new T.Mesh(new T.ShapeGeometry(rect(T.Shape, PX, PZ, RR), 20).rotateX(-Math.PI / 2), mAgua); piscina.position.set(0, -.06, CZ); S.add(piscina);

  /* chorros: gotas en parábola que salen de bocas doradas */
  const O = new T.Object3D(), GOTAS = 170, gotas = new T.InstancedMesh(new T.SphereGeometry(.036, 6, 4).scale(1.9, 1, 1), M(0xe9fbff, .08, 0, { transparent: true, opacity: .82, emissive: 0x7fc4d4, emissiveIntensity: .35 }), chorros.length * GOTAS); gotas.frustumCulled = false; S.add(gotas);
  for (const c of chorros) { const s = Math.sign(c.a.x), b = pon(junta([new T.CylinderGeometry(.1, .15, .5, 20).rotateZ(s * .62), new T.TorusGeometry(.12, .035, 10, 24).rotateX(Math.PI / 2).rotateZ(s * .62).translate(-s * .145, .205, 0), new T.CylinderGeometry(.26, .3, .1, 24).translate(s * .1, -.21, 0)]), ORO); b.position.copy(c.a).add(V(s * .12, -.02, 0)); }
  const moja = (t) => { let k = 0; chorros.forEach((c, q) => { for (let i = 0; i < GOTAS; i++, k++) { const u = (i / GOTAS + t * .95 + q * .13) % 1, j = (i * 7.13 + q * 3.7) % TAU, a = .012 + u * u * .10; O.rotation.z = Math.atan2(4 * c.alto * (1 - 2 * u) * .82 - c.a.y, c.b.x - c.a.x); O.position.set(c.a.x + (c.b.x - c.a.x) * u + Math.cos(j) * a, c.a.y * (1 - u) + 4 * c.alto * u * (1 - u) * .82 + Math.sin(j) * a, c.a.z + (c.b.z - c.a.z) * u + Math.cos(j * 1.7) * a); O.scale.setScalar(.85 + .5 * Math.sin(j * 5)); O.updateMatrix(); gotas.setMatrixAt(k, O.matrix); } }); gotas.instanceMatrix.needsUpdate = true; };

  /* jacuzzi */
  const JZ = 4.1, JY = 1.02, jac = new T.Group(); jac.position.z = JZ; S.add(jac);
  const torno = (pts, seg = 72) => new T.LatheGeometry(pts.map(([x, y]) => new T.Vector2(x, y)), seg);
  pon(torno([[2.32, 0], [2.32, .1], [2.2, .14], [2.2, .92], [2.26, 1.0], [2.26, 1.14], [2.16, 1.2], [1.86, 1.2], [1.78, 1.13], [1.76, .5]]), M(0xf0dfc4, .48, 0, { side: T.DoubleSide }), jac);
  for (const y of [.2, .88]) pon(new T.TorusGeometry(2.215, .035, 10, 96).rotateX(Math.PI / 2), ORO, jac, 0, y, 0);
  { const l = []; for (let i = 0; i < 26; i++) { const a = i / 26 * TAU; l.push(new T.SphereGeometry(.075, 14, 10).scale(1, 1, .5).rotateY(-a + Math.PI / 2).translate(Math.cos(a) * 2.21, .54, Math.sin(a) * 2.21)); } pon(junta(l), ORO, jac); }
  pon(new T.CylinderGeometry(2.75, 2.85, .13, 72), M(0xe6cda6, .6), jac, 0, .065, 0);
  const mJac = conColor(agua('float l=length(p-vec2(0.,4.1));g*=2.6;esp=smoothstep(.50,.92,n(p*5.+vec2(t*.7,-t*.9))*.6+n(p*13.-t*1.6)*.5)*(.45+.75*smoothstep(.7,1.75,l));'), '.03,.42,.46', '.12,.68,.68'), aguaJ = new T.Mesh(new T.CircleGeometry(1.8, 72).rotateX(-Math.PI / 2), mJac); aguaJ.position.y = JY; jac.add(aguaJ);
  const luzJ = new T.PointLight(0x7ff0e6, 5, 5, 1.6); luzJ.position.set(0, .95, 1.0); jac.add(luzJ);
  const BUR = 90, burb = new T.InstancedMesh(new T.SphereGeometry(.07, 10, 7), M(0xffffff, .05, 0, { transparent: true, opacity: .55, emissive: 0x9fd8d4, emissiveIntensity: .3 }), BUR), sem = Array.from({ length: BUR }, (_, i) => { const a = i * 2.39996, r = 1.7 * Math.sqrt((i + .5) / BUR); return [Math.cos(a) * r, Math.sin(a) * r, (i * .618) % 1, .5 + (i * .37) % 1]; }); burb.frustumCulled = false; jac.add(burb);
  const hierve = t => { O.rotation.set(0, 0, 0); sem.forEach(([x, z, f, v], i) => { const u = (t * v * .8 + f) % 1, s = u < .85 ? u / .85 : 0; O.position.set(x + Math.sin(t * 2 + i) * .03, JY - .03 + u * .05, z); O.scale.setScalar(s * (.5 + v * .6) + .001); O.updateMatrix(); burb.setMatrixAt(i, O.matrix); }); burb.instanceMatrix.needsUpdate = true; };
  const nube = document.createElement('canvas'); nube.width = nube.height = 64; { const x = nube.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,240,222,.5)'); g.addColorStop(1, 'rgba(255,240,222,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); }
  const VAP = 26, gv = new T.BufferGeometry(), pv = new Float32Array(VAP * 3); gv.setAttribute('position', new T.Float32BufferAttribute(pv, 3)); const vapor = new T.Points(gv, new T.PointsMaterial({ map: new T.CanvasTexture(nube), size: 1.5, transparent: true, opacity: .26, depthWrite: false })); vapor.frustumCulled = false; jac.add(vapor);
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

  /* Don Remojo: rechoncho, color menta, turbante de toalla y coco en la mano */
  const coco = new T.Group(); coco.position.set(0, JY - .5, -.42); jac.add(coco);
  const PIEL = M(0x3fae92, .42), OSC = M(0x23806f, .45), TRIPA = M(0xf6e3b4, .5), RIZO = M(0xfff6ea, .97), CORAL = M(0xf0785e, .95), NEGRO = M(0x1a1410, .12), HUESO = M(0xfffdf4, .3);
  const esf = (r, sx, sy, sz, a = 32, b = 24) => new T.SphereGeometry(r, a, b).scale(sx, sy, sz);
  pon(esf(.86, 1.06, 1.08, .86), PIEL, coco, 0, .5, 0); pon(esf(.74, .92, 1.08, .55), TRIPA, coco, 0, .5, .40); pon(esf(.45, 1.15, .8, 1), PIEL, coco, 0, 1.22, .03);
  const cab = new T.Group(); cab.position.set(0, 1.55, .1); coco.add(cab);
  pon(esf(.52, 1.12, .86, 1), PIEL, cab, 0, .1, 0); for (const s of [-1, 1]) pon(esf(.27, 1, .85, 1), PIEL, cab, s * .4, -.06, .2);
  // hocico ancho y redondo, de caricatura
  const morro = (l, w, h, y0) => { const n = 24, m = 16, p = [], ix = []; for (let j = 0; j <= m; j++) { const v = j / m, tapa = Math.sqrt(Math.max(0, 1 - Math.pow(Math.max(0, (v - .78) / .22), 2))), a = w * (1 - .30 * Math.sin(v * 2.4) + .20 * Math.pow(v, 3)) * tapa, b = h * (1 - .38 * v) * (.25 + .75 * tapa); for (let i = 0; i <= n; i++) { const q = i / n * TAU, c = Math.cos(q), s = Math.sin(q); p.push(Math.sign(c) * Math.pow(Math.abs(c), .8) * a, y0 + Math.sign(s) * Math.pow(Math.abs(s), .85) * b * (tapa > .02 ? 1 : 0), v * l); } } for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + n + 1; ix.push(a, a + 1, b, a + 1, b + 1, b); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return g; };
  const L = 1.02; pon(morro(L, .43, .19, 0), PIEL, cab, 0, .04, .28); for (const s of [-1, 1]) { pon(esf(.095, 1.1, .8, 1), PIEL, cab, s * .15, .19, .28 + L * .87); pon(esf(.035, 1, .6, 1), NEGRO, cab, s * .16, .255, .28 + L * .9); pon(esf(.085, 1, .7, 1), M(0xf08a78, .6), cab, s * .5, -.03, .36); }
  const mand = new T.Group(); mand.position.set(0, -.13, .24); cab.add(mand); pon(morro(L * .96, .40, .105, 0), TRIPA, mand); pon(morro(L * .86, .30, .05, .075), M(0xc8443f, .45), mand); 
  { const l = [], c = v => .43 * (1 - .30 * Math.sin(v * 2.4) + .20 * v * v * v); for (const s of [-1, 1]) for (const v of [.2, .36, .52, .68, .8]) l.push(new T.ConeGeometry(.036, .1, 10).rotateX(Math.PI).translate(s * c(v) * .93, -.10, .28 + v * L)); pon(junta(l), HUESO, cab); }
  const parp = []; for (const s of [-1, 1]) { const o = new T.Group(); o.position.set(s * .27, .45, .27); cab.add(o); pon(esf(.215, 1, 1, .95), PIEL, o); pon(esf(.18, 1, 1, .9), HUESO, o, 0, .02, .065); pon(esf(.105, 1, 1, .5), M(0xc77a1e, .25), o, -s * .012, .015, .178); pon(esf(.062, .8, 1, .5), NEGRO, o, -s * .012, .015, .212); pon(esf(.02, 1, 1, .6), M(0xffffff, .1, 0, { emissive: 0xffffff }), o, .03, .055, .242); const pa = new T.Mesh(new T.SphereGeometry(.2, 24, 12, 0, TAU, 0, Math.PI / 2), OSC); pa.position.set(0, .02, .065); pa.castShadow = true; o.add(pa); parp.push(pa); }
  { const l = []; for (let i = 0; i < 6; i++) l.push(new T.ConeGeometry(.1 - i * .006, .2, 8).rotateX(-.9 - i * .12).translate(0, .28 - i * .27, -.55 - Math.sin(i * .6) * .22)); pon(junta(l), OSC, cab); }
  // turbante de rizo con raya coral
  const tur = new T.Group(); tur.position.set(0, .52, -.1); tur.rotation.set(-.2, 0, -.1); cab.add(tur); pon(new T.TorusGeometry(.38, .15, 16, 48).rotateX(Math.PI / 2).scale(1.08, 1, 1), RIZO, tur); pon(new T.TorusGeometry(.30, .15, 16, 48).rotateX(Math.PI / 2 + .12), CORAL, tur, 0, .17, 0); pon(new T.TorusGeometry(.20, .15, 16, 40).rotateX(Math.PI / 2 - .15), RIZO, tur, .02, .33, -.01); pon(esf(.2, 1, .8, 1), RIZO, tur, .05, .43, 0); pon(esf(.13, .75, 1.7, .6), RIZO, tur, .42, -.12, -.12).rotation.z = .35;
  // cadena con moneda
  pon(new T.TorusGeometry(.46, .035, 10, 60).rotateX(1.15), ORO, coco, 0, 1.0, .26); pon(junta([new T.CylinderGeometry(.17, .17, .045, 40).rotateX(Math.PI / 2), new T.TorusGeometry(.17, .025, 10, 40), new T.TorusGeometry(.1, .014, 8, 30).translate(0, 0, .024)]), ORO, coco, 0, .77, .84);
  // brazos
  const brazo = (s) => { const g = new T.Group(); g.position.set(s * .8, .92, .1); coco.add(g); pon(new T.CapsuleGeometry(.185, .42, 8, 18).translate(0, -.2, 0), PIEL, g); const a = new T.Group(); a.position.y = -.44; g.add(a); pon(new T.CapsuleGeometry(.16, .4, 8, 18).translate(0, -.24, 0), PIEL, a); const m = new T.Group(); m.position.y = -.55; a.add(m); pon(esf(.18, 1, .8, .95), PIEL, m); for (let i = -1; i <= 1; i++) pon(new T.CapsuleGeometry(.062, .11, 6, 12), PIEL, m, i * .105, -.13, .03).rotation.z = i * .22; pon(new T.CapsuleGeometry(.058, .08, 6, 12), PIEL, m, -s * .17, -.02, .06).rotation.z = -s * 1.1; return { g, a, m }; };
  const bi = brazo(1), bd = brazo(-1);
  const copa = new T.Group(); copa.position.set(0, -.2, .1); bd.m.add(copa); pon(torno([[0, -.24], [.17, -.2], [.25, -.05], [.235, .1], [.2, .14], [.175, .1]], 36), M(0x7a4b28, .85, 0, { side: T.DoubleSide }), copa); pon(new T.CircleGeometry(.19, 30).rotateX(-Math.PI / 2), M(0xfff6e0, .3), copa, 0, .09, 0); pon(new T.CylinderGeometry(.017, .017, .5, 8), M(0xf0785e, .5), copa, .07, .28, .03).rotation.z = -.28; pon(new T.ConeGeometry(.2, .1, 10, 1, true), M(0x1f8f93, .7, 0, { side: T.DoubleSide }), copa, -.09, .4, 0).rotation.z = .3; pon(new T.CylinderGeometry(.008, .008, .36, 6), M(0xcaa06a, .8), copa, -.05, .24, 0).rotation.z = .3;
  // punta de la cola, que asoma y chapotea
  const cola = new T.Group(); cola.position.set(1.12, JY - .1, .72); jac.add(cola); { const c = new T.CatmullRomCurve3([V(0, -.3, 0), V(.06, .15, 0), V(.02, .5, .05), V(-.18, .78, .08)]), g = new T.TubeGeometry(c, 24, .13, 14), p = g.attributes.position; for (let i = 0; i <= 24; i++) { const q = c.getPoint(i / 24), k = 1.15 - i / 24 * .98; for (let j = 0; j <= 14; j++) { const n = i * 15 + j; p.setXYZ(n, q.x + (p.getX(n) - q.x) * k, q.y + (p.getY(n) - q.y) * k, q.z + (p.getZ(n) - q.z) * k); } } g.computeVertexNormals(); pon(g, PIEL, cola); const l = []; for (let i = 0; i < 4; i++) { const q = c.getPoint(.35 + i * .17); l.push(new T.ConeGeometry(.055 - i * .007, .14, 8).rotateZ(-1.3 + i * .28).translate(q.x + .12 - i * .014, q.y + .03, q.z)); } pon(junta(l), OSC, cola); }

  /* movimiento */
  let t = 0, ult = 0, raf = 0, habla = 0, salto = 0, giro = 0, gMeta = 0, vivo = true, lentos = 0, cal = 1, oi = 0, entra = quieto ? 1 : 0;
  const medir = () => { const w = caja.clientWidth, h = caja.clientHeight; if (!w || !h) return; R.setPixelRatio(Math.min(devicePixelRatio || 1, 2) * cal); R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); };
  function encuadre() { const tg = Math.tan(cam.fov / 2 * Math.PI / 180), alta = cam.aspect < 1, d = Math.max(7.4, 1.95 / (tg * cam.aspect)), e = 1 - Math.pow(1 - entra, 3), D = d + (1 - e) * 9, a = giro; cam.position.set(Math.sin(a) * D, 2.5 + D * (alta ? .36 : .20) + (1 - e) * 4, JZ + Math.cos(a) * D); cam.lookAt(0, alta ? 1.75 : 2.05, JZ - (alta ? 2.6 : 2.2)); }
  function pinta(dt) {
    t += dt; entra = Math.min(1, entra + dt / 2.6); giro += (gMeta - giro) * Math.min(1, dt * 6); if (!arr) gMeta += ((quieto ? 0 : Math.sin(t * .16) * .10) - gMeta) * Math.min(1, dt * .7);
    mAgua.uniforms.t.value = mJac.uniforms.t.value = t; for (const o of ondas) o.z += dt; moja(t); hierve(t); humea(t);
    palmas.forEach((p, i) => { p.rotation.z = Math.sin(t * .9 + i) * .05; p.rotation.x = Math.sin(t * .7 + i * 2) * .04; });
    barco.position.set(Math.sin(t * .13) * 1.35, .02 + Math.sin(t * 1.4) * .03, CZ + .4 + Math.cos(t * .17) * 1.6); barco.rotation.set(Math.sin(t * 1.2) * .06, t * .15, Math.cos(t * 1.1) * .07);
    habla = Math.max(0, habla - dt); salto = Math.max(0, salto - dt * 1.7); const h = Math.min(1, habla * 3), br = Math.sin(t * 1.7), sa = Math.sin(salto * Math.PI);
    coco.position.y = JY - .5 + br * .018 + sa * .42; coco.scale.set(1.2 - br * .006 - sa * .05, 1.2 + br * .012 + sa * .07, 1.2 - br * .006); coco.rotation.y = .06 + Math.sin(t * .4) * .05;
    cab.rotation.set(.05 + Math.sin(t * .8) * .025 - h * .06, .40 + Math.sin(t * .47) * .13, Math.sin(t * .6) * .04 + h * Math.sin(t * 5) * .03); mand.rotation.x = .10 + h * (.17 + .17 * Math.abs(Math.sin(t * 10.5)));
    const pz = t % 4.1, pp = pz < .16 ? Math.sin(pz / .16 * Math.PI) : 0; for (const p of parp) p.rotation.x = -1.0 + pp * 1.85 + h * .1;
    bi.g.rotation.set(-.15, 0, .95 + br * .02); bi.a.rotation.set(-.35, 0, -.35 + h * Math.sin(t * 7) * .12); bi.m.rotation.set(0, 0, -.45);
    const br2 = .5 + .5 * Math.sin(t * .55); bd.g.rotation.set(-.55 - br2 * .18 - h * .2, 0, -.42); bd.a.rotation.set(-1.35 - br2 * .22 - h * .15, 0, .25); bd.m.rotation.set(1.9 + br2 * .40 + h * .35, 0, .17); copa.rotation.set(0, 0, 0);
    cola.rotation.set(0, 0, Math.sin(t * 2.2) * .18); luzJ.intensity = 5 + Math.sin(t * 3) * .5;
    encuadre(); R.render(S, cam);
  }
  function paso(a) { raf = 0; if (!vivo) return; const dt = Math.min((a - (ult || a - 16)) / 1000, .1); ult = a; if (t > 2 && dt > .042 && dt < .1) lentos++; else if (lentos > 0) lentos -= .5; if (lentos > 30 && cal > .5) { cal *= .78; lentos = 0; medir(); } pinta(Math.min(dt, .05)); if (!document.hidden) raf = requestAnimationFrame(paso); }
  const sigue = () => { ult = 0; if (vivo && !quieto && !raf && !document.hidden) raf = requestAnimationFrame(paso); }; document.addEventListener('visibilitychange', sigue);
  const ro = new ResizeObserver(() => { medir(); if (quieto) pinta(0); }); ro.observe(caja);

  /* tocar: girar la vista, salpicar el agua, hablar con el cocodrilo */
  let arr = false, x0 = 0, gx = 0, movido = false; const ray = new T.Raycaster(), plano = new T.Plane(V(0, 1, 0), .06);
  cv.addEventListener('pointerdown', e => { arr = true; movido = false; x0 = e.clientX; gx = gMeta; try { cv.setPointerCapture(e.pointerId); } catch { /* puntero sintético */ } });
  cv.addEventListener('pointermove', e => { if (!arr) return; const d = e.clientX - x0; if (Math.abs(d) > 7) movido = true; if (movido) { gMeta = Math.max(-.5, Math.min(.5, gx - d * .0035)); if (quieto) { giro = gMeta; pinta(0); } } });
  const suelta = e => { if (!arr) return; arr = false; if (movido || e.type !== 'pointerup') return; const r = cv.getBoundingClientRect(); ray.setFromCamera(new T.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), cam); if (ray.intersectObject(coco, true).length) return alTocarCoco(); const q = ray.ray.intersectPlane(plano, V()); if (q && Math.abs(q.x) < PX && Math.abs(q.z - CZ) < PZ) { ondas[oi++ % N_ONDAS].set(q.x, q.z, 0); if (quieto) pinta(0); } };
  cv.addEventListener('pointerup', suelta); cv.addEventListener('pointercancel', suelta);

  medir(); pinta(quieto ? 3 : 0); sigue();
  return {
    hablar(seg) { habla = seg; salto = 1; if (quieto) pinta(0); },
    /** dónde poner el bocadillo, en píxeles */
    boca() { const p = V(0, 0, 0); tur.getWorldPosition(p); p.y += .95; p.project(cam); return { x: (p.x + 1) / 2 * caja.clientWidth, y: (1 - p.y) / 2 * caja.clientHeight }; },
    cerrar() { vivo = false; cancelAnimationFrame(raf); ro.disconnect(); document.removeEventListener('visibilitychange', sigue); S.traverse(o => { o.geometry?.dispose(); for (const m of [o.material].flat()) m?.dispose?.(); }); R.dispose(); R.forceContextLoss(); cv.remove(); },
    get info() { return { tri: R.info.render.triangles, cal, llamadas: R.info.render.calls }; },
  };
}
