"use client"

/* La trazabilidad de un inmueble o de un proyecto. */
import { History } from "lucide-react"
import { useSearchParams } from "next/navigation"

import { EmptyState } from "@/components/panel/empty-state"
import { aRegistro, Linea } from "@/components/panel/publicacion-trazabilidad"
import { SinPermiso } from "@/components/panel/sin-permiso"
import { Volver } from "@/components/panel/volver"
import { historialDeFicha, historialFichas } from "@/lib/historial-fichas"
import { inmuebles, permisosInmuebles } from "@/lib/inmuebles"
import { permisosProyectos, proyectos } from "@/lib/proyectos"
import { useSesion } from "@/lib/session"

export function TrazabilidadFicha({ de }: { de: "inmuebles" | "proyectos" }) {
  const id = useSearchParams().get("id")
  const { usuario: yo, puede } = useSesion()
  const listaInmuebles = inmuebles.useValor()
  const listaProyectos = proyectos.useValor()
  const todo = historialFichas.useValor()

  const esInmueble = de === "inmuebles"
  const permisos = esInmueble
    ? permisosInmuebles(yo, puede)
    : permisosProyectos(yo, puede)
  const seccion = esInmueble ? "Inmuebles" : "Proyectos"
  const inmueble = listaInmuebles.find((x) => x.id === id)
  const ficha = esInmueble ? inmueble : listaProyectos.find((x) => x.id === id)

  if (
    !permisos.seccion ||
    (esInmueble && inmueble && !permisosInmuebles(yo, puede).ver(inmueble))
  )
    return <SinPermiso seccion={seccion} />
  if (!ficha)
    return (
      <>
        <Volver href={`/${de}`} />
        <EmptyState icon={History} title="No encontramos esa ficha">
          Vuelve a la lista y elige otra.
        </EmptyState>
      </>
    )

  const historial = historialDeFicha(ficha, todo)
  return (
    <Linea
      key={ficha.id}
      volver={`/${de}`}
      subtitulo={"nombre" in ficha ? ficha.nombre : ficha.titulo}
      deEjemplo={historial.some((e) => e.ejemplo)}
      eventos={historial.map(aRegistro).reverse()}
    />
  )
}
