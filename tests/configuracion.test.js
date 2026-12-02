import { describe, expect, it } from 'vitest'
import { CONFIG, CONFIGURACION, construirConfig } from '../src/config/temporada.js'
import { cicloDeCampania } from '../src/dominio/fechas.js'

describe('Configuración en un solo arreglo', () => {
  it('es un único arreglo con regalos, precios y rango de fechas de la temporada', () => {
    expect(Array.isArray(CONFIGURACION)).toBe(true)
    expect(CONFIGURACION.filter((e) => e.tipo === 'regalo')).toHaveLength(6)
    expect(CONFIGURACION.find((e) => e.tipo === 'temporada')).toMatchObject({ inicio: { mes: 12, dia: 1 }, fin: { mes: 1, dia: 5 } })
    expect(CONFIG.regalos.map((r) => r.precio)).toEqual([14900, 27800, 32000, 36900, 41500, 56000])
  })

  it('cambiar un precio o las fechas en el arreglo cambia la app', () => {
    const copia = CONFIGURACION.map((e) => ({ ...e }))
    copia.find((e) => e.id === 'reg-01').precio = 19900
    copia.find((e) => e.tipo === 'temporada').fin = { mes: 1, dia: 6 }
    const c = construirConfig(copia)
    expect(c.regalos[0].precio).toBe(19900)
    expect(cicloDeCampania('2026-12-28', c.temporada).fin).toBe('2027-01-06')
  })

  it('avisa con un mensaje claro si el arreglo es inválido', () => {
    const sinTemporada = CONFIGURACION.filter((e) => e.tipo !== 'temporada')
    expect(() => construirConfig(sinTemporada)).toThrow(/exactamente un elemento de tipo 'temporada'/)
    const precioMalo = CONFIGURACION.map((e) => (e.id === 'reg-02' ? { ...e, precio: -1 } : e))
    expect(() => construirConfig(precioMalo)).toThrow(/Bloques para apilar.*precio/)
    const edadMala = CONFIGURACION.map((e) => (e.id === 'reg-03' ? { ...e, edad: '12+' } : e))
    expect(() => construirConfig(edadMala)).toThrow(/edad que no existe/)
  })
})
