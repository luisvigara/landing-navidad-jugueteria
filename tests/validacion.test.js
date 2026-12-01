import { describe, expect, it } from 'vitest'
import { CONFIG } from '../src/config/temporada.js'
import { validarDatosConsulta } from '../src/dominio/validacion.js'
import { importeDeReferencia, precioEnEfectivo } from '../src/dominio/calculos.js'
import { datosValidos, HOY_FIJO } from './fixtures/temporadaCruzaAnio.js'

const validar = (extra) => validarDatosConsulta(datosValidos(extra), { hoy: HOY_FIJO, config: CONFIG })

describe('Validación del formulario', () => {
  it('acepta una consulta completa', () => {
    expect(validar().ok).toBe(true)
  })

  it('nombre: obligatorio, 2 a 60 caracteres (sin contar espacios de los bordes)', () => {
    expect(validar({ nombre: '' }).errores.nombre).toBeDefined()
    expect(validar({ nombre: ' A ' }).errores.nombre).toMatch(/2 y 60/)
    expect(validar({ nombre: 'Al' }).ok).toBe(true)
    expect(validar({ nombre: 'x'.repeat(60) }).ok).toBe(true)
    expect(validar({ nombre: 'x'.repeat(61) }).errores.nombre).toMatch(/2 y 60/)
  })

  it('email: obligatorio y con formato válido', () => {
    expect(validar({ email: '' }).errores.email).toBeDefined()
    expect(validar({ email: 'ana@' }).errores.email).toMatch(/formato/)
    expect(validar({ email: 'ana@correo' }).errores.email).toMatch(/formato/)
    expect(validar({ email: ' ANA@Correo.com ' }).datos.email).toBe('ana@correo.com')
  })

  it('edad y presupuesto: obligatorios y dentro de las opciones', () => {
    expect(validar({ edad: '' }).errores.edad).toBeDefined()
    expect(validar({ edad: '10-12' }).errores.edad).toBeDefined()
    expect(validar({ presupuesto: '' }).errores.presupuesto).toBeDefined()
  })

  it('intereses: opcionales, hasta 3, y avisa por qué', () => {
    expect(validar({ intereses: [] }).ok).toBe(true)
    expect(validar({ intereses: ['construir', 'pintar-crear', 'juego-roles'] }).ok).toBe(true)
    const r = validar({ intereses: ['construir', 'pintar-crear', 'juego-roles', 'juegos-mesa'] })
    expect(r.ok).toBe(false)
    expect(r.errores.intereses).toBe('Podés marcar hasta 3 intereses.')
    expect(validar({ intereses: ['volar'] }).errores.intereses).toBeDefined()
  })

  it('«Es para envolver» se conserva como booleano', () => {
    expect(validar({ envolver: true }).datos.envolver).toBe(true)
    expect(validar({ envolver: false }).datos.envolver).toBe(false)
    expect(validar({ envolver: 'si' }).errores.envolver).toBeDefined()
  })

  it('marca un mensaje por cada campo inválido', () => {
    const r = validarDatosConsulta({}, { hoy: HOY_FIJO, config: CONFIG })
    expect(Object.keys(r.errores).sort()).toEqual(['edad', 'email', 'fechaRetiro', 'nombre', 'presupuesto'])
  })
})

describe('Reglas de cálculo', () => {
  it('precio en efectivo: 15% de descuento redondeado al peso', () => {
    expect(precioEnEfectivo(25000, 15)).toBe(21250)
    expect(precioEnEfectivo(14900, 15)).toBe(12665)
  })
  it('importe de ejemplo solo cuando el presupuesto tiene tope; si no, null (nunca 0)', () => {
    expect(importeDeReferencia('hasta-25000', CONFIG)).toEqual({ tope: 25000, topeEnEfectivo: 21250, porcentajeEfectivo: 15 })
    expect(importeDeReferencia('mas-50000', CONFIG)).toBeNull()
  })
})
