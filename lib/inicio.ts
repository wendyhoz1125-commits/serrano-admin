"use client"

/* Lo que muestra Inicio y cuentan las insignias del menú. */
import {
  abierta,
  cambios,
  ofertas,
  publicaciones,
  solicitudes,
  visitas,
  type Caso,
} from "@/lib/casos"
import { conversaciones, sinResponder } from "@/lib/conversaciones"
import { EXCEPCIONES } from "@/lib/publicaciones"
import { turno } from "@/lib/ofertas"
import { useSesion } from "@/lib/session"

export type Atencion = {
  area: "publicaciones" | "ofertas" | "solicitudes"
  titulo: string
  detalle: string
  accion: string
  href: string
}

const AREAS = {
  publicaciones: ["ver-cualquier-publicacion", "ver-solo-sus-publicaciones"],
  ofertas: ["ver-cualquier-oferta", "ver-solo-sus-ofertas"],
  solicitudes: ["ver-cualquier-solicitud", "ver-solo-sus-solicitudes"],
  visitas: ["ver-cualquier-evento", "ver-solo-sus-eventos"],
  conversaciones: ["ver-cualquier-conversacion", "ver-solo-sus-conversaciones"],
}

/** Lo que la persona con sesión puede ver. Un área sin permiso llega como `null`. */
const diasHasta = (fecha: string) =>
  Math.round(
    (new Date(`${fecha}T00:00`).getTime() - new Date().setHours(0, 0, 0, 0)) /
      86_400_000
  )

export function useResumen() {
  const { usuario, puede } = useSesion()
  const listas = {
    publicaciones: publicaciones.useValor(),
    cambios: cambios.useValor(),
    ofertas: ofertas.useValor(),
    solicitudes: solicitudes.useValor(),
    visitas: visitas.useValor(),
    conversaciones: conversaciones.useValor(),
  }

  const filtrar = <T extends Caso>(
    area: keyof typeof AREAS,
    lista: T[]
  ): T[] | null => {
    const [todo, propio] = AREAS[area]
    if (puede(todo)) return lista
    return puede(propio) ? lista.filter((x) => x.asesor === usuario?.id) : null
  }

  const pubs = filtrar("publicaciones", listas.publicaciones)
  const ofs = filtrar("ofertas", listas.ofertas)
  const sols = filtrar("solicitudes", listas.solicitudes)

  const atencion: Atencion[] = []
  const atascada = pubs?.find((p) => p.excepcion)
  if (atascada)
    atencion.push({
      area: "publicaciones",
      titulo: `${EXCEPCIONES[atascada.excepcion!.tipo].titulo}: ${atascada.titulo}`,
      detalle: `Enviada por ${atascada.cliente} · ${atascada.ciudad}`,
      accion: "Resolver",
      href: `/publicaciones/revisar?id=${atascada.id}`,
    })
  const cierre = ofs?.find((o) => turno(o).serrano)
  if (cierre)
    atencion.push({
      area: "ofertas",
      titulo: `${turno(cierre).texto}: ${cierre.inmueble}`,
      detalle: `Oferta de ${cierre.comprador}`,
      accion: "Atender",
      href: `/ofertas?id=${cierre.id}`,
    })
  const sinCotizar = sols?.find(
    (s) => s.clase === "seguro" && s.etapa === 1 && !s.opciones && !s.falta
  )
  if (sinCotizar)
    atencion.push({
      area: "solicitudes",
      titulo: `Falta subir la cotización del seguro de ${sinCotizar.producto.toLowerCase()}`,
      detalle: `Solicitud ${sinCotizar.id} · enviada ${sinCotizar.cuando}`,
      accion: "Subir cotización",
      href: `/creditos-seguros?id=${sinCotizar.id}`,
    })

  return {
    publicaciones: pubs,
    /** Los que hicieron los propietarios en lo ya publicado. */
    cambios: filtrar("publicaciones", listas.cambios),
    ofertas: ofs?.filter((o) => !o.cierre) ?? null,
    solicitudes: sols?.filter(abierta) ?? null,
    visitas:
      filtrar("visitas", listas.visitas)?.map((v) =>
        v.fecha ? { ...v, dia: diasHasta(v.fecha) } : v
      ) ?? null,
    /** Solo las que esperan respuesta. */
    conversaciones:
      filtrar("conversaciones", listas.conversaciones)?.filter(sinResponder) ??
      null,
    atencion,
    /** Ve lo de todo el equipo, no solo lo propio. */
    delEquipo: Object.values(AREAS).some(([todo]) => puede(todo)),
  }
}
