/** Reglas de cálculo. Unidades: pesos argentinos (ARS) enteros, sin centavos. */

export function formatearPrecio(pesos) {
  if (pesos === null || pesos === undefined || Number.isNaN(pesos)) return '—'
  return `$ ${Math.round(pesos).toLocaleString('es-AR')}`
}

/** Precio pagando en efectivo: se aplica el % de la promo y se redondea al peso. */
export function precioEnEfectivo(pesos, porcentaje) {
  return Math.round((pesos * (100 - porcentaje)) / 100)
}

/**
 * Importe de ejemplo para la revisión: solo aplica cuando el presupuesto elegido tiene tope.
 * Para «Más de $ 50.000» no hay importe aplicable y se devuelve null (nunca 0).
 */
export function importeDeReferencia(presupuestoId, config) {
  const p = config.presupuestos.find((x) => x.id === presupuestoId)
  if (!p || p.tope === null) return null
  return {
    tope: p.tope,
    topeEnEfectivo: precioEnEfectivo(p.tope, config.promo.porcentajeEfectivo),
    porcentajeEfectivo: config.promo.porcentajeEfectivo,
  }
}

/** Regalos del catálogo que entran en la franja de edad y el presupuesto elegidos. */
export function regalosSugeridos(datos, config) {
  const p = config.presupuestos.find((x) => x.id === datos.presupuesto)
  const minimo = p?.id === 'mas-50000' ? 50000 : p?.id === '25000-50000' ? 25000 : 0
  return config.regalos.filter(
    (r) => r.edad === datos.edad && (!p || (r.precio >= minimo && (p.tope === null || r.precio <= p.tope))),
  )
}
