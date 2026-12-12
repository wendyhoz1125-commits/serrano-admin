"use client"

import { History } from "lucide-react"
import { useSearchParams } from "next/navigation"

import { EmptyState } from "@/components/panel/empty-state"
import { aRegistro, Linea } from "@/components/panel/publicacion-trazabilidad"
import { SinPermiso } from "@/components/panel/sin-permiso"
import { Volver } from "@/components/panel/volver"
import { ofertas } from "@/lib/casos"
import { useResumen } from "@/lib/inicio"

export function OfertaTrazabilidad() {
  const id = useSearchParams().get("id")
  const { ofertas: abiertas } = useResumen()
  const todas = ofertas.useValor()
  if (!abiertas) return <SinPermiso seccion="Ofertas y cierres" />

  const o = todas.find((x) => x.id === id)
  if (!o)
    return (
      <>
        <Volver href="/ofertas" />
        <EmptyState icon={History} title="No encontramos esa oferta">
          Vuelve a la lista y elige otra.
        </EmptyState>
      </>
    )

  return (
    <Linea
      volver={`/ofertas?id=${o.id}`}
      subtitulo={`${o.inmueble} · oferta de ${o.comprador}`}
      eventos={[
        ...(o.historial ?? []).map(aRegistro).reverse(),
        {
          clave: "envio",
          quien: o.comprador,
          fecha: "Desde la plataforma de clientes",
          accion: "Envió la oferta",
          campo: "",
          antes: "",
          despues: "",
          motivo: "",
        },
      ]}
    />
  )
}
