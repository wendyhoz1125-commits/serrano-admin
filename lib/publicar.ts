/* Al firmar, la publicación sale sola y el inmueble entra al inventario. */
import {
  publicaciones,
  reemplazar,
  visitas,
  type Publicacion,
} from "@/lib/casos"
import { contratoGeneral, llenarContrato } from "@/lib/contrato"
import {
  guardarInmueble,
  inmuebles,
  siguienteCodigo,
  type Foto,
} from "@/lib/inmuebles"
import { detalleDe } from "@/lib/publicacion-detalle"
import { guardarPublicacion } from "@/lib/trazabilidad"

/** `null` si el navegador no dejó guardar. */
export function firmarYPublicar(p: Publicacion) {
  let inmueble: string | undefined
  if (p.tipo !== "Proyecto") {
    const id = siguienteCodigo(inmuebles.leer())
    const guardado = guardarInmueble({
      ...detalleDe(p),
      id,
      nota: p.nota,
      publicadoPor: p.cliente,
      orden: Number(id.slice(3)),
    })
    if (!guardado) return null
    inmueble = id
  }
  const guardada = guardarPublicacion(
    {
      ...p,
      estado: "Publicado",
      inmueble,
      mensaje: undefined,
      /* Lo firmado ya no cambia. */
      contrato: p.contrato ?? llenarContrato(contratoGeneral.leer(), p),
      firma: {
        nombre: `Firmado por ${p.cliente} en la plataforma`,
        fecha: new Date().toLocaleDateString("es-CO"),
      },
    },
    p.cliente,
    {
      detalle: inmueble
        ? [`Entró al inventario con el código ${inmueble}`]
        : [],
    }
  )
  return guardada ? { inmueble } : null
}

/** Guarda el asesor o la nota. El inmueble ya publicado y la cita de fotos
    quedan a cargo del mismo asesor. */
export function guardarEquipo(
  p: Publicacion,
  cambio: Partial<Pick<Publicacion, "asesor" | "nota">>,
  quien: string,
  motivo: string
) {
  const nueva = { ...p, ...cambio }
  if (!guardarPublicacion(nueva, quien, { motivo })) return false
  if (nueva.asesor === p.asesor) return true
  const cita = visitas.leer().find((v) => v.id === `FT-${p.id}`)
  if (cita) reemplazar(visitas, { ...cita, asesor: nueva.asesor })
  const ficha = inmuebles.leer().find((i) => i.id === p.inmueble)
  if (ficha && ficha.asesor !== nueva.asesor)
    guardarInmueble({ ...ficha, asesor: nueva.asesor }, motivo)
  return true
}

/** Al reasignar el inmueble, su publicación cambia de asesor con él. */
export function pasarPublicacion(
  inmueble: string,
  asesor: string,
  quien: string,
  motivo: string
) {
  const p = publicaciones.leer().find((x) => x.inmueble === inmueble)
  if (p && p.asesor !== asesor) guardarEquipo(p, { asesor }, quien, motivo)
}

/** Pone en la publicación las fotos de la sesión. */
export function usarFotos(p: Publicacion, quien: string, fotos: Foto[]) {
  const ficha = inmuebles.leer().find((i) => i.id === p.inmueble)
  if (
    ficha &&
    !guardarInmueble({ ...ficha, fotos }, "Fotos de la sesión profesional.")
  )
    return false
  return guardarPublicacion(
    { ...p, sesion: { ...p.sesion!, fotos, lista: true } },
    quien,
    { detalle: [`Puso ${fotos.length} fotos de la sesión en la publicación`] }
  )
}
