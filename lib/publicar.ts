/* Deja publicada una solicitud firmada: el inmueble pasa al inventario. */
import { type Publicacion } from "@/lib/casos"
import {
  guardarInmueble,
  inmuebles,
  siguienteCodigo,
  type Foto,
} from "@/lib/inmuebles"
import { detalleDe } from "@/lib/publicacion-detalle"
import { guardarPublicacion } from "@/lib/trazabilidad"

/** `null` si el navegador no dejó guardar. */
export function publicar(p: Publicacion, quien: string, fotos?: Foto[]) {
  let inmueble: string | undefined
  let visible = true
  if (p.tipo !== "Proyecto") {
    const id = siguienteCodigo(inmuebles.leer())
    const detalle = detalleDe(p)
    const guardado = guardarInmueble({
      ...detalle,
      id,
      fotos: fotos ?? detalle.fotos,
      nota: p.nota,
      orden: Number(id.slice(3)),
    })
    if (!guardado) return null
    inmueble = id
    visible = inmuebles.leer().find((i) => i.id === id)?.sitio === "Publicado"
  }
  const detalle = [
    fotos
      ? `Publicó con ${fotos.length} fotos de la sesión`
      : "Publicó sin fotografías profesionales",
    ...(inmueble ? [`Creó el inmueble ${inmueble} en el inventario`] : []),
  ]
  const publicada = { ...p, estado: "Publicada" as const, inmueble }
  if (!guardarPublicacion(publicada, quien, { detalle })) return null
  return { inmueble, visible }
}
