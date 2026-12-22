"use client"

/* Todo lo que ha pasado con un cliente, y quién lo hizo. */
import { History } from "lucide-react"
import { useSearchParams } from "next/navigation"

import { useCasos } from "@/components/panel/cliente-ventanas"
import { EmptyState } from "@/components/panel/empty-state"
import { aRegistro, Linea } from "@/components/panel/publicacion-trazabilidad"
import { SinPermiso } from "@/components/panel/sin-permiso"
import { Volver } from "@/components/panel/volver"
import {
  casosDe,
  clientes,
  movimientosDe,
  nombreCliente,
  permisosClientes,
} from "@/lib/clientes"
import { useSesion } from "@/lib/session"

export function ClienteTrazabilidad() {
  const id = useSearchParams().get("id")
  const { usuario: yo, puede } = useSesion()
  const permisos = permisosClientes(yo, puede)
  const c = clientes.useValor().find((x) => x.id === id && permisos.ver(x))
  const casos = useCasos()
  if (!permisos.seccion) return <SinPermiso seccion="Clientes" />
  if (!c)
    return (
      <>
        <Volver href="/clientes" />
        <EmptyState icon={History} title="No encontramos ese cliente">
          Vuelve a la lista y elige otro.
        </EmptyState>
      </>
    )

  const eventos = movimientosDe(c, casosDe(c, casos)).map((m) => {
    /* Los cambios del equipo se leen campo por campo, con su motivo. */
    if (m.clase === "Equipo")
      return aRegistro(c.historial[Number(m.clave.slice(1))])
    return {
      ...aRegistro({
        fecha: m.fecha ?? "",
        quien: m.quien,
        texto: `${m.titulo}. ${m.detalle}`,
      }),
      ...(m.fecha ? {} : { fecha: "Desde la plataforma de clientes" }),
      clave: m.clave,
    }
  })
  return (
    <Linea
      volver={`/clientes/ficha?id=${c.id}`}
      subtitulo={nombreCliente(c)}
      deEjemplo={c.historial.some((e) => e.ejemplo)}
      eventos={eventos}
    />
  )
}
