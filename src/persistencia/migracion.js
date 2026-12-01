/**
 * Versiones del formato guardado:
 *
 * v1 (formato plano de la primera demo):
 *   { version: 1, ultimoNumero, consultas: [{ id, codigo, nombre, email, edad, presupuesto,
 *     intereses, retiro, envolver, creada }] }
 *
 * v2 (actual): { schemaVersion: 2, versionCatalogo, secuencia, consultas, ajustes, comandos }
 *   Cada consulta guarda sus datos confirmados, revisión e historial de valores aplicados.
 *
 * La migración preserva ids y códigos. Si algo no valida, no se migra nada.
 */
import { formatearCodigo, SCHEMA_VERSION } from '../dominio/motor.js'
import { parsearFecha } from '../dominio/fechas.js'

export function detectarVersion(obj) {
  if (!obj || typeof obj !== 'object') return null
  if (obj.schemaVersion === 2) return 2
  if (obj.version === 1) return 1
  return null
}

const numeroDeCodigo = (codigo) => {
  const m = /^NAV-(\d{4,})$/.exec(String(codigo))
  return m ? Number(m[1]) : null
}

function validarDatosGuardados(d, config, donde) {
  const e = []
  if (!d || typeof d !== 'object') return [`${donde}: faltan los datos.`]
  if (typeof d.nombre !== 'string' || d.nombre.trim().length < 2 || d.nombre.trim().length > 60) e.push(`${donde}: nombre inválido.`)
  if (typeof d.email !== 'string' || !d.email.includes('@')) e.push(`${donde}: email inválido.`)
  if (!config.franjasEdad.some((f) => f.id === d.edad)) e.push(`${donde}: edad inválida.`)
  if (!config.presupuestos.some((p) => p.id === d.presupuesto)) e.push(`${donde}: presupuesto inválido.`)
  if (!Array.isArray(d.intereses) || d.intereses.length > config.maxIntereses || d.intereses.some((i) => !config.intereses.some((x) => x.id === i))) {
    e.push(`${donde}: intereses inválidos.`)
  }
  if (!parsearFecha(d.fechaRetiro)) e.push(`${donde}: fecha de retiro inválida.`)
  if (typeof d.envolver !== 'boolean') e.push(`${donde}: «Es para envolver» inválido.`)
  return e
}

/** Valida la estructura completa de un estado v2. Devuelve la lista de errores (vacía = válido). */
export function validarEstadoV2(estado, config) {
  const errores = []
  if (!estado || typeof estado !== 'object') return ['El contenido no es un objeto.']
  if (estado.schemaVersion !== SCHEMA_VERSION) errores.push('schemaVersion debe ser 2.')
  if (!Number.isInteger(estado.secuencia) || estado.secuencia < 0) errores.push('secuencia debe ser un entero mayor o igual a 0.')
  if (!Array.isArray(estado.consultas)) return [...errores, 'consultas debe ser una lista.']
  if (!Array.isArray(estado.ajustes)) errores.push('ajustes debe ser una lista.')
  if (!estado.comandos || typeof estado.comandos !== 'object' || Array.isArray(estado.comandos)) errores.push('comandos debe ser un objeto.')

  const ids = new Set()
  const codigos = new Set()
  let maxNumero = 0
  estado.consultas.forEach((c, i) => {
    const donde = `Consulta ${i + 1}${c?.codigo ? ` (${c.codigo})` : ''}`
    if (!c || typeof c.id !== 'string' || !c.id) return errores.push(`${donde}: falta el id.`)
    if (ids.has(c.id)) errores.push(`${donde}: id repetido.`)
    ids.add(c.id)
    const n = numeroDeCodigo(c.codigo)
    if (n === null) errores.push(`${donde}: código con formato inválido.`)
    else if (n !== c.numero) errores.push(`${donde}: el número no coincide con el código.`)
    if (codigos.has(c.codigo)) errores.push(`${donde}: código repetido.`)
    codigos.add(c.codigo)
    if (Number.isInteger(c.numero)) maxNumero = Math.max(maxNumero, c.numero)
    if (!['confirmada', 'ajustada'].includes(c.estado)) errores.push(`${donde}: estado desconocido.`)
    if (!Number.isInteger(c.revision) || c.revision < 1) errores.push(`${donde}: revisión inválida.`)
    errores.push(...validarDatosGuardados(c.datos, config, donde))
    if (!Array.isArray(c.historial) || c.historial.length === 0) errores.push(`${donde}: falta el historial.`)
    else {
      if (c.historial[c.historial.length - 1].revision !== c.revision) errores.push(`${donde}: el historial no coincide con la revisión.`)
      c.historial.forEach((h, j) => errores.push(...validarDatosGuardados(h?.valores, config, `${donde}, historial ${j + 1}`)))
    }
  })
  if (Number.isInteger(estado.secuencia) && estado.secuencia < maxNumero) {
    errores.push(`secuencia (${estado.secuencia}) es menor que el número más alto guardado (${maxNumero}).`)
  }
  ;(Array.isArray(estado.ajustes) ? estado.ajustes : []).forEach((a, i) => {
    if (!a || !ids.has(a.consultaId)) errores.push(`Ajuste ${i + 1}: apunta a una consulta que no existe.`)
  })
  return errores
}

export function migrarV1aV2(v1, config) {
  const consultas = (v1.consultas ?? []).map((c) => {
    const datos = {
      nombre: String(c.nombre ?? '').trim(),
      email: String(c.email ?? '').trim().toLowerCase(),
      edad: c.edad,
      presupuesto: c.presupuesto,
      intereses: Array.isArray(c.intereses) ? c.intereses : [],
      fechaRetiro: c.retiro,
      envolver: c.envolver === true,
    }
    return {
      id: c.id, // se preserva
      codigo: c.codigo, // se preserva
      numero: numeroDeCodigo(c.codigo),
      estado: 'confirmada',
      revision: 1,
      versionCatalogo: 'v1-sin-version',
      borradorId: null,
      creadaEn: c.creada ?? null,
      datos,
      importeReferencia: null,
      historial: [{ revision: 1, tipo: 'migracion-v1', en: c.creada ?? null, comandoId: null, valores: datos }],
    }
  })
  const maxNumero = consultas.reduce((m, c) => Math.max(m, c.numero ?? 0), 0)
  return {
    schemaVersion: SCHEMA_VERSION,
    versionCatalogo: config.versionCatalogo,
    secuencia: Math.max(Number(v1.ultimoNumero) || 0, maxNumero),
    consultas,
    ajustes: [],
    comandos: {},
  }
}

/**
 * Lleva cualquier formato conocido a v2 y lo valida completo.
 * Devuelve { ok, estado, migradoDesde, errores }. Si no es ok, `estado` es null: nunca parcial.
 */
export function migrarAVersionActual(obj, config) {
  const version = detectarVersion(obj)
  if (version === null) return { ok: false, estado: null, migradoDesde: null, errores: ['Formato desconocido: falta schemaVersion o version.'] }
  const candidato = version === 1 ? migrarV1aV2(obj, config) : obj
  const errores = validarEstadoV2(candidato, config)
  if (errores.length) return { ok: false, estado: null, migradoDesde: version === 1 ? 1 : null, errores }
  return { ok: true, estado: candidato, migradoDesde: version === 1 ? 1 : null, errores: [] }
}

export { formatearCodigo }
