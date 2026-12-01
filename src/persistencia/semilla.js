/**
 * DATOS SINTÉTICOS que se cargan la primera vez que se abre la app (cuando la clave de
 * localStorage está vacía). Son tres consultas de ejemplo: NAV-0001 a NAV-0003, así la
 * próxima consulta real recibe NAV-0004.
 *
 * Para reemplazarlos: editá este arreglo (o dejalo vacío para arrancar en NAV-0001) y
 * borrá la clave `jugueteria-navidad:datos` en localStorage para que se vuelvan a sembrar.
 */
import { importeDeReferencia } from '../dominio/calculos.js'
import { SCHEMA_VERSION } from '../dominio/motor.js'

export const CONSULTAS_DE_EJEMPLO = [
  {
    id: 'cons-ejemplo-0001',
    codigo: 'NAV-0001',
    creadaEn: '2026-12-01T13:05:00.000Z',
    datos: { nombre: 'Mariela Quintana', email: 'mariela.quintana@ejemplo.com', edad: '3-5', presupuesto: '25000-50000', intereses: ['construir', 'juego-roles'], fechaRetiro: '2026-12-14', envolver: true },
  },
  {
    id: 'cons-ejemplo-0002',
    codigo: 'NAV-0002',
    creadaEn: '2026-12-01T15:40:00.000Z',
    datos: { nombre: 'Jorge Painemil', email: 'jorge.painemil@ejemplo.com', edad: '0-2', presupuesto: 'hasta-25000', intereses: [], fechaRetiro: '2026-12-20', envolver: false },
  },
  {
    id: 'cons-ejemplo-0003',
    codigo: 'NAV-0003',
    creadaEn: '2026-12-01T19:10:00.000Z',
    datos: { nombre: 'Lucía Fernández', email: 'lucia.fernandez@ejemplo.com', edad: '9+', presupuesto: 'mas-50000', intereses: ['juegos-mesa', 'construir', 'pintar-crear'], fechaRetiro: '2027-01-05', envolver: true },
  },
]

export function crearEstadoSemilla(config) {
  const consultas = CONSULTAS_DE_EJEMPLO.map((c) => {
    const numero = Number(c.codigo.slice(4))
    return {
      id: c.id,
      codigo: c.codigo,
      numero,
      estado: 'confirmada',
      revision: 1,
      versionCatalogo: config.versionCatalogo,
      borradorId: `tmp-ejemplo-${numero}`,
      creadaEn: c.creadaEn,
      datos: c.datos,
      importeReferencia: importeDeReferencia(c.datos.presupuesto, config),
      historial: [{ revision: 1, tipo: 'confirmacion', en: c.creadaEn, comandoId: `cmd-ejemplo-${numero}`, valores: c.datos }],
    }
  })
  return {
    schemaVersion: SCHEMA_VERSION,
    versionCatalogo: config.versionCatalogo,
    secuencia: consultas.reduce((m, c) => Math.max(m, c.numero), 0),
    consultas,
    ajustes: [],
    comandos: {},
  }
}
