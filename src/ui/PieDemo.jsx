import { useState } from 'react'
import { mostrarIndicador, resumirConsultas } from '../dominio/indicadores.js'
import { datosVigentes } from '../dominio/motor.js'
import { formatearFechaCorta } from '../dominio/fechas.js'
import { exportarRespaldo, prepararRestauracion } from '../persistencia/respaldo.js'

const etiquetaDe = (lista, id) => lista.find((x) => x.id === id)?.etiqueta ?? id

/** Pie de la demo: indicadores, consultas guardadas, corrección, exportar/restaurar y fallo simulado. Sin pantallas extra. */
export function PieDemo({ config, servicio, estado, hoy, relojFijo, simularFallo, onSimularFallo, onEstadoCambiado, generarId }) {
  const [filtroEdad, setFiltroEdad] = useState('todas')
  const [restauracion, setRestauracion] = useState(null) // { ok, estado, resumen, errores, nombre }
  const [mensaje, setMensaje] = useState(null)
  const resumen = resumirConsultas(estado.consultas, config, { edad: filtroEdad })
  const visibles = estado.consultas.filter((c) => resumen.codigos.includes(c.codigo))

  const exportar = () => {
    const copia = exportarRespaldo(estado, { ahora: new Date().toISOString(), config, filtro: { edad: filtroEdad } })
    const blob = new Blob([JSON.stringify(copia, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `consultas-navidad-${hoy}.json`
    a.click()
    URL.revokeObjectURL(url)
    const f = copia.resumenFiltrado
    const textoFiltro = filtroEdad === 'todas' ? '' : ` Filtro «${etiquetaDe(config.franjasEdad, filtroEdad)}»: ${f.total} (${f.codigos.join(', ') || 'ninguna'}).`
    setMensaje({ tipo: 'ok', texto: `Copia exportada con ${copia.resumen.total} consultas (${copia.resumen.codigos.join(', ') || 'ninguna'}).${textoFiltro}` })
  }

  const leerArchivo = async (e) => {
    const archivo = e.target.files?.[0]
    e.target.value = ''
    if (!archivo) return
    const texto = await archivo.text()
    setRestauracion({ ...prepararRestauracion(texto, config), nombre: archivo.name })
    setMensaje(null)
  }

  const confirmarRestauracion = () => {
    const r = servicio.restaurar(restauracion.estado)
    if (r.ok) {
      onEstadoCambiado(r.estado)
      setMensaje({ tipo: 'ok', texto: `Copia restaurada: ${restauracion.resumen.total} consultas.` })
      setRestauracion(null)
    } else {
      setMensaje({ tipo: 'error', texto: `${r.error.mensaje} No se restauró nada.` })
    }
  }

  return (
    <footer className="bg-pino-oscuro text-crema">
      <div className="mx-auto max-w-5xl space-y-6 px-4 py-10">
        <div>
          <h2 className="font-titulo text-xl font-bold text-white">Herramientas de la demo</h2>
          <p className="mt-1 text-sm text-crema/80">
            Las consultas se guardan en localStorage, clave <code className="rounded bg-black/30 px-1">{config.almacenamiento.claveDatos}</code>. Hoy para
            las reglas: <strong>{formatearFechaCorta(hoy)}</strong>{relojFijo ? ' (reloj fijo)' : ''}.
          </p>
        </div>

        {mensaje && (
          <p role="status" className={`rounded-xl px-3 py-2 text-sm font-semibold ${mensaje.tipo === 'ok' ? 'bg-white/10' : 'bg-frutilla text-white'}`}>{mensaje.texto}</p>
        )}

        {/* Indicadores */}
        <section aria-labelledby="titulo-indicadores" className="rounded-2xl bg-white/5 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 id="titulo-indicadores" className="font-titulo text-lg font-bold text-white">Consultas guardadas</h3>
            <label className="text-sm">
              Filtrar por edad{' '}
              <select className="ml-1 rounded-lg bg-white px-2 py-1 text-stone-900" value={filtroEdad} onChange={(e) => setFiltroEdad(e.target.value)}>
                <option value="todas">Todas</option>
                {config.franjasEdad.map((f) => <option key={f.id} value={f.id}>{f.etiqueta}</option>)}
              </select>
            </label>
          </div>
          <dl className="mt-3 grid grid-cols-3 gap-2 text-center">
            <div className="rounded-xl bg-white/10 p-2"><dt className="text-xs text-crema/70">Consultas</dt><dd className="text-xl font-bold">{resumen.total}</dd></div>
            <div className="rounded-xl bg-white/10 p-2"><dt className="text-xs text-crema/70">Para envolver</dt><dd className="text-xl font-bold">{mostrarIndicador(resumen.porcentajeEnvolver, '%')}</dd></div>
            <div className="rounded-xl bg-white/10 p-2"><dt className="text-xs text-crema/70">Intereses prom.</dt><dd className="text-xl font-bold">{mostrarIndicador(resumen.promedioIntereses)}</dd></div>
          </dl>
          {visibles.length === 0 ? (
            <p className="mt-3 text-sm text-crema/70">Sin consultas para este filtro.</p>
          ) : (
            <ul className="mt-3 divide-y divide-white/10 text-sm">
              {visibles.map((c) => {
                const d = datosVigentes(c)
                return (
                  <li key={c.id} className="py-2">
                    <p className="flex items-baseline gap-2">
                      <span className="font-mono font-bold text-white">{c.codigo}</span>
                      <span className="break-words">{d.nombre}</span>
                    </p>
                    <p className="text-crema/80">
                      {etiquetaDe(config.franjasEdad, d.edad)} · retira {formatearFechaCorta(d.fechaRetiro)}{d.envolver ? ' · para envolver 🎀' : ''}
                      <span className="ml-1 text-xs text-crema/60">· rev. {c.revision}{c.estado === 'ajustada' ? ' (ajustada)' : ''}</span>
                    </p>
                  </li>
                )
              })}
            </ul>
          )}
        </section>

        <Correccion config={config} servicio={servicio} estado={estado} onEstadoCambiado={onEstadoCambiado} generarId={generarId} />

        {/* Exportar / restaurar */}
        <section aria-labelledby="titulo-copia" className="rounded-2xl bg-white/5 p-4">
          <h3 id="titulo-copia" className="font-titulo text-lg font-bold text-white">Copia de seguridad</h3>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" className="boton-chico text-pino" onClick={exportar}>Exportar copia JSON</button>
            <label className="boton-chico cursor-pointer text-pino">
              Restaurar desde archivo…
              <input type="file" accept="application/json,.json" className="sr-only" onChange={leerArchivo} />
            </label>
          </div>
          {restauracion && (
            <div className={`mt-3 rounded-xl p-3 text-sm ${restauracion.ok ? 'bg-white/10' : 'bg-frutilla text-white'}`} role="status">
              {restauracion.ok ? (
                <>
                  <p className="font-bold">«{restauracion.nombre}» es válida{restauracion.migradoDesde === 1 ? ' (formato v1, se migra a v2)' : ''}.</p>
                  <p>
                    Trae {restauracion.resumen.total} consultas: {restauracion.resumen.codigos.join(', ') || 'ninguna'}. Reemplaza las {estado.consultas.length} actuales.
                  </p>
                  <div className="mt-2 flex gap-2">
                    <button type="button" className="boton-chico text-pino" onClick={confirmarRestauracion}>Confirmar restauración</button>
                    <button type="button" className="boton-chico text-stone-700" onClick={() => setRestauracion(null)}>Cancelar</button>
                  </div>
                </>
              ) : (
                <>
                  <p className="font-bold">«{restauracion.nombre}» no es válida. No se restauró nada.</p>
                  <ul className="mt-1 list-disc pl-5">{restauracion.errores.slice(0, 5).map((e) => <li key={e}>{e}</li>)}</ul>
                </>
              )}
            </div>
          )}
        </section>

        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" className="h-4 w-4" checked={simularFallo} onChange={(e) => onSimularFallo(e.target.checked)} />
          Simular fallo de guardado en localStorage
        </label>

        <p className="text-xs text-crema/60">
          Demo con datos de ejemplo. {config.tienda.nombre} es un nombre de prueba. Catálogo {config.versionCatalogo}.
        </p>
      </div>
    </footer>
  )
}

function Correccion({ config, servicio, estado, onEstadoCambiado, generarId }) {
  const [consultaId, setConsultaId] = useState('')
  const [fechaRetiro, setFechaRetiro] = useState('')
  const [envolver, setEnvolver] = useState('')
  const [motivo, setMotivo] = useState('')
  const [autorizadoPor, setAutorizadoPor] = useState('')
  const [revisionEsperada, setRevisionEsperada] = useState(null)
  const [resultado, setResultado] = useState(null)
  const consulta = estado.consultas.find((c) => c.id === consultaId)

  const elegir = (id) => {
    setConsultaId(id)
    const c = estado.consultas.find((x) => x.id === id)
    setRevisionEsperada(c ? c.revision : null) // la revisión sobre la que se prepara la corrección
    setFechaRetiro(c ? datosVigentes(c).fechaRetiro : '')
    setEnvolver('')
    setResultado(null)
  }

  const aplicar = (e) => {
    e.preventDefault()
    if (!consulta) return
    const cambios = {}
    if (fechaRetiro && fechaRetiro !== datosVigentes(consulta).fechaRetiro) cambios.fechaRetiro = fechaRetiro
    if (envolver !== '') cambios.envolver = envolver === 'si'
    const r = servicio.ejecutar({ tipo: 'CORREGIR_CONSULTA', comandoId: generarId('cmd'), consultaId, revisionEsperada, cambios, motivo, autorizadoPor })
    if (r.ok) {
      onEstadoCambiado(r.estado)
      setRevisionEsperada(r.resultado.revision)
      setResultado({ ok: true, texto: `Ajuste ${r.resultado.ajusteId} creado. ${r.resultado.codigo} pasa a la revisión ${r.resultado.revision}.` })
    } else {
      const campos = r.error.campos ? ` ${Object.values(r.error.campos).join(' ')}` : ''
      setResultado({ ok: false, texto: `${r.error.mensaje}${campos}` })
    }
  }

  const ajustes = consulta ? estado.ajustes.filter((a) => a.consultaId === consulta.id) : []

  return (
    <section aria-labelledby="titulo-correccion" className="rounded-2xl bg-white/5 p-4">
      <h3 id="titulo-correccion" className="font-titulo text-lg font-bold text-white">Corrección autorizada</h3>
      <p className="mt-1 text-xs text-crema/70">Crea un ajuste vinculado; la consulta original y su historial no se reescriben.</p>
      <form onSubmit={aplicar} className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
        <label className="sm:col-span-2">
          Consulta
          <select className="mt-1 block w-full rounded-lg bg-white px-2 py-2 text-stone-900" value={consultaId} onChange={(e) => elegir(e.target.value)}>
            <option value="">Elegí una consulta</option>
            {estado.consultas.map((c) => <option key={c.id} value={c.id}>{c.codigo} · {datosVigentes(c).nombre} (rev. {c.revision})</option>)}
          </select>
        </label>
        {consulta && (
          <>
            <label>
              Nueva fecha de retiro
              <input type="date" className="mt-1 block w-full rounded-lg bg-white px-2 py-2 text-stone-900" value={fechaRetiro} onChange={(e) => setFechaRetiro(e.target.value)} />
            </label>
            <label>
              Es para envolver
              <select className="mt-1 block w-full rounded-lg bg-white px-2 py-2 text-stone-900" value={envolver} onChange={(e) => setEnvolver(e.target.value)}>
                <option value="">Sin cambios ({datosVigentes(consulta).envolver ? 'sí' : 'no'})</option>
                <option value="si">Sí</option>
                <option value="no">No</option>
              </select>
            </label>
            <label>
              Motivo
              <input className="mt-1 block w-full rounded-lg bg-white px-2 py-2 text-stone-900" value={motivo} onChange={(e) => setMotivo(e.target.value)} />
            </label>
            <label>
              Autorizado por
              <input className="mt-1 block w-full rounded-lg bg-white px-2 py-2 text-stone-900" value={autorizadoPor} onChange={(e) => setAutorizadoPor(e.target.value)} />
            </label>
            <p className="text-xs text-crema/70 sm:col-span-2">
              Preparada sobre la revisión {revisionEsperada}. Revisión guardada: {consulta.revision}.{' '}
              <button type="button" className="underline" onClick={() => setRevisionEsperada((n) => Math.max(1, (n ?? 1) - 1))}>Simular revisión vieja</button>
            </p>
            <button type="submit" className="boton-chico justify-center text-pino sm:col-span-2">Aplicar corrección</button>
          </>
        )}
      </form>
      {resultado && <p role="status" className={`mt-3 rounded-xl px-3 py-2 text-sm ${resultado.ok ? 'bg-white/10' : 'bg-frutilla text-white'}`}>{resultado.texto}</p>}
      {ajustes.length > 0 && (
        <ul className="mt-3 space-y-1 text-xs text-crema/80">
          {ajustes.map((a) => (
            <li key={a.id}>
              {a.id}: rev. {a.revisionBase}→{a.revisionResultante} ·{' '}
              {Object.entries(a.cambios).map(([k, v]) => `${k}: ${String(v.antes)} → ${String(v.despues)}`).join('; ')} · {a.autorizadoPor}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
