import { describe, expect, it } from 'vitest'
import { CONFIG } from '../src/config/temporada.js'
import { crearEstadoSemilla } from '../src/persistencia/semilla.js'
import { migrarAVersionActual, migrarV1aV2 } from '../src/persistencia/migracion.js'
import { exportarRespaldo, prepararRestauracion } from '../src/persistencia/respaldo.js'
import { resumirConsultas } from '../src/dominio/indicadores.js'
import { crearBorrador, siguienteEtapa } from '../src/app/flujo.js'
import { crearReloj } from '../src/config/reloj.js'
import { borradorValido, generadorIds, INSTANTE_FIJO, servicioAislado } from './fixtures/temporadaCruzaAnio.js'

const CLAVE = CONFIG.almacenamiento.claveDatos
const confirmar = (comandoId, borrador = borradorValido()) => ({ tipo: 'CONFIRMAR_CONSULTA', comandoId, borrador })

const V1 = {
  version: 1,
  ultimoNumero: 2,
  consultas: [
    { id: 'legacy-aaa', codigo: 'NAV-0001', nombre: 'Rosa Millán', email: 'rosa@ejemplo.com', edad: '0-2', presupuesto: 'hasta-25000', intereses: ['pintar-crear'], retiro: '2026-12-10', envolver: true, creada: '2026-12-01T12:00:00.000Z' },
    { id: 'legacy-bbb', codigo: 'NAV-0002', nombre: 'Tomás Ruiz', email: 'tomas@ejemplo.com', edad: '9+', presupuesto: 'mas-50000', intereses: [], retiro: '2027-01-04', envolver: false, creada: '2026-12-02T12:00:00.000Z' },
  ],
}

describe('Primer arranque y recarga', () => {
  it('siembra las 3 consultas de ejemplo y la siguiente es NAV-0004; al recargar siguen ahí', () => {
    const { storage, servicio } = servicioAislado()
    const inicio = servicio.iniciar()
    expect(inicio.sembrado).toBe(true)
    expect(inicio.estado.consultas.map((c) => c.codigo)).toEqual(['NAV-0001', 'NAV-0002', 'NAV-0003'])
    const r = servicio.ejecutar(confirmar('cmd-1'))
    expect(r.resultado.codigo).toBe('NAV-0004')

    // "Recarga": servicio nuevo sobre el mismo almacenamiento
    const { servicio: recargado } = servicioAislado({ storageInicial: { [CLAVE]: storage.getItem(CLAVE) } })
    const tras = recargado.iniciar()
    expect(tras.sembrado).toBeUndefined()
    expect(tras.estado.consultas.at(-1)).toMatchObject({ codigo: 'NAV-0004', datos: { envolver: true } })
  })
})

describe('Fallo del adaptador local', () => {
  it('un fallo real de setItem conserva el estado y permite reintentar con el mismo comando', () => {
    let fallar = false
    const { storage, servicio } = servicioAislado({ simularFallo: () => fallar })
    servicio.iniciar()
    const antes = servicio.obtenerEstado()
    const guardadoAntes = storage.getItem(CLAVE)

    // Fallo real del storage (cuota excedida), no simulado
    const setOriginal = storage.setItem
    storage.setItem = () => {
      throw new DOMException('QuotaExceededError', 'QuotaExceededError')
    }
    const r = servicio.ejecutar(confirmar('cmd-f'))
    expect(r.ok).toBe(false)
    expect(r.error.codigo).toBe('fallo_guardado')
    expect(r.error.mensaje).toMatch(/no se perdió/)
    expect(servicio.obtenerEstado()).toBe(antes)
    expect(storage.getItem(CLAVE)).toBe(guardadoAntes)

    storage.setItem = setOriginal
    const reintento = servicio.ejecutar(confirmar('cmd-f'))
    expect(reintento.ok).toBe(true)
    expect(reintento.resultado.codigo).toBe('NAV-0004')
  })

  it('el fallo simulado del pie de la demo se comporta igual', () => {
    let fallar = true
    const { servicio } = servicioAislado({ simularFallo: () => fallar })
    servicio.iniciar()
    expect(servicio.ejecutar(confirmar('cmd-s')).error.codigo).toBe('fallo_guardado')
    fallar = false
    expect(servicio.ejecutar(confirmar('cmd-s')).resultado.codigo).toBe('NAV-0004')
  })

  it('el borrador vive en otra clave y no se toca al fallar el guardado', () => {
    const { storage, servicio } = servicioAislado({ simularFallo: () => true })
    const borrador = borradorValido()
    storage.setItem(CONFIG.almacenamiento.claveBorrador, JSON.stringify(borrador))
    servicio.iniciar()
    servicio.ejecutar(confirmar('cmd-b', borrador))
    expect(JSON.parse(storage.getItem(CONFIG.almacenamiento.claveBorrador))).toEqual(borrador)
  })
})

describe('Migración v1 → v2', () => {
  it('preserva ids y códigos, arma historial y continúa la numeración', () => {
    const m = migrarAVersionActual(V1, CONFIG)
    expect(m.ok).toBe(true)
    expect(m.migradoDesde).toBe(1)
    expect(m.estado.consultas.map((c) => c.id)).toEqual(['legacy-aaa', 'legacy-bbb'])
    expect(m.estado.consultas.map((c) => c.codigo)).toEqual(['NAV-0001', 'NAV-0002'])
    expect(m.estado.consultas[1].datos.fechaRetiro).toBe('2027-01-04')
    expect(m.estado.secuencia).toBe(2)
  })

  it('al iniciar con datos v1 guardados, migra, guarda v2 y aparta la copia original', () => {
    const { storage, servicio } = servicioAislado({ storageInicial: { [CLAVE]: JSON.stringify(V1) } })
    const inicio = servicio.iniciar()
    expect(inicio.migradoDesde).toBe(1)
    expect(JSON.parse(storage.getItem(CLAVE)).schemaVersion).toBe(2)
    expect(JSON.parse(storage.getItem(`${CLAVE}:respaldo-v1`))).toEqual(V1)
    expect(servicio.ejecutar(confirmar('cmd-m')).resultado.codigo).toBe('NAV-0003')
  })

  it('una v1 con datos inválidos no se migra parcialmente', () => {
    const roto = structuredClone(V1)
    roto.consultas[1].edad = 'adultos'
    const m = migrarAVersionActual(roto, CONFIG)
    expect(m.ok).toBe(false)
    expect(m.estado).toBeNull()
    expect(m.errores.join(' ')).toMatch(/NAV-0002.*edad/)
    expect(migrarV1aV2(V1, CONFIG).consultas).toHaveLength(2)
  })
})

describe('Exportar y restaurar copia JSON', () => {
  const estadoConDatos = () => {
    const { servicio } = servicioAislado()
    servicio.iniciar()
    servicio.ejecutar(confirmar('cmd-e'))
    return servicio.obtenerEstado()
  }

  it('la copia exportada se valida y restaura completa', () => {
    const estado = estadoConDatos()
    const texto = JSON.stringify(exportarRespaldo(estado, { ahora: INSTANTE_FIJO, config: CONFIG }))
    const p = prepararRestauracion(texto, CONFIG)
    expect(p.ok).toBe(true)
    expect(p.estado).toEqual(estado)
    expect(p.resumen.total).toBe(4)
  })

  it.each([
    ['JSON roto', '{"formato":', /JSON válido/],
    ['formato desconocido', JSON.stringify({ hola: 1 }), /Formato desconocido/],
    ['código duplicado', null, /código repetido/],
    ['secuencia menor al máximo', null, /secuencia/],
    ['resumen que no concilia', null, /no concilia/],
  ])('rechaza una copia inválida (%s) sin restaurar nada', (caso, textoFijo, error) => {
    const estado = estadoConDatos()
    let texto = textoFijo
    if (!texto) {
      const copia = exportarRespaldo(structuredClone(estado), { ahora: INSTANTE_FIJO, config: CONFIG })
      if (caso === 'código duplicado') copia.estado.consultas[1].codigo = 'NAV-0001'
      if (caso === 'secuencia menor al máximo') copia.estado.secuencia = 1
      if (caso === 'resumen que no concilia') copia.resumen.total = 99
      texto = JSON.stringify(copia)
    }
    const { storage, servicio } = servicioAislado()
    servicio.iniciar()
    const guardado = storage.getItem(CLAVE)
    const p = prepararRestauracion(texto, CONFIG)
    expect(p.ok).toBe(false)
    expect(p.estado).toBeNull()
    expect(p.errores.join(' ')).toMatch(error)
    expect(storage.getItem(CLAVE)).toBe(guardado)
  })

  it('restaurar con fallo del adaptador no cambia nada', () => {
    const estado = estadoConDatos()
    const { servicio } = servicioAislado({ simularFallo: () => true })
    servicio.iniciar()
    const antes = servicio.obtenerEstado()
    expect(servicio.restaurar(estado).ok).toBe(false)
    expect(servicio.obtenerEstado()).toBe(antes)
  })
})

describe('Resúmenes e indicadores', () => {
  it('el resumen concilia con los registros de origen y con el filtro', () => {
    const estado = crearEstadoSemilla(CONFIG)
    const total = resumirConsultas(estado.consultas, CONFIG)
    expect(total).toMatchObject({ total: 3, paraEnvolver: 2, porcentajeEnvolver: 67 })
    const sumaPorFiltro = CONFIG.franjasEdad.reduce((s, f) => s + resumirConsultas(estado.consultas, CONFIG, { edad: f.id }).total, 0)
    expect(sumaPorFiltro).toBe(total.total)
    expect(Object.values(total.porEdad).reduce((a, b) => a + b, 0)).toBe(total.total)
    expect(resumirConsultas(estado.consultas, CONFIG, { edad: '9+' }).codigos).toEqual(['NAV-0003'])
  })

  it('sin datos aplicables no muestra 0% ni promedio 0', () => {
    const r = resumirConsultas(crearEstadoSemilla(CONFIG).consultas, CONFIG, { edad: '6-8' })
    expect(r.total).toBe(0)
    expect(r.porcentajeEnvolver).toBeNull()
    expect(r.promedioIntereses).toBeNull()
  })
})

describe('Máquina de estados del formulario y borrador', () => {
  it('solo permite las transiciones definidas', () => {
    expect(siguienteEtapa('editando', 'REVISAR')).toBe('revisando')
    expect(siguienteEtapa('revisando', 'VOLVER')).toBe('editando')
    expect(siguienteEtapa('revisando', 'CONFIRMAR')).toBe('guardando')
    expect(siguienteEtapa('guardando', 'FALLO_GUARDADO')).toBe('revisando')
    expect(siguienteEtapa('guardando', 'EXITO')).toBe('confirmada')
    expect(siguienteEtapa('editando', 'CONFIRMAR')).toBeNull()
    expect(siguienteEtapa('confirmada', 'CONFIRMAR')).toBeNull()
  })

  it('el borrador tiene id temporal, versión de catálogo y fecha, y no consume numeración', () => {
    const reloj = crearReloj({ fechaFija: '2026-12-28', instanteFijo: INSTANTE_FIJO })
    const b = crearBorrador({ config: CONFIG, reloj, generarId: generadorIds(), datos: {} })
    expect(b).toMatchObject({ idTemporal: 'tmp-test-001', versionCatalogo: CONFIG.versionCatalogo, actualizadoEn: INSTANTE_FIJO })
    expect(b.idTemporal).not.toMatch(/NAV/)
  })
})
