import { describe, expect, it } from 'vitest'
import { CONFIG } from '../src/config/temporada.js'
import { datosVigentes, ejecutar, estadoVacio } from '../src/dominio/motor.js'
import { crearEstadoSemilla } from '../src/persistencia/semilla.js'
import { borradorValido, contextoFijo } from './fixtures/temporadaCruzaAnio.js'

const confirmar = (comandoId, borrador = borradorValido()) => ({ tipo: 'CONFIRMAR_CONSULTA', comandoId, borrador })

describe('Numeración NAV', () => {
  it('con las 3 consultas de ejemplo, la primera consulta nueva es NAV-0004 y sigue NAV-0005', () => {
    const ctx = contextoFijo()
    const r1 = ejecutar(crearEstadoSemilla(CONFIG), confirmar('cmd-1', borradorValido({}, 'tmp-a')), ctx)
    expect(r1.resultado.codigo).toBe('NAV-0004')
    const r2 = ejecutar(r1.estado, confirmar('cmd-2', borradorValido({}, 'tmp-b')), ctx)
    expect(r2.resultado.codigo).toBe('NAV-0005')
    expect(r2.estado.secuencia).toBe(5)
  })

  it('un rechazo no consume numeración', () => {
    const ctx = contextoFijo()
    const semilla = crearEstadoSemilla(CONFIG)
    const malo = ejecutar(semilla, confirmar('cmd-x', borradorValido({ email: 'no' })), ctx)
    expect(malo.ok).toBe(false)
    const bueno = ejecutar(malo.estado, confirmar('cmd-y'), ctx)
    expect(bueno.resultado.codigo).toBe('NAV-0004')
  })

  it('«Es para envolver» queda guardado en la consulta y vuelve en el resultado', () => {
    const r = ejecutar(estadoVacio(CONFIG), confirmar('cmd-env', borradorValido({ envolver: true })), contextoFijo())
    expect(r.resultado.envolver).toBe(true)
    expect(r.estado.consultas[0].datos.envolver).toBe(true)
  })
})

describe('Comandos repetidos (idempotencia)', () => {
  it('mismo id y mismos datos: un solo efecto y el mismo resultado', () => {
    const ctx = contextoFijo()
    const r1 = ejecutar(crearEstadoSemilla(CONFIG), confirmar('cmd-rep'), ctx)
    const r2 = ejecutar(r1.estado, confirmar('cmd-rep'), ctx)
    const r3 = ejecutar(r2.estado, confirmar('cmd-rep'), ctx)
    expect(r2.repetido).toBe(true)
    expect(r3.repetido).toBe(true)
    expect(r2.resultado).toEqual(r1.resultado)
    expect(r3.resultado).toEqual(r1.resultado)
    expect(r3.estado).toBe(r1.estado)
    expect(r3.estado.consultas).toHaveLength(4)
  })

  it('mismo id con datos distintos: se rechaza sin escrituras', () => {
    const ctx = contextoFijo()
    const r1 = ejecutar(crearEstadoSemilla(CONFIG), confirmar('cmd-rep'), ctx)
    const r2 = ejecutar(r1.estado, confirmar('cmd-rep', borradorValido({ nombre: 'Otra Persona' })), ctx)
    expect(r2.ok).toBe(false)
    expect(r2.error.codigo).toBe('comando_reutilizado')
    expect(r2.estado).toBe(r1.estado)
    expect(r2.estado.consultas).toHaveLength(4)
  })

  it('el mismo borrador no se confirma dos veces con otro id de comando', () => {
    const ctx = contextoFijo()
    const r1 = ejecutar(estadoVacio(CONFIG), confirmar('cmd-a'), ctx)
    const r2 = ejecutar(r1.estado, confirmar('cmd-b'), ctx)
    expect(r2.ok).toBe(false)
    expect(r2.error).toMatchObject({ codigo: 'borrador_ya_confirmado', codigoExistente: 'NAV-0001' })
  })
})

describe('Revisiones desactualizadas y requisitos inválidos', () => {
  const base = () => {
    const ctx = contextoFijo()
    const r = ejecutar(crearEstadoSemilla(CONFIG), confirmar('cmd-base'), ctx)
    return { ctx, estado: r.estado, consulta: r.estado.consultas[3] }
  }
  const corregir = (comandoId, consulta, extra = {}) => ({
    tipo: 'CORREGIR_CONSULTA',
    comandoId,
    consultaId: consulta.id,
    revisionEsperada: consulta.revision,
    cambios: { fechaRetiro: '2026-12-30' },
    motivo: 'La familia pidió retirar antes',
    autorizadoPor: 'Encargada del local',
    ...extra,
  })

  it('borrador armado con otra versión de catálogo: se rechaza y el estado queda íntegro', () => {
    const { ctx, estado } = base()
    const copia = structuredClone(estado)
    const r = ejecutar(estado, confirmar('cmd-cat', { ...borradorValido({}, 'tmp-viejo'), versionCatalogo: 'catalogo-2025.9' }), ctx)
    expect(r.ok).toBe(false)
    expect(r.error.codigo).toBe('catalogo_desactualizado')
    expect(r.error.mensaje).toMatch(/catalogo-2025.9/)
    expect(estado).toEqual(copia)
  })

  it('corrección con revisión desactualizada: conserva el estado confirmado y dice qué falló', () => {
    const { ctx, estado, consulta } = base()
    const ok = ejecutar(estado, corregir('cmd-c1', consulta), ctx)
    expect(ok.ok).toBe(true)
    const copia = structuredClone(ok.estado)
    // Segunda corrección preparada sobre la revisión 1, pero la consulta ya está en la 2.
    const tarde = ejecutar(ok.estado, corregir('cmd-c2', consulta, { cambios: { envolver: false } }), ctx)
    expect(tarde.ok).toBe(false)
    expect(tarde.error).toMatchObject({ codigo: 'revision_desactualizada', revisionActual: 2, revisionEsperada: 1 })
    expect(tarde.estado).toBe(ok.estado)
    expect(ok.estado).toEqual(copia)
  })

  it('corrección sin autorización o con campos no permitidos: requisito inválido, sin cambios', () => {
    const { ctx, estado, consulta } = base()
    const sinAutorizar = ejecutar(estado, corregir('cmd-r1', consulta, { autorizadoPor: '  ' }), ctx)
    expect(sinAutorizar.error.codigo).toBe('requisito_invalido')
    expect(sinAutorizar.estado).toBe(estado)
    const campoRaro = ejecutar(estado, corregir('cmd-r2', consulta, { cambios: { codigo: 'NAV-9999' } }), ctx)
    expect(campoRaro.error.mensaje).toMatch(/codigo/)
    const fechaMala = ejecutar(estado, corregir('cmd-r3', consulta, { cambios: { fechaRetiro: '2027-01-06' } }), ctx)
    expect(fechaMala.error.codigo).toBe('datos_invalidos')
    expect(fechaMala.estado).toBe(estado)
  })

  it('una corrección autorizada crea un ajuste vinculado y no reescribe antecedentes', () => {
    const { ctx, estado, consulta } = base()
    const r = ejecutar(estado, corregir('cmd-aj', consulta), ctx)
    const ajustada = r.estado.consultas.find((c) => c.id === consulta.id)
    const ajuste = r.estado.ajustes[0]
    expect(ajuste).toMatchObject({
      consultaId: consulta.id,
      codigoConsulta: 'NAV-0004',
      revisionBase: 1,
      revisionResultante: 2,
      cambios: { fechaRetiro: { antes: '2027-01-05', despues: '2026-12-30' } },
    })
    expect(ajustada.estado).toBe('ajustada')
    expect(ajustada.codigo).toBe('NAV-0004')
    expect(ajustada.datos.fechaRetiro).toBe('2027-01-05') // dato confirmado original intacto
    expect(ajustada.historial[0]).toEqual(consulta.historial[0]) // antecedente intacto
    expect(ajustada.historial[1]).toMatchObject({ revision: 2, tipo: 'ajuste', ajusteId: ajuste.id })
    expect(datosVigentes(ajustada).fechaRetiro).toBe('2026-12-30')
    expect(r.estado.secuencia).toBe(estado.secuencia) // ajustar no consume numeración
  })
})
