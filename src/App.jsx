import { useEffect, useMemo, useRef, useState } from 'react'
import { CONFIG } from './config/temporada.js'
import { relojDeLaApp } from './config/reloj.js'
import { rangoRetiro } from './dominio/fechas.js'
import { datosVacios, validarDatosConsulta } from './dominio/validacion.js'
import { crearAdaptadorLocal } from './persistencia/adaptador.js'
import { crearServicio } from './app/servicio.js'
import { actualizarBorrador, crearBorrador, guardarBorrador, leerBorrador, siguienteEtapa } from './app/flujo.js'
import { Encabezado, FranjaPromo, GrillaRegalos, Horarios } from './ui/Secciones.jsx'
import { FormularioConsulta } from './ui/FormularioConsulta.jsx'
import { Confirmacion, Revision } from './ui/Revision.jsx'
import { PieDemo } from './ui/PieDemo.jsx'

const generarId = (prefijo) => {
  const azar = globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
  return `${prefijo}-${azar}`
}

const almacenamiento = () => {
  try {
    return window.localStorage
  } catch {
    // Almacenamiento bloqueado: el adaptador recibirá errores en cada operación.
    const fallar = () => {
      throw new Error('localStorage no disponible')
    }
    return { getItem: fallar, setItem: fallar, removeItem: fallar }
  }
}

const { claveBorrador, claveUltima, claveDatos } = CONFIG.almacenamiento

export default function App() {
  const reloj = useMemo(() => relojDeLaApp(), [])
  const storage = useMemo(() => almacenamiento(), [])
  const fallo = useRef(false)
  const servicio = useMemo(
    () => crearServicio({ adaptador: crearAdaptadorLocal({ storage, clave: claveDatos, simularFallo: () => fallo.current }), config: CONFIG, reloj, generarId }),
    [storage, reloj],
  )

  const [estado, setEstado] = useState(null)
  const [avisosInicio, setAvisosInicio] = useState([])
  const [etapa, setEtapa] = useState('editando')
  const [borrador, setBorrador] = useState(null)
  const [errores, setErrores] = useState({})
  const [avisoRevision, setAvisoRevision] = useState(null)
  const [avisoBorrador, setAvisoBorrador] = useState('')
  const [confirmadaId, setConfirmadaId] = useState(null)
  const [simularFallo, setSimularFallo] = useState(false)
  const seccionRef = useRef(null)

  const hoy = reloj.hoy()
  const rango = rangoRetiro(hoy, CONFIG.temporada)

  useEffect(() => {
    const inicio = servicio.iniciar()
    setEstado(inicio.estado)
    setAvisosInicio(inicio.avisos)

    const previo = leerBorrador(storage, claveBorrador)
    if (previo) {
      setBorrador({ ...previo, comandoId: previo.comandoId ?? null })
      setAvisoBorrador('Recuperamos el borrador que habías empezado.')
    } else {
      setBorrador(crearBorrador({ config: CONFIG, reloj, generarId, datos: datosVacios() }))
    }

    let ultima = null
    try {
      ultima = storage.getItem(claveUltima)
    } catch {
      /* sin acceso */
    }
    if (ultima && inicio.estado.consultas.some((c) => c.id === ultima) && !previo) {
      setConfirmadaId(ultima)
      setEtapa('confirmada')
    }
  }, [servicio, storage, reloj])

  const ir = (evento) => {
    setEtapa((actual) => siguienteEtapa(actual, evento) ?? actual)
  }

  const cambiarDatos = (datos) => {
    const nuevo = actualizarBorrador(borrador, datos, reloj)
    setBorrador(nuevo)
    guardarBorrador(storage, claveBorrador, nuevo)
    setAvisoBorrador('')
    // Si ya se mostró un error en un campo, se recalcula mientras la persona corrige.
    if (Object.keys(errores).length) setErrores(validarDatosConsulta(datos, { hoy, config: CONFIG }).errores)
  }

  const temporizador = useRef(null)
  useEffect(() => () => clearTimeout(temporizador.current), [])

  const enfocar = (campo) => {
    clearTimeout(temporizador.current)
    temporizador.current = setTimeout(() => {
      const el = document.getElementById(`campo-${campo}`) ?? document.querySelector(`[name="${campo}"]`)
      el?.focus()
      el?.scrollIntoView({ block: 'center', behavior: 'smooth' })
    }, 50)
  }

  const revisar = () => {
    const v = validarDatosConsulta(borrador.datos, { hoy, config: CONFIG })
    setErrores(v.errores)
    if (!v.ok) {
      enfocar(Object.keys(v.errores)[0])
      return
    }
    // Un id de comando por intento de confirmación: reintentos y doble clic usan el mismo.
    const listo = { ...borrador, datos: v.datos, comandoId: generarId('cmd') }
    setBorrador(listo)
    guardarBorrador(storage, claveBorrador, listo)
    setAvisoRevision(null)
    ir('REVISAR')
    seccionRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  // Edición dentro del resumen: el borrador cambia, así que el intento de confirmación lleva un id de comando nuevo.
  const cambiarEnRevision = (datos) => {
    if (siguienteEtapa(etapa, 'EDITAR_EN_RESUMEN') === null) return
    const nuevo = { ...actualizarBorrador(borrador, datos, reloj), comandoId: generarId('cmd') }
    setBorrador(nuevo)
    guardarBorrador(storage, claveBorrador, nuevo)
    setErrores(validarDatosConsulta(datos, { hoy, config: CONFIG }).errores)
    setAvisoRevision(null)
  }

  const confirmar = () => {
    if (etapa !== 'revisando') return
    // «Confirmar» valida antes de llamar al motor (que vuelve a validar por su cuenta).
    const v = validarDatosConsulta(borrador.datos, { hoy, config: CONFIG })
    if (!v.ok) {
      setErrores(v.errores)
      setAvisoRevision({ codigo: 'datos_invalidos', mensaje: 'Hay datos para revisar.', campos: v.errores })
      return
    }
    ir('CONFIRMAR')
    const r = servicio.ejecutar({
      tipo: 'CONFIRMAR_CONSULTA',
      comandoId: borrador.comandoId,
      borrador: { idTemporal: borrador.idTemporal, versionCatalogo: borrador.versionCatalogo, datos: borrador.datos },
    })
    if (r.ok) {
      setEstado(r.estado)
      setConfirmadaId(r.resultado.consultaId)
      guardarBorrador(storage, claveBorrador, null)
      try {
        storage.setItem(claveUltima, r.resultado.consultaId)
      } catch {
        /* no es crítico */
      }
      setEtapa('confirmada')
      return
    }
    setAvisoRevision(r.error)
    if (r.error.campos) setErrores(r.error.campos)
    setEtapa('revisando')
  }

  const nueva = () => {
    const b = crearBorrador({ config: CONFIG, reloj, generarId, datos: datosVacios() })
    setBorrador(b)
    guardarBorrador(storage, claveBorrador, b)
    try {
      storage.removeItem(claveUltima)
    } catch {
      /* no es crítico */
    }
    setConfirmadaId(null)
    setErrores({})
    setAvisoRevision(null)
    ir('NUEVA')
  }

  if (!estado || !borrador) return null
  const consultaConfirmada = estado.consultas.find((c) => c.id === confirmadaId)

  return (
    <>
      <Encabezado config={CONFIG} ciclo={rango.ciclo} />
      <FranjaPromo promo={CONFIG.promo} />
      {avisosInicio.length > 0 && (
        <div role="alert" className="mx-auto mt-4 max-w-5xl px-4">
          {avisosInicio.map((a) => <p key={a} className="rounded-xl bg-amber-100 px-3 py-2 text-sm text-amber-900">{a}</p>)}
        </div>
      )}
      <main>
        <GrillaRegalos config={CONFIG} />
        <Horarios horarios={CONFIG.horariosDiciembre} />

        <section id="consulta" ref={seccionRef} aria-labelledby="titulo-consulta" className="mx-auto max-w-2xl scroll-mt-4 px-4 py-10">
          <h2 id="titulo-consulta" className="text-2xl font-bold sm:text-3xl">Pedí ayuda con un regalo</h2>
          <p className="mt-1 text-stone-600">Te respondemos con opciones según la edad y tu presupuesto. Cada consulta recibe un código.</p>
          <div className="tarjeta mt-5 p-4 sm:p-6">
            {etapa === 'editando' && (
              <FormularioConsulta config={CONFIG} datos={borrador.datos} errores={errores} rango={rango} onCambiar={cambiarDatos} onRevisar={revisar} avisoBorrador={avisoBorrador} />
            )}
            {(etapa === 'revisando' || etapa === 'guardando') && (
              <Revision
                config={CONFIG}
                borrador={borrador}
                ciclo={rango.ciclo}
                guardando={etapa === 'guardando'}
                aviso={avisoRevision}
                onConfirmar={confirmar}
                onVolver={() => ir('VOLVER')}
                rango={rango}
                hoy={hoy}
                errores={errores}
                onCambiar={cambiarEnRevision}
                onActualizarCatalogo={() => {
                  const b = { ...borrador, versionCatalogo: CONFIG.versionCatalogo, comandoId: generarId('cmd'), actualizadoEn: reloj.ahora() }
                  setBorrador(b)
                  guardarBorrador(storage, claveBorrador, b)
                  setAvisoRevision(null)
                }}
              />
            )}
            {etapa === 'confirmada' && consultaConfirmada && <Confirmacion config={CONFIG} consulta={consultaConfirmada} onNueva={nueva} />}
          </div>
        </section>
      </main>
      <PieDemo
        config={CONFIG}
        servicio={servicio}
        estado={estado}
        hoy={hoy}
        relojFijo={reloj.fijo}
        simularFallo={simularFallo}
        onSimularFallo={(v) => {
          fallo.current = v
          setSimularFallo(v)
        }}
        onEstadoCambiado={setEstado}
        generarId={generarId}
      />
    </>
  )
}
