"use client"

import { History } from "lucide-react"
import { useSearchParams } from "next/navigation"

import { EmptyState } from "@/components/panel/empty-state"
import { aRegistro, Linea } from "@/components/panel/publicacion-trazabilidad"
import { SinPermiso } from "@/components/panel/sin-permiso"
import { Volver } from "@/components/panel/volver"
import { alcanza, solicitudes } from "@/lib/casos"
import { useSesion } from "@/lib/session"
import { nombreSolicitud } from "@/lib/solicitudes"

export function SolicitudTrazabilidad() {
  const id = useSearchParams().get("id")
  const { usuario, puede } = useSesion()
  const todas = solicitudes.useValor()
  if (!puede("ver-cualquier-solicitud") && !puede("ver-solo-sus-solicitudes"))
    return <SinPermiso seccion="Créditos y seguros" />

  const s = todas
    .filter(
      alcanza(usuario?.id, puede)(
        "ver-cualquier-solicitud",
        "ver-solo-sus-solicitudes"
      )
    )
    .find((x) => x.id === id)
  if (!s)
    return (
      <>
        <Volver href="/creditos-seguros" />
        <EmptyState icon={History} title="No encontramos esa solicitud">
          Vuelve a la lista y elige otra.
        </EmptyState>
      </>
    )

  return (
    <Linea
      volver={`/creditos-seguros?id=${s.id}`}
      subtitulo={`${nombreSolicitud(s)} · ${s.cliente}`}
      eventos={[
        ...(s.historial ?? []).map(aRegistro).reverse(),
        {
          clave: "envio",
          quien: s.cliente,
          fecha: "Desde la plataforma de clientes",
          accion: "Envió la solicitud",
          campo: "",
          antes: "",
          despues: "",
          motivo: "",
        },
      ]}
    />
  )
}
