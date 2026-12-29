// Lo que se oye. Cada frase de Don Remojo está grabada en voz/<huella>.m4a; en voz alta no dice cifras (se ven en el bocadillo).
const EN_ALTO = [
  [/^¡Ja, ja, ja! Ni un euro/, 'Ni un euro debes, chaval.'],
  [/^Desde la última vez has quitado/, 'Has quitado un buen trozo desde la última vez. ¡Toma ya!'],
  [/ menos\. Se nota hasta en el agua$/, 'Se nota lo que has pagado. ¡Hasta en el agua!'],
  [/^Hoy toca, chaval/, 'Hoy toca, chaval. Y uno menos.'],
  [/^Mañana tocan/, 'Mañana toca pagar. Lo tienes.'],
  [/^En 2 días tocan/, 'En dos días toca pagar. Vamos preparados.'],
  [/^En 3 días tocan/, 'En tres días toca pagar. Vamos preparados.'],
  [/^En 4 días tocan/, 'En cuatro días toca pagar. Vamos preparados.'],
  [/^En 5 días tocan/, 'En cinco días toca pagar. Vamos preparados.'],
  [/^En 6 días tocan/, 'En seis días toca pagar. Vamos preparados.'],
  [/^En 7 días tocan/, 'En una semana toca pagar. Vamos preparados.'],
  [/^Quedan \d+ días para el próximo/, 'Para el próximo pago hay tiempo. Tranquilo.'],
  [/^Ya llevamos el /, 'Mira lo que llevamos ya. Esto se mueve.'],
  [/Hace nada era cero$/, 'Mira por dónde vamos. Hace nada era cero.'],
  [/^Solo quedan /, 'Queda poquísimo. Ya huelo el cloro.'],
  [/Esto está hecho, chaval$/, 'Esto está hecho, chaval.'],
  [/estamos los dos en el agua\. Palabra$/, 'Al final, estamos los dos en el agua. Palabra.'],
];
export function enAlto(txt) { const r = EN_ALTO.find(([x]) => x.test(txt)); if (r) return r[1]; return /[.!?]$/.test(txt) ? txt : txt + '.'; }
export function huella(t) { let h = 2166136261; for (const c of t) h = Math.imul(h ^ c.codePointAt(0), 16777619) >>> 0; return h.toString(36); }
export const grabacion = txt => `voz/${huella(enAlto(txt))}.m4a`;
export const RISA = 'voz/risa.m4a', WOW = 'voz/wow.m4a';
