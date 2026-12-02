# Resultados observados de la suite de pruebas

Ejecución real con `npm test` (Vitest 2.1.8, Node 22) el 2 de diciembre de 2026, 00:15 UTC. Salida completa sin editar (solo se quitaron los códigos de color de la terminal).

Si cambiás código, volvé a correr `npm test` y reemplazá esta salida: no se declara aprobada ninguna prueba que no se haya ejecutado.

```
RUN  v2.1.8 /home/user/jugueteria-navidad
 ✓ tests/motor.test.js > Numeración NAV > con las 3 consultas de ejemplo, la primera consulta nueva es NAV-0004 y sigue NAV-0005
 ✓ tests/motor.test.js > Numeración NAV > un rechazo no consume numeración
 ✓ tests/motor.test.js > Numeración NAV > «Es para envolver» queda guardado en la consulta y vuelve en el resultado
 ✓ tests/motor.test.js > Comandos repetidos (idempotencia) > mismo id y mismos datos: un solo efecto y el mismo resultado
 ✓ tests/motor.test.js > Comandos repetidos (idempotencia) > mismo id con datos distintos: se rechaza sin escrituras
 ✓ tests/motor.test.js > Comandos repetidos (idempotencia) > el mismo borrador no se confirma dos veces con otro id de comando
 ✓ tests/motor.test.js > Revisiones desactualizadas y requisitos inválidos > borrador armado con otra versión de catálogo: se rechaza y el estado queda íntegro
 ✓ tests/motor.test.js > Revisiones desactualizadas y requisitos inválidos > corrección con revisión desactualizada: conserva el estado confirmado y dice qué falló
 ✓ tests/motor.test.js > Revisiones desactualizadas y requisitos inválidos > corrección sin autorización o con campos no permitidos: requisito inválido, sin cambios
 ✓ tests/motor.test.js > Revisiones desactualizadas y requisitos inválidos > una corrección autorizada crea un ajuste vinculado y no reescribe antecedentes
 ✓ tests/conciliacion.test.js > caso completo NAV-0004: confirmación, ajuste, resumen y exportación concilian
 ✓ tests/conciliacion.test.js > la exportación con filtro activo concilia con sus registros y su filtro; si no, la copia se rechaza
 ✓ tests/persistencia.test.js > Primer arranque y recarga > siembra las 3 consultas de ejemplo y la siguiente es NAV-0004; al recargar siguen ahí
 ✓ tests/persistencia.test.js > Fallo del adaptador local > un fallo real de setItem conserva el estado y permite reintentar con el mismo comando
 ✓ tests/persistencia.test.js > Fallo del adaptador local > el fallo simulado del pie de la demo se comporta igual
 ✓ tests/persistencia.test.js > Fallo del adaptador local > el borrador vive en otra clave y no se toca al fallar el guardado
 ✓ tests/persistencia.test.js > Migración v1 → v2 > preserva ids y códigos, arma historial y continúa la numeración
 ✓ tests/persistencia.test.js > Migración v1 → v2 > al iniciar con datos v1 guardados, migra, guarda v2 y aparta la copia original
 ✓ tests/persistencia.test.js > Migración v1 → v2 > una v1 con datos inválidos no se migra parcialmente
 ✓ tests/persistencia.test.js > Exportar y restaurar copia JSON > la copia exportada se valida y restaura completa
 ✓ tests/persistencia.test.js > Exportar y restaurar copia JSON > rechaza una copia inválida (JSON roto) sin restaurar nada
 ✓ tests/persistencia.test.js > Exportar y restaurar copia JSON > rechaza una copia inválida (formato desconocido) sin restaurar nada
 ✓ tests/persistencia.test.js > Exportar y restaurar copia JSON > rechaza una copia inválida (código duplicado) sin restaurar nada
 ✓ tests/persistencia.test.js > Exportar y restaurar copia JSON > rechaza una copia inválida (secuencia menor al máximo) sin restaurar nada
 ✓ tests/persistencia.test.js > Exportar y restaurar copia JSON > rechaza una copia inválida (resumen que no concilia) sin restaurar nada
 ✓ tests/persistencia.test.js > Exportar y restaurar copia JSON > restaurar con fallo del adaptador no cambia nada
 ✓ tests/persistencia.test.js > Resúmenes e indicadores > el resumen concilia con los registros de origen y con el filtro
 ✓ tests/persistencia.test.js > Resúmenes e indicadores > sin datos aplicables no muestra 0% ni promedio 0
 ✓ tests/persistencia.test.js > Máquina de estados del formulario y borrador > solo permite las transiciones definidas
 ✓ tests/persistencia.test.js > Máquina de estados del formulario y borrador > el borrador tiene id temporal, versión de catálogo y fecha, y no consume numeración
 ✓ tests/configuracion.test.js > Configuración en un solo arreglo > es un único arreglo con regalos, precios y rango de fechas de la temporada
 ✓ tests/configuracion.test.js > Configuración en un solo arreglo > cambiar un precio o las fechas en el arreglo cambia la app
 ✓ tests/configuracion.test.js > Configuración en un solo arreglo > avisa con un mensaje claro si el arreglo es inválido
 ✓ tests/temporada.test.js > Caso de dominio «Temporada navideña que cruza el año» (reloj fijo 28/12/2026) > el ciclo vigente es del 1/12/2026 al 5/1/2027
 ✓ tests/temporada.test.js > Caso de dominio «Temporada navideña que cruza el año» (reloj fijo 28/12/2026) > el 5 de enero de 2027 se admite
 ✓ tests/temporada.test.js > Caso de dominio «Temporada navideña que cruza el año» (reloj fijo 28/12/2026) > el 6 de enero de 2027 se rechaza por fuera de temporada
 ✓ tests/temporada.test.js > Caso de dominio «Temporada navideña que cruza el año» (reloj fijo 28/12/2026) > el 20 de diciembre de 2026 se rechaza por pasado aunque está dentro del intervalo
 ✓ tests/temporada.test.js > Caso de dominio «Temporada navideña que cruza el año» (reloj fijo 28/12/2026) > el motor de reglas aplica la misma regla y preserva el estado anterior ante el rechazo
 ✓ tests/temporada.test.js > Ciclo de campaña en otras fechas > hoy 2026-12-01 → ciclo 2026-12-01 a 2027-01-05 (en_curso)
 ✓ tests/temporada.test.js > Ciclo de campaña en otras fechas > hoy 2027-01-01 → ciclo 2026-12-01 a 2027-01-05 (en_curso)
 ✓ tests/temporada.test.js > Ciclo de campaña en otras fechas > hoy 2027-01-05 → ciclo 2026-12-01 a 2027-01-05 (en_curso)
 ✓ tests/temporada.test.js > Ciclo de campaña en otras fechas > hoy 2027-01-06 → ciclo 2027-12-01 a 2028-01-05 (proximo)
 ✓ tests/temporada.test.js > Ciclo de campaña en otras fechas > hoy 2026-11-30 → ciclo 2026-12-01 a 2027-01-05 (proximo)
 ✓ tests/temporada.test.js > Ciclo de campaña en otras fechas > hoy 2028-12-31 → ciclo 2028-12-01 a 2029-01-05 (en_curso)
 ✓ tests/temporada.test.js > Ciclo de campaña en otras fechas > el 3 de enero de 2027, un retiro el 30/12/2026 es pasado y el 4/1/2027 se admite
 ✓ tests/temporada.test.js > Ciclo de campaña en otras fechas > un retiro de la temporada anterior se rechaza por fuera de temporada
 ✓ tests/temporada.test.js > Ciclo de campaña en otras fechas > rechaza fechas inexistentes
 ✓ tests/temporada.test.js > Ciclo de campaña en otras fechas > el rango del selector de fecha nunca empieza antes de hoy
 ✓ tests/validacion.test.js > Validación del formulario > acepta una consulta completa
 ✓ tests/validacion.test.js > Validación del formulario > nombre: obligatorio, 2 a 60 caracteres (sin contar espacios de los bordes)
 ✓ tests/validacion.test.js > Validación del formulario > email: obligatorio y con formato válido
 ✓ tests/validacion.test.js > Validación del formulario > edad y presupuesto: obligatorios y dentro de las opciones
 ✓ tests/validacion.test.js > Validación del formulario > intereses: opcionales, hasta 3, y avisa por qué
 ✓ tests/validacion.test.js > Validación del formulario > «Es para envolver» se conserva como booleano
 ✓ tests/validacion.test.js > Validación del formulario > marca un mensaje por cada campo inválido
 ✓ tests/validacion.test.js > Reglas de cálculo > precio en efectivo: 15% de descuento redondeado al peso
 ✓ tests/validacion.test.js > Reglas de cálculo > importe de ejemplo solo cuando el presupuesto tiene tope; si no, null (nunca 0)
 ✓ tests/interfaz.test.jsx > Pantalla principal > muestra las secciones en el orden pedido y las 3 consultas de ejemplo guardadas
 ✓ tests/interfaz.test.jsx > Estados y errores del formulario > muestra un mensaje debajo de cada campo obligatorio inválido
 ✓ tests/interfaz.test.jsx > Estados y errores del formulario > no deja marcar más de 3 intereses y avisa por qué
 ✓ tests/interfaz.test.jsx > Estados y errores del formulario > rechaza fechas fuera del 1/12 al 5/1 y anteriores a hoy (28/12/2026)
 ✓ tests/interfaz.test.jsx > Revisión, confirmación y recarga > edita en el resumen, Volver conserva el borrador, confirma NAV-0004 con envolver y sigue al recargar 445ms
 ✓ tests/interfaz.test.jsx > Revisión, confirmación y recarga > si falla el guardado avisa sin perder lo escrito y el reintento guarda una sola vez
 ✓ tests/interfaz.test.jsx > Indicadores del pie > con un filtro sin datos muestra «Sin datos», nunca 0% ni promedio 0
 Test Files  7 passed (7)
      Tests  64 passed (64)
   Start at  00:15:52
   Duration  2.31s (transform 183ms, setup 0ms, collect 433ms, tests 1.33s, environment 226ms, prepare 334ms)
```

## Recorrido de interfaz verificado en navegador

Además de la suite, se recorrió la app compilada (`npm run build && npm run preview`) en Chromium a 360 × 740 px con `?hoy=2026-12-28`. Se observó: las 3 consultas de ejemplo sembradas; 5 mensajes de error con el formulario vacío; el 4.º interés bloqueado con el aviso «Podés marcar hasta 3 intereses»; el 20/12/2026 rechazado por pasado y el 6/1/2027 por fuera de temporada; «Volver» conservando lo escrito; confirmación NAV-0004 con «Es para envolver: Sí»; NAV-0004 visible tras recargar; aviso de fallo de guardado simulado sin perder datos y reintento como NAV-0005; corrección autorizada y rechazo por revisión desactualizada; copia inválida rechazada y copia válida restaurada; sin scroll horizontal (ancho del documento 360 px) y sin errores de consola. Este recorrido se hizo con un script de Playwright fuera del repositorio. Los mismos criterios están automatizados dentro de `npm test` en `tests/interfaz.test.jsx`.

En la segunda ronda (2 de diciembre) se repitió el recorrido con la edición dentro del resumen: el retiro 20/12/2026 editado en la fila mostró «Esa fecha ya pasó…» y no se aplicó; el cuarto interés quedó bloqueado con su aviso; la «Es para envolver» marcada desde el resumen se guardó en NAV-0004.

La misma suite corre en GitHub Actions en cada push (`.github/workflows/pages.yml`) y la publicación solo se hace si pasa.
