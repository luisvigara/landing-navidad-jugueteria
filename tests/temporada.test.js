import { describe, expect, it } from 'vitest'
import { CONFIG } from '../src/config/temporada.js'
import { cicloDeCampania, rangoRetiro } from '../src/dominio/fechas.js'
import { validarFechaRetiro } from '../src/dominio/validacion.js'
import { ejecutar, estadoVacio } from '../src/dominio/motor.js'
import { borradorValido, contextoFijo, HOY_FIJO } from './fixtures/temporadaCruzaAnio.js'

const T = CONFIG.temporada

describe('Caso de dominio «Temporada navideña que cruza el año» (reloj fijo 28/12/2026)', () => {
  it('el ciclo vigente es del 1/12/2026 al 5/1/2027', () => {
    const c = cicloDeCampania(HOY_FIJO, T)
    expect(c).toMatchObject({ inicio: '2026-12-01', fin: '2027-01-05', cruzaAnio: true, estado: 'en_curso' })
  })

  it('el 5 de enero de 2027 se admite', () => {
    expect(validarFechaRetiro('2027-01-05', HOY_FIJO, T).ok).toBe(true)
  })

  it('el 6 de enero de 2027 se rechaza por fuera de temporada', () => {
    const r = validarFechaRetiro('2027-01-06', HOY_FIJO, T)
    expect(r.ok).toBe(false)
    expect(r.codigo).toBe('fuera_de_temporada')
  })

  it('el 20 de diciembre de 2026 se rechaza por pasado aunque está dentro del intervalo', () => {
    const r = validarFechaRetiro('2026-12-20', HOY_FIJO, T)
    expect(r.ok).toBe(false)
    expect(r.codigo).toBe('fecha_pasada')
  })

  it('el motor de reglas aplica la misma regla y preserva el estado anterior ante el rechazo', () => {
    const ctx = contextoFijo()
    const antes = estadoVacio(CONFIG)
    const copia = structuredClone(antes)

    const r6 = ejecutar(antes, { tipo: 'CONFIRMAR_CONSULTA', comandoId: 'c-6ene', borrador: borradorValido({ fechaRetiro: '2027-01-06' }) }, ctx)
    expect(r6.ok).toBe(false)
    expect(r6.error.campos.fechaRetiro).toMatch(/1 de diciembre de 2026 y el 5 de enero de 2027/)
    expect(r6.estado).toBe(antes)

    const r20 = ejecutar(antes, { tipo: 'CONFIRMAR_CONSULTA', comandoId: 'c-20dic', borrador: borradorValido({ fechaRetiro: '2026-12-20' }) }, ctx)
    expect(r20.ok).toBe(false)
    expect(r20.error.campos.fechaRetiro).toMatch(/ya pasó/)
    expect(antes).toEqual(copia)

    const r5 = ejecutar(antes, { tipo: 'CONFIRMAR_CONSULTA', comandoId: 'c-5ene', borrador: borradorValido({ fechaRetiro: '2027-01-05' }) }, ctx)
    expect(r5.ok).toBe(true)
    expect(r5.resultado.codigo).toBe('NAV-0001')
  })
})

describe('Ciclo de campaña en otras fechas', () => {
  it.each([
    ['2026-12-01', '2026-12-01', '2027-01-05', 'en_curso'],
    ['2027-01-01', '2026-12-01', '2027-01-05', 'en_curso'],
    ['2027-01-05', '2026-12-01', '2027-01-05', 'en_curso'],
    ['2027-01-06', '2027-12-01', '2028-01-05', 'proximo'],
    ['2026-11-30', '2026-12-01', '2027-01-05', 'proximo'],
    ['2028-12-31', '2028-12-01', '2029-01-05', 'en_curso'],
  ])('hoy %s → ciclo %s a %s (%s)', (hoy, inicio, fin, estado) => {
    expect(cicloDeCampania(hoy, T)).toMatchObject({ inicio, fin, estado })
  })

  it('el 3 de enero de 2027, un retiro el 30/12/2026 es pasado y el 4/1/2027 se admite', () => {
    expect(validarFechaRetiro('2026-12-30', '2027-01-03', T).codigo).toBe('fecha_pasada')
    expect(validarFechaRetiro('2027-01-04', '2027-01-03', T).ok).toBe(true)
  })

  it('un retiro de la temporada anterior se rechaza por fuera de temporada', () => {
    expect(validarFechaRetiro('2025-12-24', HOY_FIJO, T).codigo).toBe('fuera_de_temporada')
  })

  it('rechaza fechas inexistentes', () => {
    expect(validarFechaRetiro('2026-02-30', HOY_FIJO, T).codigo).toBe('fecha_invalida')
    expect(validarFechaRetiro('', HOY_FIJO, T).codigo).toBe('fecha_requerida')
  })

  it('el rango del selector de fecha nunca empieza antes de hoy', () => {
    expect(rangoRetiro('2026-11-20', T)).toMatchObject({ min: '2026-12-01', max: '2027-01-05' })
    expect(rangoRetiro(HOY_FIJO, T)).toMatchObject({ min: '2026-12-28', max: '2027-01-05' })
  })
})
