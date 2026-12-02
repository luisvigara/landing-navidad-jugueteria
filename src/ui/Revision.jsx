import { useEffect, useRef, useState } from 'react'
import { validarDatosConsulta } from '../dominio/validacion.js'
import { formatearPrecio, importeDeReferencia, regalosSugeridos } from '../dominio/calculos.js'
import { formatearDiaMes, formatearFechaLarga } from '../dominio/fechas.js'

const etiquetaDe = (lista, id) => lista.find((x) => x.id === id)?.etiqueta ?? id

/** Control de edición para un campo, usado dentro del propio resumen. */
function ControlCampo({ campo, config, valor, rango, onCambio, onAviso }) {
  const id = `rev-campo-${campo}`
  const clase = 'campo mt-0'
  if (campo === 'nombre') return <input id={id} aria-label="Nombre" className={clase} type="text" autoComplete="name" value={valor} onChange={(e) => onCambio(e.target.value)} />
  if (campo === 'email') return <input id={id} aria-label="Email" className={clase} type="email" inputMode="email" value={valor} onChange={(e) => onCambio(e.target.value)} />
  if (campo === 'edad' || campo === 'presupuesto') {
    const lista = campo === 'edad' ? config.franjasEdad : config.presupuestos
    return (
      <select id={id} aria-label={campo === 'edad' ? 'Edad' : 'Presupuesto'} className={clase} value={valor} onChange={(e) => onCambio(e.target.value)}>
        {lista.map((x) => <option key={x.id} value={x.id}>{x.etiqueta}</option>)}
      </select>
    )
  }
  if (campo === 'fechaRetiro') return <input id={id} aria-label="Fecha de retiro" className={clase} type="date" min={rango.min} max={rango.max} value={valor} onChange={(e) => onCambio(e.target.value)} />
  if (campo === 'intereses') {
    return (
      <div className="grid grid-cols-2 gap-2" role="group" aria-label="Intereses">
        {config.intereses.map((i) => {
          const marcado = valor.includes(i.id)
          return (
            <label key={i.id} className={`flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl border px-2 py-1.5 text-sm font-semibold ${marcado ? 'border-pino bg-pino/10 text-pino' : 'border-stone-300 bg-white'}`}>
              <input
                type="checkbox"
                className="h-4 w-4 accent-pino"
                checked={marcado}
                onChange={() => {
                  if (!marcado && valor.length >= config.maxIntereses) {
                    onAviso(`Podés marcar hasta ${config.maxIntereses} intereses. Desmarcá uno para elegir otro.`)
                    return
                  }
                  onAviso('')
                  onCambio(marcado ? valor.filter((x) => x !== i.id) : [...valor, i.id])
                }}
              />
              {i.etiqueta}
            </label>
          )
        })}
      </div>
    )
  }
  return null
}

/**
 * Revisión del envío: resumen editable en el mismo lugar. Cada dato se edita en su fila;
 * «Aplicar» valida ese campo y actualiza el borrador. Nada se guarda como consulta hasta «Confirmar».
 */
export function Revision({ config, borrador, ciclo, rango, hoy, errores = {}, guardando, aviso, onCambiar, onVolver, onConfirmar, onActualizarCatalogo }) {
  const d = borrador.datos
  const importe = importeDeReferencia(d.presupuesto, config)
  const sugeridos = regalosSugeridos(d, config)
  const [editando, setEditando] = useState(null)
  const [valor, setValor] = useState(null)
  const [errorCampo, setErrorCampo] = useState('')
  const [avisoCampo, setAvisoCampo] = useState('')

  const temporizador = useRef(null)
  useEffect(() => () => clearTimeout(temporizador.current), [])

  const abrir = (campo) => {
    setEditando(campo)
    setValor(d[campo])
    setErrorCampo('')
    setAvisoCampo('')
    clearTimeout(temporizador.current)
    temporizador.current = setTimeout(() => document.getElementById(`rev-campo-${campo}`)?.focus(), 30)
  }
  const aplicar = () => {
    const datos = { ...d, [editando]: valor }
    const v = validarDatosConsulta(datos, { hoy, config })
    if (v.errores[editando]) {
      setErrorCampo(v.errores[editando])
      return
    }
    onCambiar(v.datos)
    setEditando(null)
  }

  const filas = [
    { campo: 'nombre', titulo: 'Nombre', valor: d.nombre },
    { campo: 'email', titulo: 'Email', valor: d.email },
    { campo: 'edad', titulo: 'Edad', valor: etiquetaDe(config.franjasEdad, d.edad) },
    { campo: 'presupuesto', titulo: 'Presupuesto', valor: etiquetaDe(config.presupuestos, d.presupuesto) },
    { campo: 'intereses', titulo: 'Intereses', valor: d.intereses.length ? d.intereses.map((i) => etiquetaDe(config.intereses, i)).join(', ') : 'Sin elegir (opcional)' },
    { campo: 'fechaRetiro', titulo: 'Retiro', valor: formatearFechaLarga(d.fechaRetiro) },
  ]

  return (
    <div>
      <h3 className="text-xl font-bold">Revisá tu consulta</h3>
      <p className="mt-1 text-sm text-stone-600">Podés corregir cualquier dato acá mismo con «Editar». Nada se guarda hasta que confirmes.</p>

      {aviso && (
        <div role="alert" className="mt-4 rounded-xl border-2 border-frutilla bg-frutilla/5 p-3 text-sm font-semibold text-frutilla">
          <p>{aviso.mensaje}</p>
          {aviso.campos && (
            <ul className="mt-1 list-disc pl-5 font-normal">
              {Object.values(aviso.campos).map((m) => <li key={m}>{m}</li>)}
            </ul>
          )}
          {aviso.codigo === 'catalogo_desactualizado' && (
            <button type="button" className="boton-chico mt-2 text-pino" onClick={onActualizarCatalogo}>Actualizar al catálogo vigente</button>
          )}
        </div>
      )}

      <dl className="mt-4 divide-y divide-stone-200 rounded-xl ring-1 ring-stone-200">
        {filas.map((f) => (
          <div key={f.campo} className="px-3 py-2.5" data-fila={f.campo}>
            {editando === f.campo ? (
              <div>
                <dt className="mb-1 text-xs font-bold uppercase tracking-wide text-stone-500">{f.titulo}</dt>
                <dd>
                  <ControlCampo campo={f.campo} config={config} valor={valor} rango={rango} onCambio={setValor} onAviso={setAvisoCampo} />
                  {avisoCampo && <p className="error-campo" role="status">{avisoCampo}</p>}
                  {errorCampo && <p className="error-campo" role="alert">{errorCampo}</p>}
                  <div className="mt-2 flex gap-2">
                    <button type="button" className="boton-chico bg-pino text-white ring-pino hover:bg-pino-claro" onClick={aplicar}>Aplicar</button>
                    <button type="button" className="boton-chico" onClick={() => setEditando(null)}>Cancelar</button>
                  </div>
                </dd>
              </div>
            ) : (
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <dt className="text-xs font-bold uppercase tracking-wide text-stone-500">{f.titulo}</dt>
                  <dd className="break-words font-semibold text-stone-900">{f.valor}</dd>
                  {errores[f.campo] && <dd className="error-campo">{errores[f.campo]}</dd>}
                </div>
                <button type="button" className="boton-chico shrink-0" onClick={() => abrir(f.campo)} disabled={guardando || editando !== null} aria-label={`Editar ${f.titulo.toLowerCase()}`}>
                  Editar
                </button>
              </div>
            )}
          </div>
        ))}
        <div className="px-3 py-2.5">
          <label className="flex min-h-[44px] cursor-pointer items-center justify-between gap-3">
            <span>
              <span className="block text-xs font-bold uppercase tracking-wide text-stone-500">Es para envolver</span>
              <span className="block font-semibold text-stone-900">{d.envolver ? 'Sí, lo preparamos envuelto 🎀' : 'No'}</span>
            </span>
            <input type="checkbox" aria-label="Es para envolver" className="h-5 w-5 accent-frutilla" checked={d.envolver} disabled={guardando || editando !== null} onChange={(e) => onCambiar({ ...d, envolver: e.target.checked })} />
          </label>
        </div>
      </dl>

      <div className="mt-4 space-y-2 rounded-xl bg-crema p-3 text-sm">
        <p><span className="font-bold">Temporada:</span> del {formatearDiaMes(ciclo.inicio)} al {formatearDiaMes(ciclo.fin)}.</p>
        <p><span className="font-bold">Retiro:</span> {formatearFechaLarga(d.fechaRetiro)}.</p>
        {importe && (
          <p>
            <span className="font-bold">Importe de ejemplo:</span> hasta {formatearPrecio(importe.tope)}; pagando en efectivo hasta{' '}
            {formatearPrecio(importe.topeEnEfectivo)} ({importe.porcentajeEfectivo}% menos).
          </p>
        )}
        {sugeridos.length > 0 && (
          <p><span className="font-bold">Para ir mirando:</span> {sugeridos.map((r) => `${r.nombre} (${formatearPrecio(r.precio)})`).join(' · ')}</p>
        )}
      </div>

      <details className="mt-3 text-xs text-stone-500">
        <summary className="cursor-pointer">Datos técnicos del borrador</summary>
        <p className="mt-1">Id temporal: <code>{borrador.idTemporal}</code></p>
        <p>Versión de catálogo: <code>{borrador.versionCatalogo}</code></p>
        <p>Actualizado: <code>{borrador.actualizadoEn}</code></p>
        <p>Id de comando: <code>{borrador.comandoId ?? '—'}</code></p>
      </details>

      <div className="mt-5 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <button type="button" className="boton-secundario w-full sm:w-auto" onClick={onVolver} disabled={guardando}>Volver</button>
        <button type="button" className="boton-primario w-full sm:w-auto" onClick={onConfirmar} disabled={guardando || editando !== null}>
          {guardando ? 'Guardando…' : 'Confirmar consulta'}
        </button>
      </div>
    </div>
  )
}

export function Confirmacion({ config, consulta, onNueva }) {
  const d = consulta.historial[consulta.historial.length - 1].valores
  return (
    <div className="text-center" role="status">
      <p className="text-5xl" aria-hidden="true">🎄</p>
      <h3 className="mt-2 text-2xl font-bold">¡Recibimos tu consulta!</h3>
      <p className="mt-2 text-stone-600">Tu código de consulta es</p>
      <p className="mt-1 inline-block rounded-xl bg-pino px-4 py-2 font-mono text-3xl font-bold tracking-wider text-white">{consulta.codigo}</p>
      <dl className="mx-auto mt-5 max-w-sm space-y-1 text-left text-sm">
        <div className="flex justify-between gap-3"><dt className="text-stone-500">Retiro</dt><dd className="text-right font-semibold">{formatearFechaLarga(d.fechaRetiro)}</dd></div>
        <div className="flex justify-between gap-3"><dt className="text-stone-500">Edad</dt><dd className="font-semibold">{etiquetaDe(config.franjasEdad, d.edad)}</dd></div>
        <div className="flex justify-between gap-3"><dt className="text-stone-500">Presupuesto</dt><dd className="font-semibold">{etiquetaDe(config.presupuestos, d.presupuesto)}</dd></div>
        <div className="flex justify-between gap-3"><dt className="text-stone-500">Es para envolver</dt><dd className="font-semibold">{d.envolver ? 'Sí 🎀' : 'No'}</dd></div>
      </dl>
      <p className="mt-4 text-sm text-stone-600">Te escribimos a <strong>{d.email}</strong>. Guardá el código para cuando pases por el local.</p>
      <button type="button" className="boton-secundario mt-5" onClick={onNueva}>Hacer otra consulta</button>
    </div>
  )
}
