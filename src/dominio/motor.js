/**
 * MOTOR DE REGLAS
 *
 * Función pura: ejecutar(estado, comando, contexto) → resultado.
 * - Nunca modifica el `estado` recibido. Si acepta, devuelve un estado NUEVO.
 * - Si rechaza, devuelve el MISMO estado (misma referencia) y la condición que falló.
 * - La operación se confirma o se rechaza completa: no hay escrituras parciales.
 *
 * Comandos:
 *  - CONFIRMAR_CONSULTA { comandoId, borrador: { idTemporal, versionCatalogo, datos } }
 *  - CORREGIR_CONSULTA  { comandoId, consultaId, revisionEsperada, cambios, motivo, autorizadoPor }
 *
 * Idempotencia: un mismo `comandoId` con los mismos datos produce un solo efecto y devuelve
 * el mismo resultado. Con datos distintos se rechaza sin escrituras.
 */
import { importeDeReferencia } from './calculos.js'
import { normalizarDatos, validarDatosConsulta } from './validacion.js'

export const SCHEMA_VERSION = 2

export const ESTADOS_CONSULTA = {
  confirmada: 'confirmada',
  ajustada: 'ajustada',
}

export const CAMPOS_CORREGIBLES = ['fechaRetiro', 'envolver', 'presupuesto', 'intereses', 'edad', 'email', 'nombre']

export function estadoVacio(config) {
  return {
    schemaVersion: SCHEMA_VERSION,
    versionCatalogo: config.versionCatalogo,
    secuencia: 0,
    consultas: [],
    ajustes: [],
    comandos: {},
  }
}

export const formatearCodigo = (numero) => `NAV-${String(numero).padStart(4, '0')}`

/** Serialización estable (claves ordenadas) para comparar comandos. */
export function huella(valor) {
  if (Array.isArray(valor)) return `[${valor.map(huella).join(',')}]`
  if (valor && typeof valor === 'object') {
    return `{${Object.keys(valor)
      .filter((k) => valor[k] !== undefined)
      .sort()
      .map((k) => `${JSON.stringify(k)}:${huella(valor[k])}`)
      .join(',')}}`
  }
  return JSON.stringify(valor)
}

/** Valores vigentes de una consulta: los del último registro de su historial. */
export const datosVigentes = (consulta) => consulta.historial[consulta.historial.length - 1].valores

const rechazo = (estado, codigo, mensaje, extra = {}) => ({ ok: false, estado, error: { codigo, mensaje, ...extra } })

export function ejecutar(estado, comando, ctx) {
  if (!comando || typeof comando !== 'object') return rechazo(estado, 'comando_invalido', 'El comando no es válido.')
  if (!comando.comandoId || typeof comando.comandoId !== 'string') {
    return rechazo(estado, 'comando_sin_id', 'Falta el id de comando.')
  }

  const { comandoId, ...datosComando } = comando
  const firma = huella(datosComando)
  const previo = estado.comandos[comandoId]
  if (previo) {
    if (previo.huella === firma) return { ok: true, repetido: true, estado, resultado: previo.resultado }
    return rechazo(estado, 'comando_reutilizado', 'Ese id de comando ya se usó con otros datos. No se guardó nada.')
  }

  let r
  switch (comando.tipo) {
    case 'CONFIRMAR_CONSULTA':
      r = confirmarConsulta(estado, comando, ctx)
      break
    case 'CORREGIR_CONSULTA':
      r = corregirConsulta(estado, comando, ctx)
      break
    default:
      return rechazo(estado, 'comando_desconocido', `Comando desconocido: ${comando.tipo}`)
  }
  if (!r.ok) return r

  const nuevoEstado = {
    ...r.estado,
    comandos: { ...r.estado.comandos, [comandoId]: { tipo: comando.tipo, huella: firma, resultado: r.resultado, en: ctx.ahora } },
  }
  return { ok: true, repetido: false, estado: nuevoEstado, resultado: r.resultado }
}

function confirmarConsulta(estado, comando, ctx) {
  const { borrador } = comando
  if (!borrador || typeof borrador !== 'object' || !borrador.idTemporal) {
    return rechazo(estado, 'borrador_invalido', 'El borrador no tiene id temporal.')
  }
  if (borrador.versionCatalogo !== ctx.config.versionCatalogo) {
    return rechazo(
      estado,
      'catalogo_desactualizado',
      `El borrador se armó con la versión «${borrador.versionCatalogo}» del catálogo y la vigente es «${ctx.config.versionCatalogo}». Revisá los datos y volvé a confirmar.`,
    )
  }
  const yaConfirmada = estado.consultas.find((c) => c.borradorId === borrador.idTemporal)
  if (yaConfirmada) {
    return rechazo(estado, 'borrador_ya_confirmado', `Este borrador ya se confirmó como ${yaConfirmada.codigo}.`, {
      codigoExistente: yaConfirmada.codigo,
    })
  }

  const v = validarDatosConsulta(borrador.datos, { hoy: ctx.hoy, config: ctx.config })
  if (!v.ok) return rechazo(estado, 'datos_invalidos', 'Hay datos para revisar.', { campos: v.errores })

  const numero = estado.secuencia + 1
  const codigo = formatearCodigo(numero)
  const consulta = {
    id: ctx.generarId('cons'),
    codigo,
    numero,
    estado: ESTADOS_CONSULTA.confirmada,
    revision: 1,
    versionCatalogo: borrador.versionCatalogo,
    borradorId: borrador.idTemporal,
    creadaEn: ctx.ahora,
    datos: v.datos,
    importeReferencia: importeDeReferencia(v.datos.presupuesto, ctx.config),
    historial: [{ revision: 1, tipo: 'confirmacion', en: ctx.ahora, comandoId: comando.comandoId, valores: v.datos }],
  }
  return {
    ok: true,
    estado: { ...estado, secuencia: numero, consultas: [...estado.consultas, consulta] },
    resultado: { consultaId: consulta.id, codigo, numero, envolver: v.datos.envolver },
  }
}

function corregirConsulta(estado, comando, ctx) {
  const { consultaId, revisionEsperada, cambios, motivo, autorizadoPor } = comando
  const consulta = estado.consultas.find((c) => c.id === consultaId)
  if (!consulta) return rechazo(estado, 'consulta_inexistente', 'No existe esa consulta.')

  if (!String(autorizadoPor ?? '').trim()) {
    return rechazo(estado, 'requisito_invalido', 'Una corrección necesita indicar quién la autoriza.')
  }
  if (!String(motivo ?? '').trim()) return rechazo(estado, 'requisito_invalido', 'Una corrección necesita un motivo.')
  if (!cambios || typeof cambios !== 'object' || Object.keys(cambios).length === 0) {
    return rechazo(estado, 'requisito_invalido', 'La corrección no tiene cambios.')
  }
  const noPermitidos = Object.keys(cambios).filter((k) => !CAMPOS_CORREGIBLES.includes(k))
  if (noPermitidos.length) {
    return rechazo(estado, 'requisito_invalido', `No se pueden corregir estos campos: ${noPermitidos.join(', ')}.`)
  }
  if (revisionEsperada !== consulta.revision) {
    return rechazo(
      estado,
      'revision_desactualizada',
      `La consulta ${consulta.codigo} está en la revisión ${consulta.revision} y la corrección se preparó sobre la revisión ${revisionEsperada}. Recargá y volvé a intentar.`,
      { revisionActual: consulta.revision, revisionEsperada },
    )
  }

  const anteriores = datosVigentes(consulta)
  const v = validarDatosConsulta({ ...anteriores, ...cambios }, { hoy: ctx.hoy, config: ctx.config })
  if (!v.ok) return rechazo(estado, 'datos_invalidos', 'La corrección deja datos inválidos.', { campos: v.errores })

  const nuevos = normalizarDatos(v.datos)
  const detalle = {}
  for (const campo of Object.keys(cambios)) {
    if (huella(anteriores[campo]) !== huella(nuevos[campo])) detalle[campo] = { antes: anteriores[campo], despues: nuevos[campo] }
  }
  if (Object.keys(detalle).length === 0) return rechazo(estado, 'requisito_invalido', 'La corrección no cambia ningún valor.')

  const revisionResultante = consulta.revision + 1
  const ajuste = {
    id: ctx.generarId('aju'),
    consultaId: consulta.id,
    codigoConsulta: consulta.codigo,
    revisionBase: consulta.revision,
    revisionResultante,
    cambios: detalle,
    motivo: String(motivo).trim(),
    autorizadoPor: String(autorizadoPor).trim(),
    en: ctx.ahora,
    comandoId: comando.comandoId,
  }
  const consultaAjustada = {
    ...consulta,
    estado: ESTADOS_CONSULTA.ajustada,
    revision: revisionResultante,
    importeReferencia: importeDeReferencia(nuevos.presupuesto, ctx.config),
    // `datos` y los registros anteriores del historial no se reescriben: se agrega uno nuevo.
    historial: [
      ...consulta.historial,
      { revision: revisionResultante, tipo: 'ajuste', ajusteId: ajuste.id, en: ctx.ahora, comandoId: comando.comandoId, valores: nuevos },
    ],
  }
  return {
    ok: true,
    estado: {
      ...estado,
      consultas: estado.consultas.map((c) => (c.id === consulta.id ? consultaAjustada : c)),
      ajustes: [...estado.ajustes, ajuste],
    },
    resultado: { consultaId: consulta.id, codigo: consulta.codigo, ajusteId: ajuste.id, revision: revisionResultante },
  }
}
