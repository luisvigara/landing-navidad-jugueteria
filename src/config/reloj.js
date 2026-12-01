/**
 * RELOJ DE LA APP
 *
 * Para probar la regla de fecha de retiro con otra fecha de "hoy", cambiá FECHA_HOY_FORZADA:
 *   export const FECHA_HOY_FORZADA = '2026-12-28'
 * Con null se usa la fecha real en la zona horaria de la tienda.
 *
 * Atajo sin tocar código: agregá ?hoy=2026-12-28 a la URL de la previsualización.
 */
import { esFechaValida, hoyEnZona } from '../dominio/fechas.js'
import { CONFIG } from './temporada.js'

export const FECHA_HOY_FORZADA = null

export function crearReloj({ fechaFija = null, instanteFijo = null, zonaHoraria = CONFIG.tienda.zonaHoraria } = {}) {
  return {
    hoy: () => fechaFija ?? hoyEnZona(zonaHoraria),
    ahora: () => instanteFijo ?? new Date().toISOString(),
    fijo: Boolean(fechaFija),
  }
}

export function relojDeLaApp() {
  let desdeUrl = null
  try {
    desdeUrl = new URLSearchParams(window.location.search).get('hoy')
  } catch {
    /* sin window: pruebas */
  }
  const fechaFija = FECHA_HOY_FORZADA ?? (esFechaValida(desdeUrl) ? desdeUrl : null)
  return crearReloj({ fechaFija })
}
