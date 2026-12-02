# Especificación de dominio

Landing de Navidad y Reyes con consulta de regalo. Todo el dominio vive en `src/dominio/` y no depende de React ni del navegador.

## Entidades

| Entidad | Dónde vive | Campos principales |
|---|---|---|
| **Configuración de temporada** | `src/config/temporada.js`: un solo arreglo `CONFIGURACION`, validado y convertido en `CONFIG` | elementos por `tipo`: `tienda`, `catalogo` (versión), `temporada` (inicio/fin en mes y día), `promo`, `franjaEdad`, `presupuesto`, `interes`, `regalo`, `horario` |
| **Regalo** | elementos `tipo: 'regalo'` del arreglo | `id`, `nombre`, `edad` (id de franja), `material`, `precio` (ARS), `icono` |
| **Borrador** | localStorage `jugueteria-navidad:borrador` | `idTemporal` (`tmp-…`), `versionCatalogo`, `actualizadoEn`, `comandoId`, `datos` |
| **Consulta** (confirmada) | localStorage `jugueteria-navidad:datos` → `consultas[]` | `id`, `codigo` (`NAV-0004`), `numero`, `estado`, `revision`, `versionCatalogo`, `borradorId`, `creadaEn`, `datos` (lo confirmado, inmutable), `importeReferencia`, `historial[]` |
| **Registro de historial** | `consulta.historial[]` | `revision`, `tipo` (`confirmacion`, `ajuste`, `migracion-v1`), `en`, `comandoId`, `ajusteId?`, `valores` (todos los datos aplicados en esa revisión) |
| **Ajuste** | `ajustes[]` | `id`, `consultaId`, `codigoConsulta`, `revisionBase`, `revisionResultante`, `cambios {campo: {antes, despues}}`, `motivo`, `autorizadoPor`, `en`, `comandoId` |
| **Comando procesado** | `comandos{comandoId}` | `tipo`, `huella` (datos serializados de forma estable), `resultado`, `en` |

Datos de la consulta: `nombre` (2 a 60 caracteres), `email`, `edad` (`0-2`, `3-5`, `6-8`, `9+`), `presupuesto` (`hasta-25000`, `25000-50000`, `mas-50000`), `intereses` (0 a 3 de `construir`, `pintar-crear`, `juego-roles`, `juegos-mesa`), `fechaRetiro` (AAAA-MM-DD), `envolver` (booleano).

## Relaciones

- Un **Borrador** produce como máximo una **Consulta** (`consulta.borradorId = borrador.idTemporal`). El borrador no ocupa numeración: el número NAV se asigna recién al confirmar.
- Una **Consulta** tiene 1..n **registros de historial**; el último define los valores vigentes.
- Un **Ajuste** pertenece a una sola Consulta (`ajuste.consultaId`) y genera exactamente un registro de historial nuevo (`historial[].ajusteId`).
- Un **Comando procesado** referencia el resultado que produjo (código, id de consulta o de ajuste).
- `secuencia` del estado = número NAV más alto emitido. Siempre `secuencia ≥ max(consulta.numero)`.

## Tabla de estados

### Flujo del formulario (`src/app/flujo.js`)

| Etapa | Evento | Etapa siguiente | Condición |
|---|---|---|---|
| `editando` | `REVISAR` | `revisando` | todos los campos válidos; se genera un `comandoId` |
| `revisando` | `VOLVER` | `editando` | el borrador se conserva tal cual |
| `revisando` | `EDITAR_EN_RESUMEN` | `revisando` | un campo editado en el resumen pasó su validación; el borrador se actualiza y recibe un id de comando nuevo |
| `revisando` | `CONFIRMAR` | `guardando` | todos los datos válidos (si no, se queda en `revisando` con los errores en cada fila) |
| `guardando` | `EXITO` | `confirmada` | el motor aceptó **y** el adaptador guardó |
| `guardando` | `RECHAZO` | `revisando` | el motor rechazó; se muestra la condición que falló |
| `guardando` | `FALLO_GUARDADO` | `revisando` | localStorage falló; estado y borrador intactos |
| `confirmada` | `NUEVA` | `editando` | se crea un borrador nuevo |

Cualquier otro par etapa/evento no tiene transición (`siguienteEtapa` devuelve `null`).

### Consulta

| Estado | Cómo se llega | Qué significa |
|---|---|---|
| `confirmada` | `CONFIRMAR_CONSULTA` aceptado | tiene código NAV, revisión 1 |
| `ajustada` | `CORREGIR_CONSULTA` aceptado | tiene al menos un ajuste; revisión = 1 + cantidad de ajustes |

No hay borrado ni cancelación de consultas en esta demo.

## Unidades

- **Dinero**: pesos argentinos (ARS), números enteros, sin centavos. Se muestran como `$ 25.000`.
- **Fechas de calendario**: texto ISO `AAAA-MM-DD`, sin hora ni zona. Se comparan como texto (mismo orden que el calendario).
- **"Hoy"**: fecha de calendario en la zona `America/Argentina/Salta` (la que cubre Neuquén, UTC−3), o la fecha fija del reloj.
- **Instantes** (`creadaEn`, `actualizadoEn`, `en`): ISO 8601 en UTC.
- **Porcentajes de indicadores**: enteros redondeados; promedios con un decimal.

## Reglas de cálculo

1. **Precio en efectivo** = `round(precio × (100 − 15) / 100)`. Ej.: $ 14.900 → $ 12.665.
2. **Importe de ejemplo** (revisión): solo si el presupuesto tiene tope. `tope` y `round(tope × 0,85)`. Para «Más de $ 50.000» no aplica y se guarda `null`, nunca 0.
3. **Código NAV** = `NAV-` + `secuencia + 1` con 4 dígitos. Solo una confirmación aceptada **y guardada** avanza la secuencia. Rechazos, fallos de guardado y ajustes no consumen números.
4. **Regalos sugeridos** en la revisión: misma franja de edad y precio dentro del rango del presupuesto.
5. **Indicadores** (pie de la demo), sobre los valores vigentes y el filtro de edad: total, % para envolver, promedio de intereses. Si no hay consultas aplicables, `null` → se muestra «Sin datos» (nunca 0% ni promedio 0).
6. **Exportación**: trae todos los registros, `resumen` (todas las consultas) y `resumenFiltrado` (filtro activo al exportar). Ambos se recalculan al restaurar y tienen que coincidir.

## «Temporada navideña que cruza el año»

La campaña va del **1 de diciembre al 5 de enero siguiente**, ambos inclusive. El problema es que «del 1/12 al 5/1» no es un intervalo dentro de un año: si solo se comparan mes y día, el 3 de enero parece "antes" del 1 de diciembre, y si se toma el año de hoy, el 28/12/2026 compararía contra el 5/1/**2026**, que ya pasó.

Por eso el ciclo se **determina explícitamente** a partir de la fecha de hoy (`cicloDeCampania` en `src/dominio/fechas.js`):

- Si hoy está entre el 1 y el 5 de enero, el ciclo empezó el 1 de diciembre del **año anterior**.
- Si hoy está entre el 6 de enero y el 31 de diciembre, el ciclo vigente o próximo empieza el 1 de diciembre del **año actual** y termina el 5 de enero del año siguiente.

Con el ciclo resuelto como dos fechas completas, la regla de retiro es:

1. La fecha tiene que existir (`2026-02-30` se rechaza).
2. `ciclo.inicio ≤ retiro ≤ ciclo.fin` → si no, **fuera de temporada**.
3. `retiro ≥ hoy` → si no, **ya pasó**, aunque esté dentro del intervalo.

Caso de referencia, con reloj fijo al **28/12/2026**: el ciclo es 01/12/2026 a 05/01/2027. El **5/1/2027** se admite; el **6/1/2027** se rechaza por fuera de temporada; el **20/12/2026** se rechaza por pasado. Está en `tests/temporada.test.js`.

La regla se aplica en el formulario (mensaje debajo del campo y `min`/`max` del selector) **y** en el motor de reglas al confirmar o corregir, porque la UI no es la única fuente de comandos (restauraciones, reintentos, otro dispositivo en el futuro).

## Por qué cada operación se confirma o rechaza completa

`ejecutar(estado, comando, contexto)` es una función pura: recibe el estado confirmado y devuelve **o** un estado nuevo completo **o** el mismo estado sin tocar con la condición que falló. Después, el servicio guarda el estado nuevo con **una sola escritura** (`setItem`) y solo si esa escritura funciona reemplaza el estado en memoria.

Así no existen estados intermedios: no puede quedar una consulta guardada sin número, una secuencia avanzada sin consulta, un ajuste sin su registro de historial ni media restauración. Para quien atiende el local, cada código NAV corresponde a una consulta completa, y si algo falla la persona ve un aviso y puede reintentar sin perder lo escrito ni duplicar la consulta.

Mecanismos que lo sostienen:

- **Idempotencia**: el mismo `comandoId` con los mismos datos devuelve el resultado guardado sin efectos nuevos (doble clic, reintento después de un fallo). El mismo id con otros datos se rechaza (`comando_reutilizado`).
- **Revisión esperada**: una corrección indica sobre qué revisión se preparó. Si la consulta cambió en el medio, se rechaza con `revision_desactualizada` y los números de ambas revisiones.
- **Versión de catálogo**: un borrador armado con otra versión del catálogo se rechaza (`catalogo_desactualizado`) hasta que la persona lo revise.
- **Requisitos de una corrección**: quién autoriza, motivo, al menos un cambio real y solo campos corregibles. Si falta algo, `requisito_invalido`.
- **Correcciones sin reescribir**: `consulta.datos` y los registros anteriores del historial no se modifican; se agrega un ajuste y un registro nuevo.
- **Restauración validada antes de confirmar**: la copia se parsea, se migra si es v1 y se valida entera (ids y códigos únicos, número = código, secuencia ≥ máximo, datos válidos, ajustes con consulta existente, resumen general y resumen del filtro activo que concilian en total, códigos e indicadores). Solo después se ofrece «Confirmar restauración».

## Persistencia y migración

| Clave localStorage | Contenido |
|---|---|
| `jugueteria-navidad:datos` | estado v2 completo (consultas, ajustes, comandos, secuencia) |
| `jugueteria-navidad:borrador` | borrador en curso |
| `jugueteria-navidad:ultima-consulta` | id de la última consulta confirmada (para volver a mostrar la confirmación al recargar) |
| `jugueteria-navidad:datos:respaldo-v1` | copia original si se migró desde v1 |
| `jugueteria-navidad:datos:corrupto` | copia de datos ilegibles que no se pisaron |

Migración v1 → v2: cada consulta plana pasa a `datos` + `historial` con tipo `migracion-v1`; se **preservan `id` y `codigo`**; `secuencia = max(ultimoNumero, número más alto)`. Si una sola consulta v1 es inválida, no se migra nada.
