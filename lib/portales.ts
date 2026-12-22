/* Qué inmuebles salen en cada portal y por qué faltan los demás. */
import { claveZona, type Barrios, type Portal } from "@/lib/configuracion"
import { noSeVe, requisitos, type Inmueble } from "@/lib/inmuebles"

export const conectado = (p: Portal) =>
  p.encendido && (p.conexion === "Archivo XML" || !!p.clave)

export const estadoPortal = (p: Portal) =>
  conectado(p) ? "Conectado" : p.encendido ? "Incompleto" : "Apagado"

const POR_PRECIO = (a: Inmueble, b: Inmueble) =>
  (b.precioVenta ?? 0) - (a.precioVenta ?? 0)

export function anunciosDe(p: Portal, barrios: Barrios, lista: Inmueble[]) {
  const nada: Inmueble[] = []
  if (!conectado(p)) return { salen: nada, sinBarrio: nada, sinCupo: nada }
  const nombres = barrios[p.id]
  const tieneBarrio = (i: Inmueble) =>
    !nombres || !!nombres[claveZona(i.ciudad, i.zona)]
  const elegidos = lista
    .filter(
      (i) =>
        i.sitio === "Publicado" && (!p.marcados || p.marcados.includes(i.id))
    )
    .sort(
      p.prioridad === "Los de mayor precio"
        ? POR_PRECIO
        : (a, b) => b.orden - a.orden
    )
  const posibles = elegidos.filter(tieneBarrio)
  const cupo = p.plan ?? posibles.length
  return {
    salen: posibles.slice(0, cupo),
    sinBarrio: elegidos.filter((i) => !tieneBarrio(i)),
    sinCupo: posibles.slice(cupo),
  }
}

/** Los que están a la venta pero no cumplen lo mínimo para enviarse. */
export const sinEnviar = (lista: Inmueble[]) =>
  lista
    .filter((i) => !noSeVe(i.disponibilidad) && i.sitio !== "Publicado")
    .map((i) => ({
      inmueble: i,
      falta:
        requisitos(i)
          .filter((r) => !r.listo)
          .map((r) => r.nombre)
          .join(", ") || "Sin publicar",
    }))
