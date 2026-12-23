// Lo que dice Don Remojo. Anima siempre: de triste, está contigo; nunca riñe por deber.
const al = l => l[Math.floor(Math.random() * l.length)];
/** d: {parte, resta, total, proximo:{importe, dias, tarde}, fin, desdeAntes, pagos, mesesFuera} con los importes ya escritos */
export function frases(d) {
  const f = []; const p = Math.round(d.parte * 100);
  if (!d.total) return ['Chaval, aquí me tienes para lo que haga falta', 'Sin deudas y con la cabeza alta. Así me gusta', 'Apunta lo que gastes y lo vemos juntos', 'Hoy, un pasito. Mañana, otro'];
  if (d.parte >= 1) return ['¡Ja, ja, ja! Ni un euro debes, chaval', 'Entra, que el agua está de escándalo', 'Lo que antes pagabas, ahora es tuyo', '¿Otra voltereta? Yo, encantado', 'Eres el rey de esta piscina'];
  if (d.desdeAntes) f.push(`Desde la última vez has quitado ${d.desdeAntes}. ¡Toma ya!`, `${d.desdeAntes} menos. Se nota hasta en el agua`);
  if (d.proximo?.tarde) f.push('Se nos ha pasado una fecha. Sin drama: lo miramos y lo arreglamos', 'Un pago atrasado no es el fin. Entra en Deudas y lo recolocamos');
  else if (d.proximo?.dias === 0) f.push(`Hoy toca, chaval: ${d.proximo.importe}. Y uno menos`);
  else if (d.proximo?.dias === 1) f.push(`Mañana tocan ${d.proximo.importe}. Lo tienes`);
  else if (d.proximo?.dias <= 7) f.push(`En ${d.proximo.dias} días tocan ${d.proximo.importe}. Vamos preparados`);
  else if (d.proximo) f.push(`Quedan ${d.proximo.dias} días para el próximo pago. Hay tiempo, tranquilo`);
  if (d.parte < .02) f.push('Está casi seca, sí. Pero todas las piscinas empiezan con un cubo', 'Hoy ando un poco mustio, chaval. Tú paga una y verás qué cara se me pone', 'Lo difícil era mirarlo de frente, y ya lo has hecho', 'No pienses en todo. Piensa en la siguiente', 'Yo de aquí no me muevo hasta verla llena');
  else if (d.parte < .25) f.push('Eh, que ya me llega el agua a los tobillos. Vas bien', 'Chaval, vas bien. Por ahí, sigue', 'Cada pago es un cubo de agua. Sigue echando', `Ya llevamos el ${p} %. Esto se mueve`);
  else if (d.parte < .5) f.push('¿Oyes los chorros? Eso lo has hecho tú', 'Ya se me está pasando la tristeza, chaval', `El ${p} %. Hace nada era cero`, 'Vas como un tiro. No aflojes');
  else if (d.parte < .75) f.push('Más de la mitad, chaval. Ya es cuesta abajo', 'Mira qué agua. Esto empieza a ser serio', `Queda menos de lo que has pagado. Piénsalo`, 'Estoy ensayando la voltereta. Tú sigue');
  else f.push(`Solo quedan ${d.resta}. Ya huelo el cloro`, 'Tengo la toalla puesta y el salto preparado', 'Un empujón más y me tiro de cabeza', `El ${p} %. Esto está hecho, chaval`);
  if (d.fin) f.push(`El ${d.fin} estamos los dos en el agua. Palabra`);
  f.push('Constante, no perfecto. Con eso ganas', 'Tú trabaja, que yo te guardo el sitio');
  return f;
}
/** Elige una distinta de las últimas; las del momento (lo recién pagado, la fecha que toca) van primero. */
export function elegir(l, vistas = []) { const n = l.filter(x => !vistas.includes(x)); return n.length ? (Math.random() < .55 ? n[0] : al(n)) : al(l); }
export const alPagar = parte => al(parte >= 1 ? ['¡Al agua!'] : parte > .5 ? ['¡Eso es, chaval!', '¡Otro cubo al agua!', '¡Que me tiro ya!'] : ['¡Otro cubo al agua!', '¡Ahí, ahí!', 'Mira, ya sonrío', 'Vas bien, chaval']);
