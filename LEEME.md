# Libreta

Finanzas personales que contestan a una pregunta: cuánto puedo gastar hoy y llegar a todos mis pagos. Con plan de deudas y una fiesta en cada pago. HTML, CSS y JavaScript a pelo: sin framework ni compilación. Para el 3D, [three.js](https://threejs.org) recortado (`lib/three.js`).

- **Datos.** Firebase Realtime Database, ruta `libretas/<código>`; nunca en este repo. El código secreto va en el enlace (`#k=...`): quien lo tenga puede ver y editar la libreta.
- **Sin conexión.** Abre igual, y los cambios esperan en una cola local hasta que vuelve la red.
- **Muestra para enseñar.** `/demo/` lleva a `#muestra`: datos inventados, en memoria, sin acceso a ninguna libreta guardada. `#demo` es lo mismo, pero con botón para volver a la tuya.

| Archivo | Qué hace |
|---|---|
| `js/plan.js` | Cuentas, fechas, reajuste del plan y calendario. Funciones puras, en céntimos |
| `js/banca.js` | Saldos, fijos, previsión, reparto, plan de deudas según capacidad, frases y extractos CSV. Funciones puras |
| `js/banca-ui.js` | Inicio, Movimientos, Previsión y formularios |
| `js/datos.js` | Nube, copia local y cola de cambios |
| `js/escena.js` | Shader WebGL que mueve mar, nubes y luz sobre la foto (`img/mascara.png`: rojo mar, verde cielo, azul columnas) |
| `js/tres.js` | Templo, corona y moneda en 3D, iluminados por la propia foto |
| `js/fiesta.js` | Partículas en canvas 2D |
| `js/sonido.js` | Campanas sintetizadas con Web Audio |
| `js/app.js` | Pantalla e interacción |

Pruebas: `npm test`. En local: `python3 -m http.server` y abre `localhost:8000/#demo`.
