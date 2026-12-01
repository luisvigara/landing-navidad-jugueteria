/**
 * Exportar copia JSON y validar su restauración ANTES de confirmarla.
 * Una copia inválida no restaura nada (ni parcialmente).
 */
import { resumirConsultas } from '../dominio/indicadores.js'
import { migrarAVersionActual } from './migracion.js'

export const FORMATO_RESPALDO = 'respaldo-jugueteria-navidad'

export function exportarRespaldo(estado, { ahora, config }) {
  return {
    formato: FORMATO_RESPALDO,
    exportadoEn: ahora,
    schemaVersion: estado.schemaVersion,
    resumen: resumirConsultas(estado.consultas, config),
    estado,
  }
}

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
    if (obj.resumen.total !== resumen.total || JSON.stringify(obj.resumen.codigos) !== JSON.stringify(resumen.codigos)) {
      return { ok: false, estado: null, errores: ['El resumen de la copia no concilia con sus registros (total o códigos distintos).'] }
    }
  }
  return { ok: true, estado: m.estado, resumen, migradoDesde: m.migradoDesde, errores: [] }
}
