// El atardecer, vivo: un shader mueve el mar, las nubes y los rayos sobre la foto. Cuanto más pagas, más luz tiene.
const VERT = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
const FRAG = `precision highp float;
uniform sampler2D foto,masc;uniform vec2 res,raton;uniform vec4 rec;uniform float t,luz,pulso;
const vec2 SOL=vec2(.608,.480);const float HOR=.578,ASP=1.376;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){
  vec2 s=gl_FragCoord.xy/res;s.y=1.-s.y;
  vec2 uv=rec.xy+s*rec.zw;
  vec3 m0=texture2D(masc,uv).rgb;
  uv+=raton*mix(.004,.016,m0.b);
  vec3 m=texture2D(masc,uv).rgb; // r agua, g cielo, b columnas
  // mar en perspectiva
  float prof=max(uv.y-HOR,0.)/(1.-HOR);
  vec2 q=vec2((uv.x-SOL.x)/(prof+.09)*5.,2.4/(prof+.09));
  q+=vec2(37.31,11.73); // lejos del origen, donde el ruido deja una mota fija
  vec2 ola=vec2(n(q*vec2(1.,2.)+vec2(t*.35,t*1.1))-.5,n(q*vec2(1.3,2.6)+vec2(-t*.3,t*.9)+9.)-.5);
  vec2 d=ola*vec2(.020,.014)*(prof+.07)*m.r;
  d*=texture2D(masc,uv+d).r;
  // nubes: dos fases cruzadas para que la deriva no tenga fin
  vec2 v=vec2(.055,.012)*m.g;float f0=fract(t*.022),f1=fract(t*.022+.5);
  vec3 c0=texture2D(foto,uv+d-v*(f0-.5)).rgb,c1=texture2D(foto,uv+d-v*(f1-.5)).rgb;
  vec3 col=mix(c0,c1,abs(f0*2.-1.));
  vec2 r=(uv-SOL)*vec2(ASP,1.);float dist=length(r),ang=atan(r.x,-r.y);
  float abierto=1.-m.b;
  // rayos
  float ray=n(vec2(ang*7.+t*.07,t*.05))*n(vec2(ang*17.-t*.11,3.));
  ray*=exp(-dist*2.6)*smoothstep(HOR+.02,HOR-.10,uv.y);
  col+=vec3(1.,.66,.26)*ray*(.35+.95*luz+1.6*pulso)*abierto;
  // sol
  float lat=1.+.06*sin(t*.9);
  col+=vec3(1.,.80,.45)*(exp(-dist*dist*520.)*.55+exp(-dist*9.)*.26*lat)*(.45+luz*.9+pulso*1.5)*mix(1.,.25,m.b);
  // destellos en la estela del sol
  float este=exp(-pow((uv.x-SOL.x)/(.030+prof*.12),2.));
  float bri=pow(n(q*vec2(2.6,4.2)+vec2(t*.5,t*1.7))*n(q*vec2(3.7,3.1)-vec2(t*.6,-t*1.2)),3.2);
  col+=vec3(1.,.66,.28)*bri*(este*7.+.35)*(1.-prof*.65)*m.r*(.5+luz*1.3+pulso*2.);
  // onda expansiva al pagar
  float R=(1.-pulso)*1.5;
  col+=vec3(1.,.78,.40)*exp(-pow((dist-R)*9.,2.))*pulso*.55*mix(1.,.4,m.b);
  // de rescoldo a pleno sol
  col*=mix(vec3(.88,.73,.62),vec3(1.16,.98,.84),luz)*(1.+pulso*.18);
  // al saturar conserva el tono (si no, el naranja vira a verde) y solo lo más vivo va a blanco cálido
  float mx=max(col.r,max(col.g,col.b));col=mix(col/max(mx,1.),vec3(1.,.95,.82),smoothstep(1.05,2.3,mx));
  col+=(h(gl_FragCoord.xy+fract(t)*60.)-.5)*.028;
  gl_FragColor=vec4(col,1.);
}`;

export function crearEscena(canvas, { quieto = false } = {}) {
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' });
  const nada = { luz() {}, pulso() {}, ok: false };
  if (!gl) return nada;
  let prog, U, listo = false, visible = true, raf = 0, t0 = 0, t = 0, ult = 0, calidad = 1, lentos = 0;
  let luz = 0, luzMeta = 0, pulso = 0, rx = 0, ry = 0, mx = 0, my = 0;
  const imgs = ['img/atardecer.jpg', 'img/mascara.png'].map(src => { const i = new Image(); i.src = src; return i; });

  function montar() {
    const sh = (tipo, src) => { const o = gl.createShader(tipo); gl.shaderSource(o, src); gl.compileShader(o); return o; };
    prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { console.warn('Escena sin shader:', gl.getProgramInfoLog(prog)); return false; }
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.bindAttribLocation(prog, 0, 'a');
    gl.vertexAttribPointer(gl.getAttribLocation(prog, 'a'), 2, gl.FLOAT, false, 0, 0);
    imgs.forEach((im, i) => {
      gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im);
      for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    });
    U = {}; for (const u of ['foto', 'masc', 'res', 'raton', 'rec', 't', 'luz', 'pulso']) U[u] = gl.getUniformLocation(prog, u);
    gl.uniform1i(U.foto, 0); gl.uniform1i(U.masc, 1);
    medir(); return true;
  }
  function medir() {
    if (!U) return;
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
    const dpr = Math.min(devicePixelRatio || 1, 2) * calidad;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
    const A = 1.376, a = w / h;                                  // encuadre tipo «cover», con el sol centrado en vertical
    let rw = .97, rh = .97; if (a > A) rh = rw * A / a; else rw = rh * a / A;
    const lim = (c, r) => Math.min(Math.max(c - r / 2, .015), .985 - r);
    gl.uniform2f(U.res, canvas.width, canvas.height);
    gl.uniform4f(U.rec, lim(a < 1 ? .625 : .56, rw), lim(.50, rh), rw, rh);
  }
  function cuadro(ahora) {
    raf = 0; const dt = Math.min((ahora - (ult || ahora)) / 1000, .1); ult = ahora; t += dt;
    // si el móvil no llega, baja la resolución antes que los fotogramas
    if (dt > .042 && dt < .1) lentos++;   // 30 fps es el ahorro de batería del móvil, no lentitud
    else if (lentos > 0) lentos -= .5;
    if (lentos > 40 && calidad > .4) { calidad *= .75; lentos = 0; medir(); }
    luz += (luzMeta - luz) * Math.min(dt * 1.4, 1); pulso = Math.max(0, pulso - dt * .62);
    rx += (mx - rx) * Math.min(dt * 3, 1); ry += (my - ry) * Math.min(dt * 3, 1);
    pintar(); seguir();
  }
  function pintar() {
    gl.uniform1f(U.t, 20 + t % 3600); gl.uniform1f(U.luz, luz); gl.uniform1f(U.pulso, pulso); gl.uniform2f(U.raton, rx, ry);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  const seguir = () => { if (listo && !quieto && visible && !document.hidden && !raf) raf = requestAnimationFrame(cuadro); };
  const parar = () => { cancelAnimationFrame(raf); raf = 0; ult = 0; };

  Promise.all(imgs.map(i => i.decode())).then(() => {
    listo = montar(); if (!listo) return;
    luz = quieto ? luzMeta : 0; pintar(); canvas.classList.add('lista'); seguir();
  }).catch(() => { /* se queda la foto fija de fondo */ });
  new ResizeObserver(() => { medir(); if (listo) pintar(); }).observe(canvas);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; visible ? seguir() : parar(); }).observe(canvas);
  document.addEventListener('visibilitychange', () => document.hidden ? parar() : seguir());
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); listo = false; parar(); canvas.classList.remove('lista'); });
  canvas.addEventListener('webglcontextrestored', () => { listo = montar(); if (listo) { pintar(); canvas.classList.add('lista'); seguir(); } });
  if (matchMedia('(hover:hover)').matches) addEventListener('pointermove', e => { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; }, { passive: true });

  return {
    ok: true,
    luz(v) { luzMeta = v; if (quieto) { luz = v; if (listo) pintar(); } },
    pulso(v = 1) { if (!quieto) { pulso = Math.max(pulso, v); seguir(); } },
  };
}
