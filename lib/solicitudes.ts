/* El flujo de créditos y seguros: en qué va, a quién le toca y su historial. */
import {
  ofertas,
  reemplazar,
  solicitudes,
  type Oferta,
  type Solicitud,
} from "@/lib/casos"

export const ESTADOS_SOLICITUD = {
  seguro: {
    Incompleta: "info",
    Cotizando: "brand",
    Pendiente: "info",
    Activa: "success",
    Cerrada: "secondary",
  },
  credito: {
    Revisión: "brand",
    Correcciones: "info",
    Opciones: "info",
    Aprobada: "success",
    Desembolsada: "success",
    Rechazada: "secondary",
    Cerrada: "secondary",
  },
} as const

export function estadoSolicitud(s: Solicitud) {
  const texto = s.cierre
    ? s.cierre.estado
    : s.clase === "seguro"
      ? s.poliza
        ? "Activa"
        : s.falta
          ? "Incompleta"
          : s.etapa === 2
            ? "Pendiente"
            : "Cotizando"
      : s.desembolsada
        ? "Desembolsada"
        : s.falta
          ? "Correcciones"
          : (["Revisión", "Revisión", "Opciones", "Aprobada"] as const)[s.etapa]
  const variantes: Record<string, "brand" | "info" | "success" | "secondary"> =
    ESTADOS_SOLICITUD[s.clase]
  return { texto, variante: variantes[texto] }
}

export const nombreSolicitud = (s: Solicitud) =>
  s.clase === "seguro"
    ? `Seguro de ${s.producto.toLowerCase()}`
    : `Crédito · ${s.producto}`

/** Las entidades que aprobaron: son las opciones del cliente. */
export const aprobadas = (s: Solicitud) =>
  (s.entidades ?? []).filter((e) => e.estado === "Aprobó")

/** Quién tiene el siguiente paso. */
export function turnoSolicitud(s: Solicitud) {
  const equipo = (texto: string) => ({ serrano: true, texto })
  const espera = (texto: string) => ({ serrano: false, texto })
  if (s.cierre) return espera("Solicitud cerrada")
  if (s.falta)
    return s.falta.respondida
      ? equipo("Falta revisar lo que envió el cliente")
      : espera("El cliente debe completar lo que se le pidió")
  if (s.clase === "seguro") {
    if (s.poliza) return espera("Póliza activa")
    if (s.etapa === 0) return equipo("Falta revisar los datos")
    if (s.etapa === 1)
      return equipo(
        s.opciones?.length
          ? "Falta enviar las opciones al cliente"
          : "Falta cotizar con las aseguradoras"
      )
    if (s.elegida === undefined) return espera("El cliente elige una opción")
    if (!s.confirmada) return equipo("Falta confirmar la opción elegida")
    return s.pagado
      ? equipo("Falta verificar el pago y cargar la póliza")
      : espera("El cliente debe pagar")
  }
  if (s.rechazo) return equipo("Un documento fue rechazado 2 veces")
  if (s.etapa === 0) return equipo("Falta empezar la gestión")
  if (s.etapa === 1) {
    if (!s.entidades?.length) return equipo("Falta consultar las entidades")
    const faltan = s.entidades.filter((e) => e.estado === "Esperando").length
    if (faltan)
      return equipo(
        `${faltan === 1 ? "Falta 1 respuesta" : `Faltan ${faltan} respuestas`} de ${s.entidades.length} entidades`
      )
    return equipo(
      aprobadas(s).length
        ? "Falta enviar las opciones al cliente"
        : "Ninguna entidad aprobó"
    )
  }
  if (s.etapa === 2) return espera("El cliente elige una opción")
  if (s.desembolsada) return espera("Crédito desembolsado")
  return s.aceptada
    ? espera("El desembolso llega con el cierre de la compra")
    : espera("El cliente debe aceptar las condiciones")
}

type Anotacion = {
  accion: string
  campo?: string
  antes?: string
  despues?: string
  motivo?: string
}

export function guardarSolicitud(
  s: Solicitud,
  cambio: Partial<Solicitud>,
  quien: string,
  { accion, ...dato }: Anotacion
) {
  return reemplazar(solicitudes, {
    ...s,
    ...cambio,
    historial: [
      ...(s.historial ?? []),
      { fecha: new Date().toISOString(), quien, texto: accion, ...dato },
    ],
  })
}

/** La compra que se paga con este crédito. */
export const compraDe = (s: Solicitud, lista: Oferta[] = ofertas.leer()) =>
  lista.find(
    (o) =>
      o.comprador === s.cliente &&
      o.inmueble === s.inmueble &&
      (!o.cierre || o.cierre === "Vendida")
  )

/** Al confirmar el desembolso en el cierre, el crédito queda terminado. */
export function confirmarDesembolso(o: Oferta, quien: string) {
  const s = solicitudes
    .leer()
    .find(
      (x) =>
        x.clase === "credito" &&
        !x.cierre &&
        x.cliente === o.comprador &&
        x.inmueble === o.inmueble
    )
  if (s)
    guardarSolicitud(s, { desembolsada: true }, quien, {
      accion: "Confirmó el desembolso del crédito",
      campo: "Oferta",
      despues: o.id,
    })
}
