import test from 'node:test'; import assert from 'node:assert/strict'; import { existsSync, readFileSync } from 'node:fs';
import { frases } from '../js/remojo-dice.js'; import { grabacion, enAlto, RISA } from '../js/remojo-voz.js';
const raiz = new URL('../', import.meta.url);
test('todo lo que puede decir Don Remojo está grabado', () => {
  const S = new Set([...readFileSync(new URL('js/app.js', raiz), 'utf8').match(/const DICE = \[(.*?)\];/)[1].matchAll(/'([^']+)'/g)].map(m => m[1])); assert.ok(S.size >= 4);
  for (const total of [0, 100]) for (const parte of [0, .01, .1, .3, .6, .9, 1]) for (const desdeAntes of [null, '20 €']) for (const fin of [null, '6 de junio']) for (const dias of [null, -1, 0, 1, 2, 3, 4, 5, 6, 7, 8, 45])
    for (const f of frases({ parte, total, resta: '80 €', desdeAntes, fin, proximo: dias === null ? null : { importe: '20 €', dias, tarde: dias < 0 } })) S.add(f);
  for (const f of S) assert.ok(existsSync(new URL(grabacion(f), raiz)), `sin grabar: ${f} → ${enAlto(f)}`);
  assert.ok(existsSync(new URL(RISA, raiz)));
});
test('en voz alta nunca se oye una cantidad de dinero', () => { for (const f of ['Hoy toca, chaval: 1.200 €. Y uno menos', 'Solo quedan 80 €. Ya huelo el cloro', 'El 40 %. Hace nada era cero']) assert.doesNotMatch(enAlto(f), /\d|€|%/); });
