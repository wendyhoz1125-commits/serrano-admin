/* Todo cambio de una publicación se guarda por aquí y queda anotado. */
import {
  publicaciones,
  reemplazar,
  type Evento,
  type Publicacion,
  type RevisionDocumento,
} from "@/lib/casos"
import { comoHtml, contratoGeneral, llenarContrato } from "@/lib/contrato"
import { historialDe } from "@/lib/historial-ejemplo"
import { horaCorta } from "@/lib/sesiones"
import { nombreCompleto, usuarios } from "@/lib/usuarios"

/* Sin `antes`, es la primera vez que se pone. `edicion` marca lo que corrige
   algo ya puesto: ahí va el motivo. */
type Cambio = Omit<Evento, "fecha" | "quien"> & { edicion?: boolean }

export const sinEtiquetas = (html: string) =>
  html
    .replace(/<\/(p|h\d|li|div)>|<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .trim()

const revision = (r: RevisionDocumento) =>
  r.aprobado ? "Aprobado" : `Rechazado (${r.motivo})`

const dia = (fecha: string) =>
  new Date(`${fecha}T00:00`).toLocaleDateString("es-CO", { dateStyle: "long" })

function cambios(a: Publicacion, b: Publicacion) {
  const notas: Cambio[] = []
  const persona = (id: string) => {
    const u = usuarios.leer().find((x) => x.id === id)
    return u ? nombreCompleto(u) : "Sin asignar"
  }

  for (const [documento, r] of Object.entries(b.documentos ?? {})) {
    const antes = a.documentos?.[documento]
    if (antes?.aprobado === r.aprobado && antes?.motivo === r.motivo) continue
    notas.push({
      texto: `${r.aprobado ? "Aprobó" : "Rechazó"} un documento`,
      campo: documento,
      antes: antes && revision(antes),
      despues: revision(r),
      edicion: !!antes,
    })
  }

  const contrato = (p: Publicacion) =>
    comoHtml(p.contrato ?? llenarContrato(contratoGeneral.leer(), p))
  if (b.firma && b.firma.datos !== a.firma?.datos)
    notas.push({
      texto: a.firma
        ? "Reemplazó el contrato firmado"
        : "Registró el contrato firmado",
      campo: "Contrato firmado",
      antes: a.firma?.nombre,
      despues: b.firma.nombre,
      edicion: !!a.firma,
    })
  else if (b.estado === a.estado && contrato(b) !== contrato(a))
    notas.push({
      texto: "Modificó el contrato",
      campo: "Contrato",
      antes: sinEtiquetas(contrato(a)),
      despues: sinEtiquetas(contrato(b)),
      edicion: true,
    })

  const s = b.sesion
  const cita: [string, string | undefined, string | undefined][] = s
    ? [
        ["Fecha de la cita", a.sesion && dia(a.sesion.fecha), dia(s.fecha)],
        ["Hora", a.sesion && horaCorta(a.sesion.hora), horaCorta(s.hora)],
        [
          "Fotógrafo",
          a.sesion && persona(a.sesion.fotografo),
          persona(s.fotografo),
        ],
      ]
    : []
  for (const [campo, antes, despues] of cita)
    if (antes !== despues)
      notas.push({
        texto: a.sesion ? "Reagendó las fotos" : "Agendó las fotos",
        campo,
        antes,
        despues,
        edicion: !!a.sesion,
      })

  const antes = a.sesion?.fotos ?? []
  const fotos = s?.fotos ?? []
  if (JSON.stringify(fotos) !== JSON.stringify(antes))
    notas.push({
      texto:
        fotos.length > antes.length
          ? "Subió fotos de la sesión"
          : fotos.length < antes.length
            ? "Quitó fotos de la sesión"
            : "Cambió el orden o las fotos de la sesión",
      campo: "Fotos",
      antes: antes.length ? `${antes.length} fotos` : undefined,
      despues: `${fotos.length} fotos`,
    })

  if (b.estado !== a.estado)
    notas.push({
      texto: "Cambió el estado",
      campo: "Estado",
      antes: a.estado,
      despues: b.estado,
      motivo:
        b.estado === "Cambios solicitados" || b.estado === "Rechazada"
          ? b.mensaje
          : undefined,
    })
  if (b.asesor !== a.asesor)
    notas.push({
      texto: "Cambió el asesor",
      campo: "Asesor",
      antes: persona(a.asesor),
      despues: persona(b.asesor),
      edicion: true,
    })
  if ((b.nota ?? "") !== (a.nota ?? ""))
    notas.push({
      texto: a.nota ? "Editó la nota interna" : "Añadió la nota interna",
      campo: "Nota interna",
      antes: a.nota,
      despues: b.nota || "Sin nota",
      edicion: !!a.nota,
    })
  return notas
}

/** `false` si el navegador no dejó guardar. */
export function guardarPublicacion(
  p: Publicacion,
  quien: string,
  { motivo, detalle = [] }: { motivo?: string; detalle?: string[] } = {}
) {
  const antes = publicaciones.leer().find((x) => x.id === p.id)
  if (!antes) return false
  const fecha = new Date().toISOString()
  const nuevos: Evento[] = [
    ...detalle.map((texto): Cambio => ({ texto })),
    ...cambios(antes, p),
  ].map(({ edicion, ...c }) => ({
    ...c,
    motivo: c.motivo ?? (edicion ? motivo?.trim() : undefined),
    fecha,
    quien,
  }))
  return reemplazar(publicaciones, {
    ...p,
    historial: [...historialDe(antes), ...nuevos],
  })
}
