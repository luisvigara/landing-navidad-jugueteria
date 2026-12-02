/**
 * Conciliación de un caso completo (el mismo que se hace a mano en el README).
 * Reloj fijo 28/12/2026. Semilla NAV-0001..0003 → confirmar NAV-0004 → corregir la fecha
 * → exportar → los números del resumen coinciden con los registros.
 */
import { expect, it } from 'vitest'
import { CONFIG } from '../src/config/temporada.js'
import { resumirConsultas } from '../src/dominio/indicadores.js'
import { datosVigentes } from '../src/dominio/motor.js'
import { exportarRespaldo, prepararRestauracion } from '../src/persistencia/respaldo.js'
import { borradorValido, INSTANTE_FIJO, servicioAislado } from './fixtures/temporadaCruzaAnio.js'

it('caso completo NAV-0004: confirmación, ajuste, resumen y exportación concilian', () => {
  const { servicio } = servicioAislado()
  servicio.iniciar()

  const r = servicio.ejecutar({ tipo: 'CONFIRMAR_CONSULTA', comandoId: 'cmd-demo-1', borrador: borradorValido() })
  expect(r.resultado).toMatchObject({ codigo: 'NAV-0004', numero: 4, envolver: true })
  const consulta = servicio.obtenerEstado().consultas[3]
  expect(consulta.importeReferencia).toEqual({ tope: 50000, topeEnEfectivo: 42500, porcentajeEfectivo: 15 })

  const a = servicio.ejecutar({
    tipo: 'CORREGIR_CONSULTA', comandoId: 'cmd-demo-2', consultaId: consulta.id, revisionEsperada: 1,
    cambios: { fechaRetiro: '2026-12-30' }, motivo: 'Adelanta el retiro', autorizadoPor: 'Encargada',
  })
  expect(a.resultado).toMatchObject({ codigo: 'NAV-0004', revision: 2 })

  const estado = servicio.obtenerEstado()
  expect(estado.secuencia).toBe(4)
  const final = estado.consultas[3]
  expect(final.datos.fechaRetiro).toBe('2027-01-05')
  expect(datosVigentes(final).fechaRetiro).toBe('2026-12-30')
  expect(estado.ajustes[0].cambios).toEqual({ fechaRetiro: { antes: '2027-01-05', despues: '2026-12-30' } })

  const total = resumirConsultas(estado.consultas, CONFIG)
  expect(total).toMatchObject({ total: 4, paraEnvolver: 3, porcentajeEnvolver: 75, promedioIntereses: 1.8 })
  expect(total.porPresupuesto).toEqual({ 'hasta-25000': 1, '25000-50000': 2, 'mas-50000': 1 })
  // Conciliación manual: 3 consultas con envolver = true de 4 → 75 %; intereses 2 + 0 + 3 + 2 = 7 / 4 = 1,75 → 1,8
  const envolver = estado.consultas.filter((c) => datosVigentes(c).envolver).length
  const intereses = estado.consultas.reduce((s, c) => s + datosVigentes(c).intereses.length, 0)
  expect(envolver).toBe(3)
  expect(intereses).toBe(7)

  expect(resumirConsultas(estado.consultas, CONFIG, { edad: '6-8' })).toMatchObject({ total: 1, codigos: ['NAV-0004'], porcentajeEnvolver: 100 })

  const copia = exportarRespaldo(estado, { ahora: INSTANTE_FIJO, config: CONFIG })
  expect(copia.resumen).toEqual(total)
  const vuelta = prepararRestauracion(JSON.stringify(copia), CONFIG)
  expect(vuelta.ok).toBe(true)
  expect(vuelta.estado).toEqual(estado)
})

it('la exportación con filtro activo concilia con sus registros y su filtro; si no, la copia se rechaza', () => {
  const { servicio } = servicioAislado()
  servicio.iniciar()
  servicio.ejecutar({ tipo: 'CONFIRMAR_CONSULTA', comandoId: 'cmd-f1', borrador: borradorValido() })
  const estado = servicio.obtenerEstado()

  const copia = exportarRespaldo(estado, { ahora: INSTANTE_FIJO, config: CONFIG, filtro: { edad: '3-5' } })
  expect(copia.resumen.total).toBe(4)
  expect(copia.resumenFiltrado).toMatchObject({ filtro: { edad: '3-5' }, total: 1, codigos: ['NAV-0001'], porcentajeEnvolver: 100 })
  const enFiltro = estado.consultas.filter((c) => datosVigentes(c).edad === '3-5').map((c) => c.codigo)
  expect(copia.resumenFiltrado.codigos).toEqual(enFiltro)
  expect(prepararRestauracion(JSON.stringify(copia), CONFIG).ok).toBe(true)

  const adulterada = structuredClone(copia)
  adulterada.resumenFiltrado.porcentajeEnvolver = 0
  const r = prepararRestauracion(JSON.stringify(adulterada), CONFIG)
  expect(r.ok).toBe(false)
  expect(r.errores[0]).toMatch(/filtrado.*no concilia/)

  const indicadorAdulterado = structuredClone(copia)
  indicadorAdulterado.resumen.porcentajeEnvolver = 10
  expect(prepararRestauracion(JSON.stringify(indicadorAdulterado), CONFIG).ok).toBe(false)
})
