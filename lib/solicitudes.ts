/* El flujo de créditos y seguros: en qué va, a quién le toca y su historial. */
import { reemplazar, solicitudes, type Solicitud } from "@/lib/casos"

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
    Aprobada: "success",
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
      : s.falta
        ? "Correcciones"
        : s.etapa === 3
          ? "Aprobada"
          : "Revisión"
  const variantes: Record<string, "brand" | "info" | "success" | "secondary"> =
    ESTADOS_SOLICITUD[s.clase]
  return { texto, variante: variantes[texto] }
}

export const nombreSolicitud = (s: Solicitud) =>
  s.clase === "seguro"
    ? `Seguro de ${s.producto.toLowerCase()}`
    : `Crédito con ${s.producto}`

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
  if (s.etapa === 0) return equipo("Falta revisar los datos")
  if (s.etapa === 1) return espera("El banco estudia la solicitud")
  if (s.etapa === 2) return equipo("Falta revisar la respuesta del banco")
  if (s.documentos === "enviados")
    return espera("El banco tiene los documentos")
  return s.documentos
    ? equipo("Falta revisar los documentos")
    : espera("El cliente debe subir los documentos")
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
