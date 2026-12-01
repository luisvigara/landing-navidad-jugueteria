/**
 * Adaptador de guardado sobre localStorage (o cualquier objeto con getItem/setItem/removeItem).
 * Cualquier fallo real (cuota llena, almacenamiento bloqueado, modo privado) se convierte en
 * ErrorAdaptador para que la aplicación conserve el estado anterior y el borrador.
 */
export class ErrorAdaptador extends Error {
  constructor(operacion, causa) {
    super(`No se pudo ${operacion} en el almacenamiento local${causa?.message ? `: ${causa.message}` : ''}.`)
    this.name = 'ErrorAdaptador'
    this.operacion = operacion
    this.causa = causa
  }
}

export function crearAdaptadorLocal({ storage, clave, simularFallo = () => false }) {
  return {
    clave,
    leerCrudo() {
      try {
        return storage.getItem(clave)
      } catch (e) {
        throw new ErrorAdaptador('leer', e)
      }
    },
    guardar(estado) {
      try {
        if (simularFallo()) throw new Error('fallo simulado desde el pie de la demo')
        storage.setItem(clave, JSON.stringify(estado))
      } catch (e) {
        throw new ErrorAdaptador('guardar', e)
      }
    },
    guardarCrudo(subclave, texto) {
      try {
        storage.setItem(`${clave}:${subclave}`, texto)
      } catch (e) {
        throw new ErrorAdaptador('guardar', e)
      }
    },
  }
}

/** Almacenamiento en memoria con la misma interfaz que localStorage (para pruebas). */
export function crearStorageMemoria(inicial = {}) {
  const datos = new Map(Object.entries(inicial))
  return {
    getItem: (k) => (datos.has(k) ? datos.get(k) : null),
    setItem: (k, v) => datos.set(k, String(v)),
    removeItem: (k) => datos.delete(k),
    claves: () => [...datos.keys()],
  }
}
