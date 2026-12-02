/**
 * Máquina de estados del formulario (pantalla principal → revisión → confirmación).
 *
 *   editando ──REVISAR (datos válidos)──▶ revisando ──CONFIRMAR──▶ guardando ──EXITO──▶ confirmada
 *      ▲                    EDITAR_EN_RESUMEN ⟲ │   ▲                      │                    │
 *      └────────────VOLVER─────────────────┘   └──FALLO_GUARDADO / RECHAZO─┘               │
 *      └──────────────────────────────────────NUEVA─────────────────────────────────────────┘
 */
export const TRANSICIONES = {
  editando: { REVISAR: 'revisando' },
  revisando: { VOLVER: 'editando', EDITAR_EN_RESUMEN: 'revisando', CONFIRMAR: 'guardando' },
  guardando: { EXITO: 'confirmada', FALLO_GUARDADO: 'revisando', RECHAZO: 'revisando' },
  confirmada: { NUEVA: 'editando' },
}

/** Devuelve la etapa siguiente, o null si el evento no está permitido en la etapa actual. */
export function siguienteEtapa(etapa, evento) {
  return TRANSICIONES[etapa]?.[evento] ?? null
}

/**
 * Borrador: id temporal, versión de catálogo y fecha de actualización.
 * No consume numeración NAV ni se guarda junto a las consultas confirmadas.
 */
export function crearBorrador({ config, reloj, generarId, datos }) {
  return {
    idTemporal: generarId('tmp'),
    versionCatalogo: config.versionCatalogo,
    actualizadoEn: reloj.ahora(),
    comandoId: null,
    datos,
  }
}

export function actualizarBorrador(borrador, datos, reloj) {
  return { ...borrador, datos, actualizadoEn: reloj.ahora(), comandoId: null }
}

export function leerBorrador(storage, clave) {
  try {
    const crudo = storage.getItem(clave)
    if (!crudo) return null
    const b = JSON.parse(crudo)
    return b && b.idTemporal && b.datos ? b : null
  } catch {
    return null
  }
}

export function guardarBorrador(storage, clave, borrador) {
  try {
    if (borrador) storage.setItem(clave, JSON.stringify(borrador))
    else storage.removeItem(clave)
    return true
  } catch {
    return false
  }
}
