import { datosVigentes } from './motor.js'

/**
 * Resumen de consultas con filtro por franja de edad.
 * Regla: si no hay consultas aplicables, los indicadores valen null ("Sin datos"), nunca 0% ni promedio 0.
 */
export function resumirConsultas(consultas, config, filtro = { edad: 'todas' }) {
  const aplicables = consultas.filter((c) => filtro.edad === 'todas' || datosVigentes(c).edad === filtro.edad)
  const total = aplicables.length
  const paraEnvolver = aplicables.filter((c) => datosVigentes(c).envolver).length
  const totalIntereses = aplicables.reduce((s, c) => s + datosVigentes(c).intereses.length, 0)

  const porEdad = Object.fromEntries(config.franjasEdad.map((f) => [f.id, 0]))
  const porPresupuesto = Object.fromEntries(config.presupuestos.map((p) => [p.id, 0]))
  for (const c of aplicables) {
    const d = datosVigentes(c)
    if (d.edad in porEdad) porEdad[d.edad] += 1
    if (d.presupuesto in porPresupuesto) porPresupuesto[d.presupuesto] += 1
  }

  return {
    filtro: { ...filtro },
    total,
    codigos: aplicables.map((c) => c.codigo),
    paraEnvolver: total ? paraEnvolver : null,
    porcentajeEnvolver: total ? Math.round((paraEnvolver / total) * 100) : null,
    promedioIntereses: total ? Math.round((totalIntereses / total) * 10) / 10 : null,
    porEdad,
    porPresupuesto,
  }
}

export const mostrarIndicador = (valor, sufijo = '') => (valor === null || valor === undefined ? 'Sin datos' : `${valor}${sufijo}`)
