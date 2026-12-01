import { formatearPrecio, importeDeReferencia, regalosSugeridos } from '../dominio/calculos.js'
import { formatearDiaMes, formatearFechaLarga } from '../dominio/fechas.js'

const etiquetaDe = (lista, id) => lista.find((x) => x.id === id)?.etiqueta ?? id

export function Revision({ config, borrador, ciclo, guardando, aviso, onEditar, onVolver, onConfirmar, onActualizarCatalogo }) {
  const d = borrador.datos
  const importe = importeDeReferencia(d.presupuesto, config)
  const sugeridos = regalosSugeridos(d, config)

  const filas = [
    { campo: 'nombre', titulo: 'Nombre', valor: d.nombre },
    { campo: 'email', titulo: 'Email', valor: d.email },
    { campo: 'edad', titulo: 'Edad', valor: etiquetaDe(config.franjasEdad, d.edad) },
    { campo: 'presupuesto', titulo: 'Presupuesto', valor: etiquetaDe(config.presupuestos, d.presupuesto) },
    // Campo opcional: solo se muestra si aplica
    ...(d.intereses.length ? [{ campo: 'intereses', titulo: 'Intereses', valor: d.intereses.map((i) => etiquetaDe(config.intereses, i)).join(', ') }] : []),
    { campo: 'fechaRetiro', titulo: 'Retiro', valor: formatearFechaLarga(d.fechaRetiro) },
    { campo: 'envolver', titulo: 'Es para envolver', valor: d.envolver ? 'Sí, lo preparamos envuelto' : 'No' },
  ]

  return (
    <div>
      <h3 className="text-xl font-bold">Revisá tu consulta</h3>
      <p className="mt-1 text-sm text-stone-600">Podés tocar «Editar» en cualquier dato. Nada se guarda hasta que confirmes.</p>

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
          <div key={f.campo} className="flex items-start justify-between gap-3 px-3 py-2.5">
            <div className="min-w-0">
              <dt className="text-xs font-bold uppercase tracking-wide text-stone-500">{f.titulo}</dt>
              <dd className="break-words font-semibold text-stone-900">{f.valor}</dd>
            </div>
            <button type="button" className="boton-chico shrink-0" onClick={() => onEditar(f.campo)} disabled={guardando}>Editar</button>
          </div>
        ))}
      </dl>

      <div className="mt-4 space-y-2 rounded-xl bg-crema p-3 text-sm">
        <p><span className="font-bold">Temporada:</span> del {formatearDiaMes(ciclo.inicio)} al {formatearDiaMes(ciclo.fin)}.</p>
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
        <button type="button" className="boton-primario w-full sm:w-auto" onClick={onConfirmar} disabled={guardando}>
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
