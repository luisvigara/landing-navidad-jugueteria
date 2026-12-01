import { formatearPrecio, precioEnEfectivo } from '../dominio/calculos.js'
import { formatearDiaMes } from '../dominio/fechas.js'

export function Encabezado({ config, ciclo }) {
  return (
    <header className="bg-pino text-crema">
      <div className="mx-auto max-w-5xl px-4 pb-10 pt-5 sm:pb-14">
        <div className="flex items-center justify-between gap-3">
          <p className="font-titulo text-xl font-bold leading-tight sm:text-2xl">
            {config.tienda.nombre}
            <span className="ml-2 align-middle text-xs font-normal text-crema/70">({config.tienda.aclaracion})</span>
          </p>
          <span className="hidden text-sm text-crema/80 sm:block">Centro de {config.tienda.ciudad}</span>
        </div>
        <div className="mt-8 max-w-2xl sm:mt-12">
          <p className="text-sm font-bold uppercase tracking-widest text-madera-claro">Temporada de {config.temporada.nombre}</p>
          <h1 className="mt-2 font-titulo text-3xl font-bold leading-tight text-white sm:text-5xl">
            Juguetes de madera y tela, hechos en Argentina
          </h1>
          <p className="mt-4 text-base text-crema/90 sm:text-lg">
            ¿No sabés qué regalar? Contanos la edad, el presupuesto y cuándo pasás a retirar, y te ayudamos a elegir.
            Atendemos consultas del {formatearDiaMes(ciclo.inicio)} al {formatearDiaMes(ciclo.fin)}.
          </p>
          <a href="#consulta" className="boton-primario mt-6 w-full sm:w-auto">
            Pedir ayuda con un regalo
          </a>
        </div>
      </div>
    </header>
  )
}

export function FranjaPromo({ promo }) {
  return (
    <section aria-label="Promoción de temporada" className="bg-frutilla text-white">
      <div className="mx-auto flex max-w-5xl flex-col gap-1 px-4 py-3 text-center sm:flex-row sm:items-center sm:justify-center sm:gap-3">
        <p className="text-lg font-bold">🎁 {promo.texto}</p>
        <p className="text-sm text-white/85">{promo.aclaracion}</p>
      </div>
    </section>
  )
}

export function GrillaRegalos({ config }) {
  const grupos = config.franjasEdad
    .map((f) => ({ ...f, regalos: config.regalos.filter((r) => r.edad === f.id) }))
    .filter((g) => g.regalos.length > 0)
  return (
    <section aria-labelledby="titulo-regalos" className="mx-auto max-w-5xl px-4 py-10">
      <h2 id="titulo-regalos" className="text-2xl font-bold sm:text-3xl">Ideas de regalo por edad</h2>
      <p className="mt-1 text-stone-600">Precios de ejemplo. Pagando en efectivo tenés {config.promo.porcentajeEfectivo}% de descuento.</p>
      <div className="mt-6 space-y-8">
        {grupos.map((g) => (
          <div key={g.id}>
            <h3 className="mb-3 inline-block rounded-full bg-pino/10 px-3 py-1 text-base font-bold text-pino">{g.etiqueta}</h3>
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {g.regalos.map((r) => (
                <li key={r.id} className="tarjeta flex gap-4 p-4">
                  <div aria-hidden="true" className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-madera-claro/60 text-3xl">
                    {r.icono}
                  </div>
                  <div className="min-w-0">
                    <p className="font-bold leading-snug text-stone-900">{r.nombre}</p>
                    <p className="mt-0.5 text-sm text-stone-600">Edad sugerida: {g.etiqueta}</p>
                    <p className="text-sm text-stone-600">Material: {r.material}</p>
                    <p className="mt-1 text-lg font-bold text-pino">{formatearPrecio(r.precio)}</p>
                    <p className="text-xs text-stone-500">
                      En efectivo: {formatearPrecio(precioEnEfectivo(r.precio, config.promo.porcentajeEfectivo))}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  )
}

export function Horarios({ horarios }) {
  return (
    <section aria-labelledby="titulo-horarios" className="bg-madera-claro/40">
      <div className="mx-auto max-w-5xl px-4 py-10">
        <h2 id="titulo-horarios" className="text-2xl font-bold sm:text-3xl">Horarios extendidos de diciembre</h2>
        <dl className="mt-4 grid gap-3 sm:grid-cols-2">
          {horarios.map((h) => (
            <div key={h.dias} className="tarjeta flex flex-col p-4">
              <dt className="text-sm font-bold text-stone-600">{h.dias}</dt>
              <dd className={`text-lg font-bold ${h.horario === 'Cerrado' ? 'text-frutilla' : 'text-pino'}`}>{h.horario}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-3 text-sm text-stone-600">Horarios de ejemplo.</p>
      </div>
    </section>
  )
}
