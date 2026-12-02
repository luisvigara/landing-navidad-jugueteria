// @vitest-environment jsdom
/**
 * Pruebas de interfaz de los criterios de aceptación, con la app completa (React + localStorage de jsdom).
 * Reloj fijo: ?hoy=2026-12-28 en la URL, igual que en la previsualización.
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from '../src/App.jsx'
import { CONFIG } from '../src/config/temporada.js'

const CLAVE = CONFIG.almacenamiento.claveDatos

beforeEach(() => {
  localStorage.clear()
  window.history.replaceState({}, '', '/?hoy=2026-12-28')
  Element.prototype.scrollIntoView = () => {}
})
afterEach(cleanup)

const guardadas = () => JSON.parse(localStorage.getItem(CLAVE)).consultas
const consulta = () => document.getElementById('consulta')

async function completarFormulario(user, extra = {}) {
  const d = { nombre: 'Carla Sosa', email: 'carla@correo.com', edad: '6-8', presupuesto: '25000-50000', fecha: '2027-01-05', ...extra }
  await user.clear(screen.getByLabelText(/Tu nombre/))
  await user.type(screen.getByLabelText(/Tu nombre/), d.nombre)
  await user.clear(screen.getByLabelText(/^Email/))
  await user.type(screen.getByLabelText(/^Email/), d.email)
  await user.selectOptions(screen.getByLabelText(/Edad del chico/), d.edad)
  await user.selectOptions(screen.getByLabelText(/^Presupuesto/), d.presupuesto)
  fireEvent.change(screen.getByLabelText(/Fecha de retiro/), { target: { value: d.fecha } })
}

describe('Pantalla principal', () => {
  it('muestra las secciones en el orden pedido y las 3 consultas de ejemplo guardadas', () => {
    render(<App />)
    const texto = document.body.textContent
    const orden = ['Juguetería El Trompo', 'Pedir ayuda con un regalo', '15% de descuento pagando en efectivo', 'Ideas de regalo por edad', 'Horarios extendidos de diciembre', 'Tu nombre']
    const posiciones = orden.map((t) => texto.indexOf(t))
    expect(posiciones.every((p) => p >= 0)).toBe(true)
    expect([...posiciones].sort((a, b) => a - b)).toEqual(posiciones)
    expect(screen.getByRole('link', { name: 'Pedir ayuda con un regalo' })).toHaveProperty('hash', '#consulta')
    expect(screen.getAllByRole('listitem').filter((li) => /En efectivo/.test(li.textContent))).toHaveLength(6)
    expect(guardadas().map((c) => c.codigo)).toEqual(['NAV-0001', 'NAV-0002', 'NAV-0003'])
    for (const c of ['NAV-0001', 'NAV-0002', 'NAV-0003']) expect(screen.getByText(c)).toBeTruthy()
  })
})

describe('Estados y errores del formulario', () => {
  it('muestra un mensaje debajo de cada campo obligatorio inválido', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('button', { name: 'Revisar mi consulta' }))
    for (const id of ['nombre', 'email', 'edad', 'presupuesto', 'fechaRetiro']) {
      expect(document.getElementById(`error-${id}`)?.textContent).toBeTruthy()
      expect(document.getElementById(`campo-${id}`).getAttribute('aria-invalid')).toBe('true')
    }
  })

  it('no deja marcar más de 3 intereses y avisa por qué', async () => {
    const user = userEvent.setup()
    render(<App />)
    for (const t of ['Construir', 'Pintar y crear', 'Juego de roles', 'Juegos de mesa']) await user.click(screen.getByLabelText(t))
    expect(document.querySelectorAll('input[name=intereses]:checked')).toHaveLength(3)
    expect(screen.getByLabelText('Juegos de mesa').checked).toBe(false)
    expect(screen.getByText(/Podés marcar hasta 3 intereses. Desmarcá uno/)).toBeTruthy()
  })

  it('rechaza fechas fuera del 1/12 al 5/1 y anteriores a hoy (28/12/2026)', async () => {
    const user = userEvent.setup()
    render(<App />)
    await completarFormulario(user, { fecha: '2026-12-20' })
    await user.click(screen.getByRole('button', { name: 'Revisar mi consulta' }))
    expect(document.getElementById('error-fechaRetiro').textContent).toMatch(/ya pasó/)
    fireEvent.change(screen.getByLabelText(/Fecha de retiro/), { target: { value: '2027-01-06' } })
    expect(document.getElementById('error-fechaRetiro').textContent).toMatch(/1 de diciembre de 2026 y el 5 de enero de 2027/)
    fireEvent.change(screen.getByLabelText(/Fecha de retiro/), { target: { value: '2027-01-05' } })
    expect(document.getElementById('error-fechaRetiro')).toBeNull()
  })
})

describe('Revisión, confirmación y recarga', () => {
  it('edita en el resumen, Volver conserva el borrador, confirma NAV-0004 con envolver y sigue al recargar', async () => {
    const user = userEvent.setup()
    const { unmount } = render(<App />)
    await completarFormulario(user)
    await user.click(screen.getByLabelText(/Es para envolver/))
    await user.click(screen.getByRole('button', { name: 'Revisar mi consulta' }))

    // Resumen editable en el mismo lugar
    expect(screen.getByText('Revisá tu consulta')).toBeTruthy()
    expect(screen.getByText(/Importe de ejemplo/).closest('p').textContent).toMatch(/\$ 50\.000.*\$ 42\.500/)
    const borrador = JSON.parse(localStorage.getItem(CONFIG.almacenamiento.claveBorrador))
    expect(borrador).toMatchObject({ versionCatalogo: CONFIG.versionCatalogo })
    expect(borrador.idTemporal).toMatch(/^tmp-/)
    expect(guardadas()).toHaveLength(3) // el borrador no consume numeración

    await user.click(screen.getByRole('button', { name: 'Editar email' }))
    await user.clear(screen.getByLabelText('Email'))
    await user.type(screen.getByLabelText('Email'), 'carla@')
    await user.click(screen.getByRole('button', { name: 'Aplicar' }))
    expect(within(consulta()).getByRole('alert').textContent).toMatch(/formato/)
    await user.clear(screen.getByLabelText('Email'))
    await user.type(screen.getByLabelText('Email'), 'carla.sosa@correo.com')
    await user.click(screen.getByRole('button', { name: 'Aplicar' }))
    expect(screen.getByText('carla.sosa@correo.com')).toBeTruthy()
    expect(screen.queryByText('Revisar mi consulta')).toBeNull() // sigue en la revisión

    await user.click(screen.getByRole('button', { name: 'Volver' }))
    expect(screen.getByLabelText(/Tu nombre/).value).toBe('Carla Sosa')
    expect(screen.getByLabelText(/^Email/).value).toBe('carla.sosa@correo.com')
    expect(screen.getByLabelText(/Es para envolver/).checked).toBe(true)

    await user.click(screen.getByRole('button', { name: 'Revisar mi consulta' }))
    await user.click(screen.getByRole('button', { name: 'Confirmar consulta' }))
    expect(screen.getByText('¡Recibimos tu consulta!')).toBeTruthy()
    expect(within(consulta()).getByText('NAV-0004')).toBeTruthy()
    expect(within(consulta()).getByText('Sí 🎀')).toBeTruthy()
    expect(guardadas().at(-1)).toMatchObject({ codigo: 'NAV-0004', datos: { envolver: true, email: 'carla.sosa@correo.com' } })

    unmount() // recarga
    render(<App />)
    expect(within(consulta()).getByText('NAV-0004')).toBeTruthy()
    expect(guardadas()).toHaveLength(4)
  })

  it('si falla el guardado avisa sin perder lo escrito y el reintento guarda una sola vez', async () => {
    const user = userEvent.setup()
    render(<App />)
    await completarFormulario(user)
    await user.click(screen.getByLabelText(/Simular fallo de guardado/))
    await user.click(screen.getByRole('button', { name: 'Revisar mi consulta' }))
    await user.click(screen.getByRole('button', { name: 'Confirmar consulta' }))
    expect(within(consulta()).getByRole('alert').textContent).toMatch(/No se pudo guardar.*no se perdió/)
    expect(screen.getByText('Carla Sosa')).toBeTruthy()
    expect(JSON.parse(localStorage.getItem(CONFIG.almacenamiento.claveBorrador)).datos.nombre).toBe('Carla Sosa')
    expect(guardadas()).toHaveLength(3)

    await user.click(screen.getByLabelText(/Simular fallo de guardado/))
    await user.click(screen.getByRole('button', { name: 'Confirmar consulta' }))
    expect(within(consulta()).getByText('NAV-0004')).toBeTruthy()
    expect(guardadas()).toHaveLength(4)
  })
})

describe('Indicadores del pie', () => {
  it('con un filtro sin datos muestra «Sin datos», nunca 0% ni promedio 0', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.selectOptions(screen.getByLabelText(/Filtrar por edad/), '6-8')
    const panel = document.getElementById('titulo-indicadores').closest('section')
    expect(within(panel).getAllByText('Sin datos')).toHaveLength(2)
    expect(panel.textContent).not.toMatch(/\b0%/)
    await user.selectOptions(screen.getByLabelText(/Filtrar por edad/), 'todas')
    expect(panel.textContent).toMatch(/67%/)
  })
})
