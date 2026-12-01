/**
 * Servicio de aplicación: une el motor de reglas (puro) con el adaptador de guardado.
 *
 * Regla de oro: el estado en memoria solo cambia DESPUÉS de guardar con éxito.
 * Si el adaptador falla, se devuelve `fallo_guardado` y todo queda como estaba
 * (el borrador vive en otra clave y la UI no lo descarta).
 */
import { ejecutar } from '../dominio/motor.js'
import { migrarAVersionActual } from '../persistencia/migracion.js'
import { crearEstadoSemilla } from '../persistencia/semilla.js'

export function crearServicio({ adaptador, config, reloj, generarId }) {
  let estado = null
  const avisos = []

  const contexto = () => ({ hoy: reloj.hoy(), ahora: reloj.ahora(), config, generarId })

  function iniciar() {
    avisos.length = 0
    let crudo
    try {
      crudo = adaptador.leerCrudo()
    } catch (e) {
      estado = crearEstadoSemilla(config)
      avisos.push(`${e.message} Se muestran los datos de ejemplo sin guardar.`)
      return { estado, avisos: [...avisos] }
    }

    if (crudo === null) {
      estado = crearEstadoSemilla(config)
      try {
        adaptador.guardar(estado)
      } catch (e) {
        avisos.push(`${e.message} Los datos de ejemplo se ven pero no quedaron guardados.`)
      }
      return { estado, avisos: [...avisos], sembrado: true }
    }

    let obj = null
    try {
      obj = JSON.parse(crudo)
    } catch {
      /* se trata abajo como formato desconocido */
    }
    const m = migrarAVersionActual(obj, config)
    if (!m.ok) {
      // No se pisa lo guardado: se aparta una copia y se trabaja con los datos de ejemplo.
      try {
        adaptador.guardarCrudo('corrupto', crudo)
      } catch {
        /* sin espacio para la copia: se avisa igual */
      }
      estado = crearEstadoSemilla(config)
      avisos.push(`Los datos guardados no son válidos (${m.errores[0]}). Se apartó una copia en «${adaptador.clave}:corrupto».`)
      return { estado, avisos: [...avisos] }
    }

    estado = m.estado
    if (m.migradoDesde === 1) {
      try {
        adaptador.guardarCrudo('respaldo-v1', crudo)
        adaptador.guardar(estado)
        avisos.push('Los datos se migraron del formato v1 al v2. La copia original quedó en «:respaldo-v1».')
      } catch (e) {
        avisos.push(`${e.message} La migración se ve en pantalla pero no quedó guardada.`)
      }
    }
    return { estado, avisos: [...avisos], migradoDesde: m.migradoDesde }
  }

  function ejecutarComando(comando) {
    const r = ejecutar(estado, comando, contexto())
    if (!r.ok || r.repetido) return r
    try {
      adaptador.guardar(r.estado)
    } catch (e) {
      return { ok: false, estado, error: { codigo: 'fallo_guardado', mensaje: `${e.message} Tu consulta no se perdió: volvé a intentar.` } }
    }
    estado = r.estado
    return r
  }

  function restaurar(estadoValidado) {
    try {
      adaptador.guardar(estadoValidado)
    } catch (e) {
      return { ok: false, estado, error: { codigo: 'fallo_guardado', mensaje: e.message } }
    }
    estado = estadoValidado
    return { ok: true, estado }
  }

  return { iniciar, ejecutar: ejecutarComando, restaurar, obtenerEstado: () => estado, contexto }
}
