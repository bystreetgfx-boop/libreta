// Partículas en un solo canvas 2D. El bucle solo corre mientras queda algo vivo: en reposo no gasta batería.
const TAU = Math.PI * 2, az = (a, b) => a + Math.random() * (b - a), MAX = 900;

export function crearFiesta(canvas) {
  const c = canvas.getContext('2d'); let W = 0, H = 0, D = 1, P = [], raf = 0, ult = 0, focos = [];
  const lienzo = (w, h, f) => { const o = document.createElement('canvas'); o.width = w; o.height = h; f(o.getContext('2d'), w, h); return o; };
  // dibujos hechos una sola vez
  const brillo = lienzo(64, 64, x => { const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,250,226,1)'); g.addColorStop(.18, 'rgba(255,222,140,.95)'); g.addColorStop(.5, 'rgba(240,160,50,.28)'); g.addColorStop(1, 'rgba(230,130,30,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); });
  const moneda = lienzo(96, 96, x => {
    const g = x.createLinearGradient(14, 8, 82, 88); g.addColorStop(0, '#fff2c4'); g.addColorStop(.4, '#f2c25c'); g.addColorStop(.7, '#c8872c'); g.addColorStop(1, '#ffdf93');
    x.fillStyle = g; x.beginPath(); x.arc(48, 48, 45, 0, TAU); x.fill();
    x.strokeStyle = 'rgba(120,70,10,.55)'; x.lineWidth = 3; x.beginPath(); x.arc(48, 48, 36, 0, TAU); x.stroke();
    x.fillStyle = 'rgba(112,64,8,.8)'; x.font = '600 50px Georgia,serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('€', 47, 50);
  });
  const hoja = lienzo(48, 24, x => { const g = x.createLinearGradient(0, 0, 48, 24); g.addColorStop(0, '#ffe7a6'); g.addColorStop(1, '#b8791f'); x.fillStyle = g; x.beginPath(); x.moveTo(1, 12); x.quadraticCurveTo(20, -8, 47, 12); x.quadraticCurveTo(20, 32, 1, 12); x.fill(); x.strokeStyle = 'rgba(110,64,10,.6)'; x.beginPath(); x.moveTo(4, 12); x.lineTo(42, 12); x.stroke(); });

  const medir = () => { D = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight; canvas.width = W * D; canvas.height = H * D; };
  addEventListener('resize', medir); medir();
  const mete = p => { if (P.length < MAX) P.push(p); if (!raf) { ult = 0; raf = requestAnimationFrame(paso); } };

  function paso(ahora) {
    const dt = Math.min((ahora - (ult || ahora - 16)) / 1000, .04); ult = ahora;
    for (const f of focos) { f.queda -= dt; f.acum += dt; while (f.acum > f.cada) { f.acum -= f.cada; f.fn(); } }
    focos = focos.filter(f => f.queda > 0);
    c.setTransform(D, 0, 0, D, 0, 0); c.clearRect(0, 0, W, H);
    const vivos = [];
    for (const p of P) {
      p.t += dt; if (p.t < 0) { vivos.push(p); continue; }
      const k = p.t / p.v; if (k >= 1) { p.fin && p.fin(); continue; }
      if (p.b) {                                                 // vuelo a un destino por una curva
        const e = k * k * (3 - 2 * k), u = 1 - e, d = p.b();
        p.x = u * u * p.x0 + 2 * u * e * p.cx + e * e * d.x; p.y = u * u * p.y0 + 2 * u * e * p.cy + e * e * d.y;
        if (Math.random() < .5) vivos.push({ s: 0, x: p.x, y: p.y, vx: az(-14, 14), vy: az(-14, 14), g: 30, r: az(3, 7), t: 0, v: az(.25, .55), a: 0, w: 0, roce: 1 });
      } else { const f = Math.pow(p.roce, dt * 60); p.vx *= f; p.vy = p.vy * f + p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; }
      p.a += p.w * dt;
      if (p.y < H + 60) vivos.push(p);
      const fin = Math.min(1, (1 - k) * 3.2);
      if (p.s === 0) {                                           // chispa
        c.globalCompositeOperation = 'lighter'; c.globalAlpha = fin * (p.par ? .55 + .45 * Math.sin(p.t * p.par) : 1);
        const l = p.larga ? Math.min(Math.hypot(p.vx, p.vy) * .028, 26) : 0;
        if (l > 3) { c.save(); c.translate(p.x, p.y); c.rotate(Math.atan2(p.vy, p.vx)); c.drawImage(brillo, -l - p.r, -p.r * .55, l * 1.4 + p.r * 2, p.r * 1.1); c.restore(); }
        else c.drawImage(brillo, p.x - p.r, p.y - p.r, p.r * 2, p.r * 2);
      } else {                                                   // moneda u hoja girando sobre sí misma
        c.globalCompositeOperation = 'source-over'; c.globalAlpha = p.b ? 1 : fin;
        const giro = Math.cos(p.t * p.vol + p.f), r = p.b ? p.r * (1 - k * .45) : p.r;
        c.save(); c.translate(p.x, p.y); c.rotate(p.a);
        if (p.s === 1) { c.scale(Math.max(Math.abs(giro), .12), 1); c.drawImage(moneda, -r, -r, r * 2, r * 2); }
        else { c.scale(1, Math.max(Math.abs(giro), .15)); c.drawImage(hoja, -r * 1.4, -r * .7, r * 2.8, r * 1.4); }
        c.restore();
      }
    }
    P = vivos; c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    raf = P.length || focos.length ? requestAnimationFrame(paso) : 0;
    if (!raf) c.clearRect(0, 0, W, H);
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) api.parar(); });

  const api = {
    chispas(x, y, cuantas = 40, fuerza = 1) {
      for (let i = 0; i < cuantas; i++) {
        const a = az(0, TAU), v = az(60, 460) * fuerza;
        mete({ s: 0, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 90 * fuerza, g: 420, r: az(3, 9), t: 0, v: az(.45, 1.25), a: 0, w: 0, roce: .955, larga: true, par: Math.random() < .3 ? az(18, 40) : 0 });
      }
    },
    /** Monedas que saltan de (x,y) y vuelan a destino(); llega(i, total) con cada una. */
    monedas(x, y, destino, cuantas, llega) {
      for (let i = 0; i < cuantas; i++) {
        const lado = Math.random() < .5 ? -1 : 1;
        mete({ s: 1, x, y, x0: x + az(-10, 10), y0: y + az(-6, 6), cx: x + lado * az(40, 190), cy: y - az(30, 170), b: destino, r: az(9, 14), t: -i * .055, v: az(.72, .98), a: az(-.5, .5), w: az(-3, 3), vol: az(9, 16), f: az(0, 6), fin: () => { const d = destino(); api.chispas(d.x, d.y, 5, .35); llega && llega(i, cuantas); } });
      }
    },
    lluvia(seg = 2.4) {
      focos.push({ queda: seg, acum: 0, cada: .035, fn: () => mete({ s: Math.random() < .55 ? 1 : 2, x: az(0, W), y: -30, vx: az(-30, 30), vy: az(120, 300), g: 220, r: az(8, 15), t: 0, v: az(2.4, 3.6), a: az(0, 6), w: az(-3, 3), roce: .995, vol: az(5, 12), f: az(0, 6) }) });
      mete({ s: 0, x: -99, y: 0, vx: 0, vy: 0, g: 0, r: 1, t: 0, v: .1, a: 0, w: 0, roce: 1 });
    },
    fuegos(seg = 5) {
      const uno = () => { const x = az(W * .12, W * .88), y = az(H * .1, H * .5); for (let i = 0; i < 64; i++) { const a = i / 64 * TAU, v = az(150, 250) * (i % 2 ? 1 : .6); mete({ s: 0, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 120, r: az(4, 8), t: 0, v: az(.9, 1.7), a: 0, w: 0, roce: .965, larga: true, par: i % 3 ? 0 : 30 }); } };
      uno(); focos.push({ queda: seg, acum: 0, cada: .48, fn: uno });
    },
    parar() { cancelAnimationFrame(raf); raf = 0; const pend = P; P = []; focos = []; c.clearRect(0, 0, W, H); pend.forEach(p => p.b && p.fin && p.fin()); cancelAnimationFrame(raf); raf = 0; P = []; c.clearRect(0, 0, W, H); },
    get vivas() { return P.length; },
  };
  return api;
}
