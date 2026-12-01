/**
 * Fixture AISLADA del caso «Temporada navideña que cruza el año».
 * Reloj fijo al 28 de diciembre de 2026 (instante fijo), ids deterministas,
 * almacenamiento en memoria nuevo en cada llamada. No toca localStorage real.
 */
import { CONFIG } from '../../src/config/temporada.js'
import { crearReloj } from '../../src/config/reloj.js'
import { crearAdaptadorLocal, crearStorageMemoria } from '../../src/persistencia/adaptador.js'
import { crearServicio } from '../../src/app/servicio.js'

export const HOY_FIJO = '2026-12-28'
export const INSTANTE_FIJO = '2026-12-28T15:00:00.000Z'

export function generadorIds() {
  let n = 0
  return (prefijo) => `${prefijo}-test-${String(++n).padStart(3, '0')}`
}

export function contextoFijo(hoy = HOY_FIJO) {
  return { hoy, ahora: INSTANTE_FIJO, config: CONFIG, generarId: generadorIds() }
}

export const datosValidos = (extra = {}) => ({
  nombre: 'Ana Gómez',
  email: 'ana@ejemplo.com',
  edad: '6-8',
  presupuesto: '25000-50000',
  intereses: ['construir', 'pintar-crear'],
  fechaRetiro: '2027-01-05',
  envolver: true,
  ...extra,
})

export const borradorValido = (extra = {}, idTemporal = 'tmp-fixture-1') => ({
  idTemporal,
  versionCatalogo: CONFIG.versionCatalogo,
  actualizadoEn: INSTANTE_FIJO,
  datos: datosValidos(extra),
})

/** Servicio completo (motor + adaptador) sobre almacenamiento en memoria. */
export function servicioAislado({ storageInicial = {}, simularFallo = () => false, hoy = HOY_FIJO } = {}) {
  const storage = crearStorageMemoria(storageInicial)
  const adaptador = crearAdaptadorLocal({ storage, clave: CONFIG.almacenamiento.claveDatos, simularFallo })
  const reloj = crearReloj({ fechaFija: hoy, instanteFijo: INSTANTE_FIJO })
  const servicio = crearServicio({ adaptador, config: CONFIG, reloj, generarId: generadorIds() })
  return { storage, adaptador, servicio }
}
