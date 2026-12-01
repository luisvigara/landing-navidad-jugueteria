/**
 * Fechas de calendario como texto ISO "AAAA-MM-DD", sin horas ni zonas horarias.
 * Comparar dos fechas ISO como texto da el mismo orden que el calendario.
 */
const RE_ISO = /^(\d{4})-(\d{2})-(\d{2})$/

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado']

const pad = (n, largo = 2) => String(n).padStart(largo, '0')

export function parsearFecha(texto) {
  if (typeof texto !== 'string') return null
  const m = RE_ISO.exec(texto)
  if (!m) return null
  const anio = Number(m[1])
  const mes = Number(m[2])
  const dia = Number(m[3])
  const d = new Date(Date.UTC(anio, mes - 1, dia))
  if (d.getUTCFullYear() !== anio || d.getUTCMonth() !== mes - 1 || d.getUTCDate() !== dia) return null
  return { anio, mes, dia }
}

export const esFechaValida = (texto) => parsearFecha(texto) !== null

export const aIso = (anio, mes, dia) => `${pad(anio, 4)}-${pad(mes)}-${pad(dia)}`

/** Mes y día como número comparable: 1 de diciembre → 1201, 5 de enero → 105. */
const mesDia = ({ mes, dia }) => mes * 100 + dia

/**
 * Determina EXPLÍCITAMENTE el ciclo de campaña vigente para una fecha "hoy".
 *
 * Temporada que cruza el año (1/12 → 5/1 siguiente):
 *  - Del 1 de enero al 5 de enero, hoy pertenece al ciclo que empezó en diciembre del año ANTERIOR.
 *  - Del 6 de enero al 31 de diciembre, el ciclo vigente (o próximo) empieza en diciembre del año ACTUAL.
 *
 * Devuelve inicio y fin en ISO, y si el ciclo está "en_curso" o es "proximo".
 */
export function cicloDeCampania(hoyIso, temporada) {
  const hoy = parsearFecha(hoyIso)
  if (!hoy) throw new Error(`Fecha de hoy inválida: ${hoyIso}`)
  const cruzaAnio = mesDia(temporada.fin) < mesDia(temporada.inicio)

  let anioInicio = hoy.anio
  if (cruzaAnio) {
    if (mesDia(hoy) <= mesDia(temporada.fin)) anioInicio = hoy.anio - 1
  } else if (mesDia(hoy) > mesDia(temporada.fin)) {
    anioInicio = hoy.anio + 1
  }
  const anioFin = cruzaAnio ? anioInicio + 1 : anioInicio
  const inicio = aIso(anioInicio, temporada.inicio.mes, temporada.inicio.dia)
  const fin = aIso(anioFin, temporada.fin.mes, temporada.fin.dia)
  return {
    inicio,
    fin,
    anioInicio,
    anioFin,
    cruzaAnio,
    estado: hoyIso < inicio ? 'proximo' : 'en_curso',
  }
}

/** Primer y último día elegibles para retirar: nunca antes de hoy, siempre dentro del ciclo. */
export function rangoRetiro(hoyIso, temporada) {
  const ciclo = cicloDeCampania(hoyIso, temporada)
  return { min: hoyIso > ciclo.inicio ? hoyIso : ciclo.inicio, max: ciclo.fin, ciclo }
}

/** Fecha de hoy en la zona horaria de la tienda, como ISO. */
export function hoyEnZona(zonaHoraria, instante = new Date()) {
  // en-CA formatea como AAAA-MM-DD
  return new Intl.DateTimeFormat('en-CA', { timeZone: zonaHoraria, year: 'numeric', month: '2-digit', day: '2-digit' }).format(instante)
}

export function formatearFechaLarga(iso) {
  const f = parsearFecha(iso)
  if (!f) return iso ?? ''
  const diaSemana = DIAS[new Date(Date.UTC(f.anio, f.mes - 1, f.dia)).getUTCDay()]
  return `${diaSemana} ${f.dia} de ${MESES[f.mes - 1]} de ${f.anio}`
}

export function formatearFechaCorta(iso) {
  const f = parsearFecha(iso)
  if (!f) return iso ?? ''
  return `${pad(f.dia)}/${pad(f.mes)}/${f.anio}`
}

export function formatearDiaMes(iso) {
  const f = parsearFecha(iso)
  if (!f) return iso ?? ''
  return `${f.dia} de ${MESES[f.mes - 1]} de ${f.anio}`
}
