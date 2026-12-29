# Libreta

Finanzas personales claras: lo que tienes, lo que entra, lo que pagas y lo que te queda cada mes, línea a línea y en cualquier divisa. Con plan de deudas y una fiesta en cada pago. Ninguna cifra sale de algo que no se haya apuntado. HTML, CSS y JavaScript a pelo: sin framework ni compilación. Para el 3D, [three.js](https://threejs.org) recortado (`lib/three.js`).

- **Datos.** Firebase Realtime Database, ruta `libretas/<código>`; nunca en este repo. El código secreto va en el enlace (`#k=...`): quien lo tenga puede ver y editar la libreta.
- **Libreta nueva.** `/nueva/` lleva a `#nueva`: pide el nombre, crea una vacía con su propio código y obliga a guardar el enlace.
- **Divisas.** Cada importe se guarda en la suya (sin `mon`, es euro); al leer, todo pasa a la divisa principal. Cambio diario de [Exchange Rate API](https://www.exchangerate-api.com); sin red, el último bajado o el de `js/cambios.js`.
- **Sin conexión.** Abre igual, y los cambios esperan en una cola local hasta que vuelve la red.
- **Muestra para enseñar.** `/demo/` lleva a `#muestra`: datos inventados, en memoria, sin acceso a ninguna libreta guardada. `#demo` es lo mismo, pero con botón para volver a la tuya.

| Archivo | Qué hace |
|---|---|
| `js/plan.js` | Cuentas, fechas, reajuste del plan y calendario. Funciones puras, en céntimos |
| `js/banca.js` | Saldos, fijos, previsión, cuenta de cada mes, reparto de deudas, frases y extractos CSV. Funciones puras |
| `js/banca-ui.js` | Inicio, Movimientos, Previsión y formularios |
| `js/divisas.js` | Selector de divisa, campos con divisa y cambio del día |
| `js/datos.js` | Nube, copia local y cola de cambios |
| `js/escena.js` | Shader WebGL que mueve mar, nubes y luz sobre la foto (`img/mascara.png`: rojo mar, verde cielo, azul columnas) |
| `js/tres.js` | Templo, corona y moneda en 3D, iluminados por la propia foto |
| `js/remojo.js` | Don Remojo en 3D: cuerpo, cara y humor (0 a 1, la parte de deudas pagada) |
| `js/remojo-dice.js` | Lo que dice, según cómo vayas |
| `js/piscina.js` | La piscina que se llena con cada pago, los chorros y las volteretas |
| `js/fiesta.js` | Partículas en canvas 2D |
| `js/sonido.js` | Campanas sintetizadas con Web Audio |
| `js/app.js` | Pantalla e interacción |

Pruebas: `npm test`. En local: `python3 -m http.server` y abre `localhost:8000/#demo`.

## La voz de Don Remojo

Son grabaciones (`voz/*.m4a`) hechas con Supertonic 3, un modelo abierto (licencia OpenRAIL-M), voz masculina M5. Es una voz sintética, no la de una persona real. No cuesta nada ni llama a ningún servicio.
Si cambias una frase en `js/remojo-dice.js`, hay que grabarla: `npm test` avisa de las que falten.

## El logo

`js/logo.js` tiene el dibujo en trazos y en qué parte de lo pagado aparece cada uno; `js/logo3d.js` lo levanta en 3D. Hay un solo lienzo (`.logo3d`) que se muda al hueco `.insig` de la pantalla abierta. Si no hay 3D, sale el dibujo plano.
`voz/wow.m4a` (público y aplausos) está hecho con las mismas voces abiertas y palmas sintetizadas.
