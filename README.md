# Landing de Navidad y Reyes · consulta de regalo

Landing de temporada para una juguetería didáctica de barrio en el centro de Neuquén (juguetes de madera y tela de fabricación nacional), con un formulario para pedir ayuda al elegir un regalo. Cada consulta se ordena por edad, presupuesto y fecha de retiro, y recibe un código `NAV-0004`, `NAV-0005`…

Funciona completa con **localStorage**, sin backend. Stack: **React 18 + Tailwind CSS 3 + Vite 5**, pruebas con **Vitest**.

- **URL de previsualización:** https://luisvigara.github.io/landing-navidad-jugueteria/ (para probar la regla de fechas: https://luisvigara.github.io/landing-navidad-jugueteria/?hoy=2026-12-28)
- **Repositorio:** https://github.com/luisvigara/landing-navidad-jugueteria
- Especificación de dominio: [`docs/ESPECIFICACION_DOMINIO.md`](docs/ESPECIFICACION_DOMINIO.md)
- Resultados observados de las pruebas: [`docs/RESULTADOS_PRUEBAS.md`](docs/RESULTADOS_PRUEBAS.md)

---

## Cómo correrlo localmente

Requisitos: Node 18 o superior.

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # suite de pruebas de dominio (Vitest)
npm run build      # compila a dist/
npm run preview    # sirve dist/ en http://localhost:4173
```

## Dónde está cada cosa

```
src/
  config/temporada.js     ← arreglo CONFIGURACION: ÚNICO lugar para regalos, precios, fechas de temporada, promo y horarios
  config/reloj.js         ← fecha de "hoy" (se puede fijar para probar)
  dominio/                ← reglas puras, sin React: fechas, validación, motor de reglas, cálculos, indicadores
  persistencia/           ← adaptador localStorage, datos sintéticos, migración v1→v2, exportar/restaurar
  app/                    ← servicio (motor + guardado) y máquina de estados del formulario
  ui/                     ← componentes React
  App.jsx                 ← une todo
tests/                    ← suite de pruebas + fixture aislada del caso «cruza el año»
docs/                     ← especificación de dominio y resultados de pruebas
```

## Cambiar regalos, precios y fechas de la temporada

Todo está en **un solo arreglo**, `CONFIGURACION`, en [`src/config/temporada.js`](src/config/temporada.js). Cada elemento tiene un `tipo`:

```js
export const CONFIGURACION = [
  { tipo: 'tienda', nombre: 'Juguetería El Trompo', aclaracion: 'nombre de prueba', ciudad: 'Neuquén', zonaHoraria: 'America/Argentina/Salta' },
  { tipo: 'catalogo', version: 'catalogo-2026.1' },
  { tipo: 'temporada', nombre: 'Navidad y Reyes', inicio: { mes: 12, dia: 1 }, fin: { mes: 1, dia: 5 } },
  { tipo: 'promo', porcentajeEfectivo: 15, texto: '15% de descuento pagando en efectivo', aclaracion: '…' },
  { tipo: 'franjaEdad', id: '0-2', etiqueta: '0 a 2 años' },
  { tipo: 'presupuesto', id: 'hasta-25000', etiqueta: 'Hasta $ 25.000', desde: 0, tope: 25000 },
  { tipo: 'interes', id: 'construir', etiqueta: 'Construir' },
  { tipo: 'regalo', id: 'reg-01', nombre: 'Sonajero de madera con cascabel', edad: '0-2', material: 'Madera de pino sin barniz', precio: 14900, icono: '🪇' },
  { tipo: 'horario', dias: 'Lunes a sábado', horario: '9:00 a 13:00 y 16:00 a 21:30' },
  // …
]
```

| Querés cambiar | Editá en `CONFIGURACION` |
|---|---|
| Regalos y precios | los elementos `tipo: 'regalo'` (`nombre`, `edad`, `material`, `precio` en pesos enteros, `icono`). Agregar o quitar uno es agregar o quitar un elemento |
| Rango de fechas de la temporada | el elemento `tipo: 'temporada'`: `inicio` y `fin` como `{ mes, dia }`. Si `fin` cae antes que `inicio` en el calendario, la temporada cruza el año automáticamente |
| Descuento en efectivo | el elemento `tipo: 'promo'` |
| Rangos de presupuesto | los elementos `tipo: 'presupuesto'` (`tope: null` = sin tope) |
| Horarios de diciembre | los elementos `tipo: 'horario'` |
| Nombre de la tienda | el elemento `tipo: 'tienda'` |

Al arrancar, `construirConfig` valida el arreglo y, si algo está mal (falta la temporada, un precio no es un entero positivo, un regalo apunta a una edad que no existe, un id repetido), la app avisa con un mensaje que dice exactamente qué corregir. El resto del código usa el objeto `CONFIG` que se arma a partir del arreglo, así que no hace falta tocar componentes.

Cuando cambies regalos o precios, subí la `version` del elemento `tipo: 'catalogo'` (por ejemplo a `catalogo-2026.2`). Un borrador que alguien haya dejado a medio llenar con la versión anterior se detecta como desactualizado y se le pide revisar antes de confirmar.

## Datos sintéticos

Al abrir la app por primera vez (cuando la clave de localStorage está vacía) se cargan:

- los **seis regalos de ejemplo**, que son los elementos `tipo: 'regalo'` del arreglo `CONFIGURACION`;
- **tres consultas de ejemplo**, `NAV-0001` a `NAV-0003`, definidas en [`src/persistencia/semilla.js`](src/persistencia/semilla.js) (`CONSULTAS_DE_EJEMPLO`). Por eso la primera consulta real recibe **`NAV-0004`**.

Todos los nombres, emails, precios y horarios son inventados. Los emails usan el dominio `ejemplo.com`.

**Para reemplazarlos:** editá `CONSULTAS_DE_EJEMPLO` (o dejalo como `[]` para arrancar en `NAV-0001`) y borrá la clave `jugueteria-navidad:datos` del navegador (DevTools → Application → Local Storage) para que se vuelvan a sembrar. Para datos reales, se puede usar «Restaurar desde archivo…» con un JSON en el formato de exportación.

## Dónde mirar las consultas en localStorage

DevTools → Application → Local Storage → el origen de la app:

| Clave | Contenido |
|---|---|
| **`jugueteria-navidad:datos`** | **las consultas** (`consultas[]`), los ajustes, la secuencia NAV y los comandos procesados |
| `jugueteria-navidad:borrador` | el formulario a medio llenar |
| `jugueteria-navidad:ultima-consulta` | id de la última consulta confirmada (para volver a mostrar la confirmación al recargar) |

Desde la consola: `JSON.parse(localStorage.getItem('jugueteria-navidad:datos')).consultas`

## Probar la regla de fecha de retiro cambiando "hoy"

En [`src/config/reloj.js`](src/config/reloj.js):

```js
export const FECHA_HOY_FORZADA = '2026-12-28'   // null = fecha real de Neuquén
```

Con `npm run dev` abierto, guardá el archivo y probá en el formulario:

| Fecha de retiro | Resultado esperado |
|---|---|
| 05/01/2027 | se admite |
| 06/01/2027 | «La fecha de retiro tiene que estar entre el 1 de diciembre de 2026 y el 5 de enero de 2027.» |
| 20/12/2026 | «Esa fecha ya pasó. Elegí el 28/12/2026 o un día posterior.» |

Otras fechas para "hoy" que valen la pena: `'2027-01-03'` (el ciclo sigue siendo el de 2026/27), `'2027-01-06'` (el ciclo pasa a ser dic 2027 → ene 2028), `'2026-11-20'` (antes de que empiece la temporada).

**Atajo sin tocar código:** agregá `?hoy=2026-12-28` a la URL (local o de previsualización). El pie de la página muestra qué fecha se está usando y si el reloj está fijo.

Volvé a dejar `FECHA_HOY_FORZADA = null` antes de publicar.

## Pruebas

```bash
npm test
```

64 pruebas en 7 archivos; todas pasaron en la última ejecución registrada, en local y en GitHub Actions (cada push corre `npm test` antes de publicar). La salida completa está en [`docs/RESULTADOS_PRUEBAS.md`](docs/RESULTADOS_PRUEBAS.md).

| Archivo | Qué cubre |
|---|---|
| `tests/fixtures/temporadaCruzaAnio.js` | fixture aislada: reloj fijo 28/12/2026, ids deterministas, almacenamiento en memoria nuevo por prueba |
| `tests/temporada.test.js` | caso «Temporada navideña que cruza el año» (5/1 se admite, 6/1 se rechaza, 20/12 se rechaza por pasado), también desde el motor de reglas, y ciclo en otras fechas |
| `tests/validacion.test.js` | cada campo del formulario, máximo 3 intereses, reglas de cálculo |
| `tests/motor.test.js` | numeración NAV, comandos repetidos (idempotencia), comando reutilizado con otros datos, revisiones desactualizadas, catálogo desactualizado, requisitos inválidos, ajuste vinculado sin reescribir antecedentes |
| `tests/persistencia.test.js` | siembra y recarga, fallo real del adaptador (`QuotaExceededError`), migración v1→v2 preservando ids, migración inválida sin parcialidad, exportar/restaurar y rechazo de restauraciones inválidas, indicadores sin datos, máquina de estados |
| `tests/conciliacion.test.js` | el caso completo de la sección [Conciliación manual](#conciliación-manual-de-un-caso-completo) y la exportación con filtro activo |
| `tests/configuracion.test.js` | el arreglo único de configuración: contenido, cambios de precio y fechas, mensajes ante errores |
| `tests/interfaz.test.jsx` | criterios de aceptación sobre la app completa (React + localStorage de jsdom, `?hoy=2026-12-28`): orden de la pantalla principal, errores bajo cada campo, límite de 3 intereses, fechas, edición en el resumen, Volver, NAV-0004 con «Es para envolver», recarga, fallo de guardado y «Sin datos» en indicadores |

## Recorrido de demostración por etapas

Abrí la app con `?hoy=2026-12-28` para que las fechas coincidan con este recorrido.

1. **Primer arranque.** Se ve la landing completa: encabezado con «Pedir ayuda con un regalo», franja de promo, seis regalos agrupados por edad, horarios y formulario. En el pie, «Consultas guardadas» ya muestra NAV-0001 a NAV-0003.
2. **Errores.** Tocá «Revisar mi consulta» con el formulario vacío: aparece un mensaje debajo de cada campo obligatorio y el foco va al primero.
3. **Intereses.** Marcá tres intereses y tratá de marcar un cuarto: no se marca y aparece «Podés marcar hasta 3 intereses. Desmarcá uno para elegir otro.»
4. **Fecha de retiro.** Probá 20/12/2026 (ya pasó) y 06/01/2027 (fuera de temporada). Después elegí 05/01/2027.
5. **Revisión.** Marcá «Es para envolver» y revisá. El resumen es editable ahí mismo: «Editar» abre el campo dentro de su fila, «Aplicar» lo valida (probá poner 20/12/2026 en el retiro: aparece el error y no se aplica) y «Es para envolver» se cambia con su casilla. También se ven la temporada, el importe de ejemplo con el descuento en efectivo y regalos sugeridos. En «Datos técnicos del borrador» están el id temporal, la versión de catálogo, la fecha de actualización y el id de comando.
6. **Volver.** Tocá «Volver»: todo lo escrito sigue ahí. Recargá la página: el borrador se recupera.
7. **Confirmar.** Aparece la confirmación con **NAV-0004** y «Es para envolver: Sí». Recargá: la confirmación sigue y NAV-0004 aparece en el pie.
8. **Fallo de guardado.** «Hacer otra consulta», completá el formulario, marcá «Simular fallo de guardado» en el pie y confirmá: aviso rojo, nada se pierde. Desmarcá y confirmá otra vez: NAV-0005 (el mismo id de comando, un solo efecto).
9. **Corrección autorizada.** En el pie, elegí NAV-0004, cambiá la fecha a 30/12/2026, completá motivo y quién autoriza. Se crea un ajuste (rev. 1→2). Tocá «Simular revisión vieja» y aplicá otra corrección: se rechaza mostrando las dos revisiones y nada cambia.
10. **Indicadores.** Filtrá por edad. Con una franja sin consultas, los indicadores dicen «Sin datos» en vez de 0%.
11. **Copia de seguridad.** «Exportar copia JSON» descarga el archivo con todas las consultas, el resumen general y el resumen del filtro activo. Editalo (por ejemplo, repetí un código) y usá «Restaurar desde archivo…»: se lista qué está mal y no se restaura nada. Con el archivo original, se muestra cuántas consultas trae y recién al tocar «Confirmar restauración» se reemplaza.

## Conciliación manual de un caso completo

Reloj fijo al 28/12/2026, datos de ejemplo recién sembrados (está automatizado en `tests/conciliacion.test.js`).

**1. Consulta nueva.** Ana Gómez, 6 a 8 años, presupuesto $ 25.000 a $ 50.000, intereses Construir y Pintar y crear, retiro 05/01/2027, para envolver.

| Dato | Cálculo | Valor |
|---|---|---|
| Código | secuencia 3 + 1 | `NAV-0004` |
| Fecha de retiro | ciclo 01/12/2026–05/01/2027; 05/01/2027 ≥ 28/12/2026 | admitida |
| Importe de ejemplo | tope $ 50.000 × (100 − 15) / 100 | $ 50.000 / en efectivo $ 42.500 |
| Regalos sugeridos | edad 6-8 y precio entre $ 25.000 y $ 50.000 | Teatro de títeres ($ 36.900), Telar ($ 41.500) |

**2. Corrección autorizada.** Retiro 05/01/2027 → 30/12/2026, autoriza «Encargada», sobre la revisión 1.

| Registro | Valor |
|---|---|
| `consultas[3].datos.fechaRetiro` | `2027-01-05` (lo confirmado no se reescribe) |
| `consultas[3].historial` | 2 registros: `confirmacion` (rev. 1) y `ajuste` (rev. 2) |
| `ajustes[0].cambios` | `fechaRetiro: 2027-01-05 → 2026-12-30`, `revisionBase 1`, `revisionResultante 2` |
| `secuencia` | 4 (los ajustes no consumen números) |

**3. Resumen del pie, filtro «Todas».** Contando a mano sobre `consultas[]` con los valores vigentes (último registro del historial):

| Código | Edad | Presupuesto | Intereses | Envolver |
|---|---|---|---|---|
| NAV-0001 | 3-5 | 25.000–50.000 | 2 | sí |
| NAV-0002 | 0-2 | hasta 25.000 | 0 | no |
| NAV-0003 | 9+ | más de 50.000 | 3 | sí |
| NAV-0004 | 6-8 | 25.000–50.000 | 2 | sí |
| **Total** | 1 por franja | 1 / 2 / 1 | **7** | **3** |

- Consultas: 4 → el pie muestra **4**.
- Para envolver: 3 / 4 = 75 % → **75%**.
- Intereses promedio: 7 / 4 = 1,75 → **1.8**.
- Filtro «6 a 8 años»: 1 consulta (NAV-0004), 100 % para envolver, promedio 2. La suma de los totales por franja (1 + 1 + 1 + 1) da el total general.

**4. Exportación.** El JSON exportado trae `resumen.total = 4` y `resumen.codigos = [NAV-0001 … NAV-0004]`, iguales a `estado.consultas`. Si se exporta con el filtro «6 a 8 años», `resumenFiltrado` trae `filtro: { edad: '6-8' }`, `total: 1`, `codigos: [NAV-0004]`, `porcentajeEnvolver: 100`. Al restaurar se vuelven a calcular los dos resúmenes (total, códigos e indicadores) y, si alguno no coincide con el que trae la copia, la copia se rechaza.

## Decisiones de diseño

- **Dominio puro y separado de la UI.** El motor de reglas (`src/dominio/motor.js`) recibe estado, comando y contexto (hoy, configuración, generador de ids) y devuelve un estado nuevo o un rechazo. Se puede probar sin navegador y reutilizar cuando Kodarvia conecte un backend.
- **Fechas como texto ISO sin hora.** Evita errores de zona horaria (un `new Date('2027-01-05')` en UTC−3 es el 4 de enero a la noche). "Hoy" se calcula en la zona de Neuquén.
- **Ciclo de campaña explícito.** Ver la especificación de dominio: el ciclo se resuelve a partir de hoy antes de comparar, nunca con mes y día sueltos.
- **Validación doble.** El formulario valida para dar mensajes inmediatos, y el motor vuelve a validar al confirmar con la misma función.
- **Una sola escritura por operación.** Todo el estado va en una clave y se escribe con un `setItem`. Si falla, el estado en memoria no cambia.
- **El borrador está en otra clave.** No se mezcla con las consultas confirmadas, no consume numeración y sobrevive a un fallo de guardado o a una recarga.
- **Id de comando por intento de confirmación.** Se genera al pasar a revisión. Doble clic o reintento después de un fallo usan el mismo id, así que nunca se duplica una consulta.
- **Correcciones como ajustes.** Lo confirmado es un antecedente: se agrega un ajuste vinculado y un registro de historial, no se pisa.
- **Resumen editable en su lugar.** En la revisión cada dato se corrige dentro de su fila con la misma validación que el formulario; cada cambio genera un id de comando nuevo para el siguiente intento de confirmación.
- **Configuración en un arreglo validado.** Un error de tipeo en un precio o una fecha se detecta al arrancar, con un mensaje claro, en vez de romper la página en silencio.
- **Herramientas de demo en el pie**, sin pantallas extra: indicadores, corrección, exportar/restaurar y fallo simulado.
- **Mobile first.** Probado a 360 px de ancho: sin scroll horizontal, botones de al menos 44 px de alto, selector de fecha nativo con `min`/`max`.

## Limitaciones de la demo

- Las consultas viven solo en el navegador de quien las carga: el local no las ve desde otra computadora. Es lo que reemplaza el backend de Kodarvia.
- No se envía ningún email; la confirmación solo lo menciona.
- Las correcciones no tienen login: «Autorizado por» es texto libre.
- Si alguien cambia el reloj del dispositivo, cambia "hoy" (el backend debería validar con su propia hora).
- localStorage tiene un límite de unos 5 MB, suficiente para miles de consultas.
- Sin imágenes reales de productos (íconos de ejemplo).
- Nombre de la tienda, precios, promo y horarios son datos de ejemplo.
- Los datos ilegibles en localStorage no se borran: se apartan en `jugueteria-navidad:datos:corrupto` y se muestran los de ejemplo.

## Previsualización

El repositorio incluye un workflow de GitHub Actions (`.github/workflows/pages.yml`) que corre las pruebas, compila y publica en GitHub Pages en cada push a `main`, en https://luisvigara.github.io/landing-navidad-jugueteria/. En un fork, activá Settings → Pages → Source: «GitHub Actions». También se puede importar el repositorio en Vercel o Netlify (comando `npm run build`, carpeta `dist`).
