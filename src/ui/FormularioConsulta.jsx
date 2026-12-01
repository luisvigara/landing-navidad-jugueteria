import { useState } from 'react'

function Error({ id, mensaje }) {
  if (!mensaje) return null
  return (
    <p id={id} className="error-campo" role="alert">
      {mensaje}
    </p>
  )
}

export function FormularioConsulta({ config, datos, errores, rango, onCambiar, onRevisar, avisoBorrador }) {
  const [avisoIntereses, setAvisoIntereses] = useState('')
  const set = (campo) => (e) => onCambiar({ ...datos, [campo]: e.target.value })
  const inv = (campo) => (errores[campo] ? 'campo campo-invalido' : 'campo')
  const aria = (campo) => ({ 'aria-invalid': Boolean(errores[campo]), 'aria-describedby': errores[campo] ? `error-${campo}` : undefined })

  const alternarInteres = (id) => {
    const marcado = datos.intereses.includes(id)
    if (!marcado && datos.intereses.length >= config.maxIntereses) {
      setAvisoIntereses(`Podés marcar hasta ${config.maxIntereses} intereses. Desmarcá uno para elegir otro.`)
      return
    }
    setAvisoIntereses('')
    onCambiar({ ...datos, intereses: marcado ? datos.intereses.filter((x) => x !== id) : [...datos.intereses, id] })
  }

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault()
        onRevisar()
      }}
      className="space-y-5"
    >
      {avisoBorrador && <p className="rounded-xl bg-pino/10 px-3 py-2 text-sm text-pino">{avisoBorrador}</p>}

      <div>
        <label htmlFor="campo-nombre" className="etiqueta">Tu nombre *</label>
        <input id="campo-nombre" name="nombre" type="text" autoComplete="name" maxLength={80} className={inv('nombre')} value={datos.nombre} onChange={set('nombre')} {...aria('nombre')} />
        <Error id="error-nombre" mensaje={errores.nombre} />
      </div>

      <div>
        <label htmlFor="campo-email" className="etiqueta">Email *</label>
        <input id="campo-email" name="email" type="email" inputMode="email" autoComplete="email" className={inv('email')} value={datos.email} onChange={set('email')} {...aria('email')} />
        <Error id="error-email" mensaje={errores.email} />
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="campo-edad" className="etiqueta">Edad del chico o la chica *</label>
          <select id="campo-edad" name="edad" className={inv('edad')} value={datos.edad} onChange={set('edad')} {...aria('edad')}>
            <option value="">Elegí una franja</option>
            {config.franjasEdad.map((f) => (
              <option key={f.id} value={f.id}>{f.etiqueta}</option>
            ))}
          </select>
          <Error id="error-edad" mensaje={errores.edad} />
        </div>
        <div>
          <label htmlFor="campo-presupuesto" className="etiqueta">Presupuesto *</label>
          <select id="campo-presupuesto" name="presupuesto" className={inv('presupuesto')} value={datos.presupuesto} onChange={set('presupuesto')} {...aria('presupuesto')}>
            <option value="">Elegí un rango</option>
            {config.presupuestos.map((p) => (
              <option key={p.id} value={p.id}>{p.etiqueta}</option>
            ))}
          </select>
          <Error id="error-presupuesto" mensaje={errores.presupuesto} />
        </div>
      </div>

      <fieldset aria-describedby="ayuda-intereses">
        <legend className="etiqueta">Le interesa… <span className="font-normal text-stone-500">(opcional, hasta {config.maxIntereses})</span></legend>
        <p id="ayuda-intereses" className="sr-only">Podés marcar hasta {config.maxIntereses} intereses.</p>
        <div className="mt-2 grid grid-cols-2 gap-2">
          {config.intereses.map((i) => {
            const marcado = datos.intereses.includes(i.id)
            return (
              <label key={i.id} className={`flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl border px-3 py-2 text-sm font-semibold ${marcado ? 'border-pino bg-pino/10 text-pino' : 'border-stone-300 bg-white'}`}>
                <input type="checkbox" name="intereses" className="h-4 w-4 accent-pino" checked={marcado} onChange={() => alternarInteres(i.id)} />
                {i.etiqueta}
              </label>
            )
          })}
        </div>
        <p className="mt-1 text-xs text-stone-500">{datos.intereses.length} de {config.maxIntereses} elegidos</p>
        {avisoIntereses && <p className="error-campo" role="status">{avisoIntereses}</p>}
        <Error id="error-intereses" mensaje={errores.intereses} />
      </fieldset>

      <div>
        <label htmlFor="campo-fechaRetiro" className="etiqueta">Fecha de retiro *</label>
        <input id="campo-fechaRetiro" name="fechaRetiro" type="date" min={rango.min} max={rango.max} className={inv('fechaRetiro')} value={datos.fechaRetiro} onChange={set('fechaRetiro')} {...aria('fechaRetiro')} />
        <p className="mt-1 text-xs text-stone-500">Entre el 1 de diciembre y el 5 de enero, desde hoy en adelante.</p>
        <Error id="error-fechaRetiro" mensaje={errores.fechaRetiro} />
      </div>

      <label className="flex min-h-[44px] cursor-pointer items-center gap-3 rounded-xl border border-stone-300 bg-white px-3 py-2">
        <input id="campo-envolver" type="checkbox" name="envolver" className="h-5 w-5 accent-frutilla" checked={datos.envolver} onChange={(e) => onCambiar({ ...datos, envolver: e.target.checked })} />
        <span className="font-semibold">Es para envolver 🎀</span>
      </label>

      <button type="submit" className="boton-primario w-full">Revisar mi consulta</button>
      <p className="text-xs text-stone-500">* Campos obligatorios. Todavía no se envía nada: primero vas a ver un resumen.</p>
    </form>
  )
}
