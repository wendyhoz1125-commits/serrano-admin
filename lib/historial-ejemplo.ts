/* Historial de muestra para las publicaciones de ejemplo, según su estado. Con
   un servidor real, cada movimiento llega ya anotado y esto se borra. */
import { documentosDe, type Evento, type Publicacion } from "@/lib/casos"
import { horaCorta } from "@/lib/sesiones"
import { nombreCompleto, usuarios } from "@/lib/usuarios"

type Campo = [campo: string, despues: string, antes?: string]

const ADMIN = "Laura Méndez"

const fechaLarga = (d: Date) =>
  d.toLocaleDateString("es-CO", { dateStyle: "long" })

function historialEjemplo(p: Publicacion) {
  const persona = (id: string) => {
    const u = usuarios.leer().find((x) => x.id === id)
    return u ? nombreCompleto(u) : ADMIN
  }
  const asesor = persona(p.asesor)
  const lapso = p.horas * 3_600_000
  /* `parte` va de 0 (cuando llegó) a 1 (ahora). */
  const momento = (parte: number) => Date.now() - lapso * (1 - parte)

  const eventos: Evento[] = []
  function anotar(
    parte: number,
    quien: string,
    texto: string,
    campos: Campo[],
    motivo?: string
  ) {
    const fecha = new Date(momento(parte)).toISOString()
    for (const [campo, despues, antes] of campos)
      eventos.push({
        fecha,
        quien,
        texto,
        campo,
        antes,
        despues,
        motivo,
        ejemplo: true,
      })
  }
  const pasar = (
    parte: number,
    de: string,
    a: string,
    quien = asesor,
    motivo?: string
  ) => anotar(parte, quien, "Cambió el estado", [["Estado", a, de]], motivo)

  anotar(0.05, ADMIN, "Asignó el asesor", [["Asesor", asesor]])
  anotar(0.1, asesor, "Añadió la nota interna", [
    ["Nota interna", "Llamar al propietario en la mañana."],
  ])
  if (p.estado === "En revisión") return eventos

  const documentos = documentosDe(p)
  const aprobar = (parte: number, lista: string[]) =>
    anotar(
      parte,
      asesor,
      "Aprobó los documentos",
      lista.map((d): Campo => [d, "Aprobado"])
    )

  if (p.estado === "Cambios solicitados" || p.estado === "Rechazada") {
    const motivo = p.mensaje ?? "El certificado tiene más de 30 días."
    aprobar(0.25, documentos.slice(1))
    anotar(0.3, asesor, "Rechazó un documento", [
      [documentos[0], `Rechazado (${motivo})`],
    ])
    pasar(0.35, "En revisión", p.estado, asesor, motivo)
    return eventos
  }

  aprobar(0.2, documentos)
  anotar(
    0.25,
    asesor,
    "Modificó el contrato",
    [["Comisión", "2,5 %", "3 %"]],
    "Se acordó una comisión menor con el propietario."
  )
  anotar(
    0.3,
    asesor,
    "Editó la nota interna",
    [
      [
        "Nota interna",
        "Llamar al propietario en la tarde.",
        "Llamar al propietario en la mañana.",
      ],
    ],
    "El propietario solo contesta después de las 2."
  )
  pasar(0.35, "En revisión", "Firma de contrato")
  if (p.estado === "Firma de contrato" && !p.firma) return eventos

  anotar(0.5, asesor, "Registró el contrato firmado", [
    ["Contrato firmado", p.firma?.nombre ?? "contrato-firmado.pdf"],
  ])
  if (p.estado === "Firma de contrato") return eventos

  const fotografo = persona(p.sesion?.fotografo ?? "ic")
  const hora = horaCorta(p.sesion?.hora ?? "10:00")
  const dia = p.sesion
    ? new Date(`${p.sesion.fecha}T00:00`)
    : new Date(momento(0.8))
  const antes = new Date(dia.getTime() - 86_400_000)
  anotar(0.55, asesor, "Agendó las fotos", [
    ["Fecha de la cita", fechaLarga(antes)],
    ["Hora", horaCorta("09:00")],
    ["Fotógrafo", fotografo],
  ])
  pasar(0.55, "Firma de contrato", "Agenda fotos")
  anotar(
    0.65,
    asesor,
    "Reagendó las fotos",
    [
      ["Fecha de la cita", fechaLarga(dia), fechaLarga(antes)],
      ["Hora", hora, horaCorta("09:00")],
    ],
    "El propietario no podía recibir al fotógrafo ese día."
  )
  if (p.estado === "Agenda fotos") return eventos

  anotar(0.85, fotografo, "Subió fotos de la sesión", [["Fotos", "8 fotos"]])
  anotar(0.9, asesor, "Publicó el inmueble", [
    ["Fotografías", "las 8 de la sesión"],
    ["Inventario", p.inmueble ?? "SR-0143"],
  ])
  pasar(0.9, "Agenda fotos", "Publicada")
  return eventos
}

/** Lo anotado; si todavía no hay nada, el recorrido de muestra. */
export const historialDe = (p: Publicacion): Evento[] =>
  p.historial ?? historialEjemplo(p)
