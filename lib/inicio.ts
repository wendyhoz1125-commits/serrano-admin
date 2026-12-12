"use client"

/* Lo que muestra Inicio y cuentan las insignias del menú. */
import {
  abierta,
  ofertas,
  publicaciones,
  solicitudes,
  visitas,
  type Caso,
} from "@/lib/casos"
import { useSesion } from "@/lib/session"

export type Atencion = {
  area: "publicaciones" | "ofertas" | "solicitudes"
  titulo: string
  detalle: string
  accion: string
  href: string
}

/* Las conversaciones siguen siendo de ejemplo hasta programar el módulo. */
const conversaciones: Caso[] = [
  { id: "1", asesor: "pr" },
  { id: "2", asesor: "dr" },
  { id: "3", asesor: "pr" },
]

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
    ofertas: ofertas.useValor(),
    solicitudes: solicitudes.useValor(),
    visitas: visitas.useValor(),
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
  const demorada = pubs?.find(
    (p) => p.estado === "En revisión" && p.horas >= 48
  )
  if (demorada)
    atencion.push({
      area: "publicaciones",
      titulo: `${demorada.titulo} lleva 2 días en revisión`,
      detalle: `Enviada por ${demorada.cliente} · ${demorada.ciudad}`,
      accion: "Revisar",
      href: `/publicaciones/revisar?id=${demorada.id}`,
    })
  const apartado = ofs?.find(
    (o) => o.id === "OF-01" && o.etapa === 2 && !o.cierre
  )
  if (apartado)
    atencion.push({
      area: "ofertas",
      titulo: `Apartado sin pagar en ${apartado.inmueble}`,
      detalle: "Oferta de $ 1.180.000.000 · aceptada hace 2 días",
      accion: "Ver el pago",
      href: `/ofertas?id=${apartado.id}`,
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
    ofertas: ofs?.filter((o) => !o.cierre) ?? null,
    solicitudes: sols?.filter(abierta) ?? null,
    visitas:
      filtrar("visitas", listas.visitas)?.map((v) =>
        v.fecha ? { ...v, dia: diasHasta(v.fecha) } : v
      ) ?? null,
    conversaciones: filtrar("conversaciones", conversaciones),
    atencion,
    /** Ve lo de todo el equipo, no solo lo propio. */
    delEquipo: Object.values(AREAS).some(([todo]) => puede(todo)),
  }
}
