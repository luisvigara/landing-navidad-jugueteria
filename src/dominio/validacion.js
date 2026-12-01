import { cicloDeCampania, formatearDiaMes, formatearFechaCorta, parsearFecha } from './fechas.js'

export const RE_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export const CAMPOS = ['nombre', 'email', 'edad', 'presupuesto', 'intereses', 'fechaRetiro', 'envolver']

export function datosVacios() {
  return { nombre: '', email: '', edad: '', presupuesto: '', intereses: [], fechaRetiro: '', envolver: false }
}

/** Limpia espacios y unifica formato antes de validar o guardar. */
export function normalizarDatos(datos = {}) {
  return {
    nombre: String(datos.nombre ?? '').trim().replace(/\s+/g, ' '),
    email: String(datos.email ?? '').trim().toLowerCase(),
    edad: String(datos.edad ?? ''),
    presupuesto: String(datos.presupuesto ?? ''),
    intereses: Array.isArray(datos.intereses) ? [...new Set(datos.intereses.map(String))] : [],
    fechaRetiro: String(datos.fechaRetiro ?? ''),
    envolver: datos.envolver === true,
  }
}

/**
 * Regla de fecha de retiro (reto «Temporada navideña que cruza el año»):
 * debe caer dentro del ciclo de campaña vigente para `hoy` y no puede ser anterior a `hoy`.
 */
export function validarFechaRetiro(fechaIso, hoyIso, temporada) {
  if (!fechaIso) return { ok: false, codigo: 'fecha_requerida', mensaje: 'Elegí una fecha de retiro.' }
  if (!parsearFecha(fechaIso)) return { ok: false, codigo: 'fecha_invalida', mensaje: 'La fecha de retiro no es válida.' }
  const ciclo = cicloDeCampania(hoyIso, temporada)
  if (fechaIso < ciclo.inicio || fechaIso > ciclo.fin) {
    return {
      ok: false,
      codigo: 'fuera_de_temporada',
      mensaje: `La fecha de retiro tiene que estar entre el ${formatearDiaMes(ciclo.inicio)} y el ${formatearDiaMes(ciclo.fin)}.`,
      ciclo,
    }
  }
  if (fechaIso < hoyIso) {
    return {
      ok: false,
      codigo: 'fecha_pasada',
      mensaje: `Esa fecha ya pasó. Elegí el ${formatearFechaCorta(hoyIso)} o un día posterior.`,
      ciclo,
    }
  }
  return { ok: true, ciclo }
}

/**
 * Valida todos los campos de una consulta. Devuelve `errores` con un mensaje por campo inválido.
 * Es la misma función que usa el formulario y el motor de reglas.
 */
export function validarDatosConsulta(datosCrudos, { hoy, config }) {
  const d = normalizarDatos(datosCrudos)
  const errores = {}

  if (!d.nombre) errores.nombre = 'Contanos tu nombre.'
  else if (d.nombre.length < 2 || d.nombre.length > 60) errores.nombre = 'El nombre tiene que tener entre 2 y 60 caracteres.'

  if (!d.email) errores.email = 'Dejanos un email para responderte.'
  else if (!RE_EMAIL.test(d.email)) errores.email = 'Revisá el email: el formato no es válido (ej.: nombre@correo.com).'

  if (!config.franjasEdad.some((f) => f.id === d.edad)) errores.edad = 'Elegí la edad del chico o la chica.'
  if (!config.presupuestos.some((p) => p.id === d.presupuesto)) errores.presupuesto = 'Elegí un presupuesto.'

  const interesesValidos = config.intereses.map((i) => i.id)
  if (d.intereses.some((i) => !interesesValidos.includes(i))) errores.intereses = 'Hay un interés que no existe en la lista.'
  else if (d.intereses.length > config.maxIntereses) errores.intereses = `Podés marcar hasta ${config.maxIntereses} intereses.`

  const fecha = validarFechaRetiro(d.fechaRetiro, hoy, config.temporada)
  if (!fecha.ok) errores.fechaRetiro = fecha.mensaje

  if (typeof datosCrudos?.envolver !== 'undefined' && typeof datosCrudos.envolver !== 'boolean') {
    errores.envolver = 'El valor de «Es para envolver» no es válido.'
  }

  return { ok: Object.keys(errores).length === 0, errores, datos: d, codigoFecha: fecha.codigo ?? null }
}
