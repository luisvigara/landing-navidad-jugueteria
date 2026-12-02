/**
 * Exportar copia JSON y validar su restauración ANTES de confirmarla.
 * Una copia inválida no restaura nada (ni parcialmente).
 */
import { resumirConsultas } from '../dominio/indicadores.js'
import { migrarAVersionActual } from './migracion.js'

export const FORMATO_RESPALDO = 'respaldo-jugueteria-navidad'

/**
 * La copia siempre trae TODOS los registros (para poder restaurarla completa).
 * `resumen` concilia con todos; `resumenFiltrado` concilia con el filtro activo en pantalla
 * al exportar (sus códigos son un subconjunto de los de `estado.consultas`).
 */
export function exportarRespaldo(estado, { ahora, config, filtro = { edad: 'todas' } }) {
  return {
    formato: FORMATO_RESPALDO,
    exportadoEn: ahora,
    schemaVersion: estado.schemaVersion,
    resumen: resumirConsultas(estado.consultas, config),
    resumenFiltrado: resumirConsultas(estado.consultas, config, filtro),
    estado,
  }
}

const CLAVES_RESUMEN = ['total', 'codigos', 'paraEnvolver', 'porcentajeEnvolver', 'promedioIntereses', 'porEdad', 'porPresupuesto']
/** Dos resúmenes concilian si coinciden todos sus valores (total, códigos e indicadores). */
const mismoConteo = (a, b) => CLAVES_RESUMEN.every((k) => JSON.stringify(a?.[k] ?? null) === JSON.stringify(b?.[k] ?? null))

/**
 * Analiza el texto de una copia. Acepta el envoltorio de exportación o un estado v1/v2 suelto.
 * Devuelve { ok, estado, resumen, migradoDesde, errores } sin tocar el almacenamiento.
 */
export function prepararRestauracion(texto, config) {
  let obj
  try {
    obj = JSON.parse(texto)
  } catch {
    return { ok: false, estado: null, errores: ['El archivo no es un JSON válido.'] }
  }
  const envuelto = obj && obj.formato === FORMATO_RESPALDO
  const contenido = envuelto ? obj.estado : obj
  const m = migrarAVersionActual(contenido, config)
  if (!m.ok) return { ok: false, estado: null, errores: m.errores }

  const resumen = resumirConsultas(m.estado.consultas, config)
  if (envuelto && obj.resumen) {
    // Conciliación: el resumen exportado tiene que coincidir con los registros que trae la copia.
    if (!mismoConteo(obj.resumen, resumen)) {
      return { ok: false, estado: null, errores: ['El resumen de la copia no concilia con sus registros (total, códigos o indicadores distintos).'] }
    }
  }
  if (envuelto && obj.resumenFiltrado) {
    const filtrado = resumirConsultas(m.estado.consultas, config, obj.resumenFiltrado.filtro ?? { edad: 'todas' })
    if (!mismoConteo(obj.resumenFiltrado, filtrado)) {
      return { ok: false, estado: null, errores: ['El resumen filtrado de la copia no concilia con sus registros y su filtro.'] }
    }
  }
  return { ok: true, estado: m.estado, resumen, migradoDesde: m.migradoDesde, errores: [] }
}
