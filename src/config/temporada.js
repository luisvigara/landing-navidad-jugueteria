/**
 * CONFIGURACIÓN DE TEMPORADA: UN SOLO ARREGLO
 *
 * Regalos, precios, rango de fechas de la temporada, promo, horarios y opciones del
 * formulario están en el arreglo `CONFIGURACION`. Es el único lugar que hay que editar.
 * Cada elemento tiene un `tipo`:
 *
 *   'tienda'      nombre de prueba, ciudad y zona horaria (uno solo)
 *   'catalogo'    versión del catálogo (uno solo). Subila cuando cambies regalos o precios.
 *   'temporada'   inicio y fin como { mes, dia } (uno solo). Si fin < inicio, cruza el año.
 *   'promo'       porcentaje de descuento en efectivo (uno solo)
 *   'franjaEdad'  opciones de edad, en el orden en que se muestran
 *   'presupuesto' opciones de presupuesto. tope en pesos enteros; null = sin tope
 *   'interes'     casillas de interés
 *   'regalo'      cada regalo: nombre, edad (id de franja), material, precio en pesos enteros
 *   'horario'     horarios extendidos de diciembre
 *
 * Todo es DATO DE EJEMPLO. `construirConfig` valida el arreglo al arrancar y avisa
 * con un mensaje claro si falta algo o hay un valor inválido.
 */
export const CONFIGURACION = [
  { tipo: 'tienda', nombre: 'Juguetería El Trompo', aclaracion: 'nombre de prueba', ciudad: 'Neuquén', zonaHoraria: 'America/Argentina/Salta' },
  { tipo: 'catalogo', version: 'catalogo-2026.1' },

  // Ciclo de campaña: del 1 de diciembre al 5 de enero SIGUIENTE, ambos inclusive.
  { tipo: 'temporada', nombre: 'Navidad y Reyes', inicio: { mes: 12, dia: 1 }, fin: { mes: 1, dia: 5 } },

  { tipo: 'promo', porcentajeEfectivo: 15, texto: '15% de descuento pagando en efectivo', aclaracion: 'Dato de ejemplo. Válido durante toda la temporada.' },

  { tipo: 'franjaEdad', id: '0-2', etiqueta: '0 a 2 años' },
  { tipo: 'franjaEdad', id: '3-5', etiqueta: '3 a 5 años' },
  { tipo: 'franjaEdad', id: '6-8', etiqueta: '6 a 8 años' },
  { tipo: 'franjaEdad', id: '9+', etiqueta: '9 años y más' },

  { tipo: 'presupuesto', id: 'hasta-25000', etiqueta: 'Hasta $ 25.000', desde: 0, tope: 25000 },
  { tipo: 'presupuesto', id: '25000-50000', etiqueta: '$ 25.000 a $ 50.000', desde: 25000, tope: 50000 },
  { tipo: 'presupuesto', id: 'mas-50000', etiqueta: 'Más de $ 50.000', desde: 50000, tope: null },

  { tipo: 'interes', id: 'construir', etiqueta: 'Construir' },
  { tipo: 'interes', id: 'pintar-crear', etiqueta: 'Pintar y crear' },
  { tipo: 'interes', id: 'juego-roles', etiqueta: 'Juego de roles' },
  { tipo: 'interes', id: 'juegos-mesa', etiqueta: 'Juegos de mesa' },

  // Los seis regalos de ejemplo. Precio en pesos argentinos enteros.
  { tipo: 'regalo', id: 'reg-01', nombre: 'Sonajero de madera con cascabel', edad: '0-2', material: 'Madera de pino sin barniz', precio: 14900, icono: '🪇' },
  { tipo: 'regalo', id: 'reg-02', nombre: 'Bloques para apilar (30 piezas)', edad: '3-5', material: 'Madera de lenga', precio: 27800, icono: '🧱' },
  { tipo: 'regalo', id: 'reg-03', nombre: 'Muñeca de trapo con dos vestidos', edad: '3-5', material: 'Tela de algodón', precio: 32000, icono: '🧸' },
  { tipo: 'regalo', id: 'reg-04', nombre: 'Teatro de títeres de tela', edad: '6-8', material: 'Tela y madera', precio: 36900, icono: '🎭' },
  { tipo: 'regalo', id: 'reg-05', nombre: 'Telar de madera para principiantes', edad: '6-8', material: 'Madera y lana', precio: 41500, icono: '🧶' },
  { tipo: 'regalo', id: 'reg-06', nombre: 'Ajedrez de madera tallado', edad: '9+', material: 'Madera de algarrobo', precio: 56000, icono: '♟️' },

  { tipo: 'horario', dias: 'Lunes a sábado', horario: '9:00 a 13:00 y 16:00 a 21:30' },
  { tipo: 'horario', dias: 'Domingos 14 y 21', horario: '17:00 a 21:00' },
  { tipo: 'horario', dias: '24 y 31 de diciembre', horario: '9:00 a 14:00' },
  { tipo: 'horario', dias: '25 de diciembre y 1 de enero', horario: 'Cerrado' },
]

/** Claves de localStorage. No son datos del negocio, por eso no están en el arreglo. */
export const ALMACENAMIENTO = {
  claveDatos: 'jugueteria-navidad:datos',
  claveBorrador: 'jugueteria-navidad:borrador',
  claveUltima: 'jugueteria-navidad:ultima-consulta',
}

export const MAX_INTERESES = 3

const sinTipo = ({ tipo, ...resto }) => resto

/**
 * Valida el arreglo y lo convierte en el objeto que usa el resto de la app.
 * Lanza un Error con todos los problemas encontrados si algo no es válido.
 */
export function construirConfig(arreglo) {
  const errores = []
  const de = (tipo) => arreglo.filter((e) => e?.tipo === tipo)
  const unico = (tipo) => {
    const l = de(tipo)
    if (l.length !== 1) errores.push(`Tiene que haber exactamente un elemento de tipo '${tipo}' (hay ${l.length}).`)
    return l[0] ? sinTipo(l[0]) : {}
  }
  const tiposValidos = ['tienda', 'catalogo', 'temporada', 'promo', 'franjaEdad', 'presupuesto', 'interes', 'regalo', 'horario']
  arreglo.forEach((e, i) => {
    if (!tiposValidos.includes(e?.tipo)) errores.push(`Elemento ${i + 1}: tipo desconocido '${e?.tipo}'.`)
  })

  const tienda = unico('tienda')
  const catalogo = unico('catalogo')
  const temporada = unico('temporada')
  const promo = unico('promo')
  const franjasEdad = de('franjaEdad').map(sinTipo)
  const presupuestos = de('presupuesto').map(sinTipo)
  const intereses = de('interes').map(sinTipo)
  const regalos = de('regalo').map(sinTipo)
  const horariosDiciembre = de('horario').map(sinTipo)

  const fechaOk = (f) => f && Number.isInteger(f.mes) && f.mes >= 1 && f.mes <= 12 && Number.isInteger(f.dia) && f.dia >= 1 && f.dia <= 31
  if (!fechaOk(temporada.inicio) || !fechaOk(temporada.fin)) errores.push('La temporada necesita inicio y fin como { mes, dia }.')
  if (!catalogo.version) errores.push("El catálogo necesita 'version'.")
  if (!Number.isInteger(promo.porcentajeEfectivo) || promo.porcentajeEfectivo < 0 || promo.porcentajeEfectivo > 100) {
    errores.push('El porcentaje de la promo tiene que ser un entero entre 0 y 100.')
  }
  if (!tienda.zonaHoraria) errores.push("La tienda necesita 'zonaHoraria'.")
  if (franjasEdad.length === 0) errores.push('Falta al menos una franja de edad.')
  if (presupuestos.length === 0) errores.push('Falta al menos un presupuesto.')

  const ids = new Set()
  for (const lista of [franjasEdad, presupuestos, intereses, regalos]) {
    for (const x of lista) {
      if (!x.id) errores.push(`Hay un elemento sin id: ${JSON.stringify(x)}.`)
      else if (ids.has(x.id)) errores.push(`Id repetido: '${x.id}'.`)
      ids.add(x.id)
    }
  }
  regalos.forEach((r) => {
    if (!franjasEdad.some((f) => f.id === r.edad)) errores.push(`El regalo '${r.nombre}' tiene una edad que no existe: '${r.edad}'.`)
    if (!Number.isInteger(r.precio) || r.precio <= 0) errores.push(`El regalo '${r.nombre}' necesita un precio entero mayor que 0.`)
    if (!r.nombre || !r.material) errores.push(`El regalo '${r.id}' necesita nombre y material.`)
  })
  presupuestos.forEach((p) => {
    if (!Number.isInteger(p.desde) || (p.tope !== null && (!Number.isInteger(p.tope) || p.tope <= p.desde))) {
      errores.push(`El presupuesto '${p.id}' necesita 'desde' entero y 'tope' entero mayor (o null).`)
    }
  })

  if (errores.length) throw new Error(`Configuración de temporada inválida:\n- ${errores.join('\n- ')}`)

  return {
    tienda,
    versionCatalogo: catalogo.version,
    temporada,
    promo,
    franjasEdad,
    presupuestos,
    intereses,
    maxIntereses: MAX_INTERESES,
    regalos,
    horariosDiciembre,
    almacenamiento: ALMACENAMIENTO,
  }
}

/** Objeto derivado del arreglo, listo para usar en toda la app. */
export const CONFIG = construirConfig(CONFIGURACION)
