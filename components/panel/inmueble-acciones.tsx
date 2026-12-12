"use client"

/* Las acciones de la ficha, a mano desde las tarjetas y la tabla. */
import { EllipsisVertical, Eye, Pencil, UserRound, History } from "lucide-react"
import Link from "next/link"

import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Tip } from "@/components/ui/tooltip"
import { permisosInmuebles, type Inmueble } from "@/lib/inmuebles"
import { useSesion } from "@/lib/session"

export type Accion = "reasignar"

const opcion = "cursor-pointer gap-2 px-2 py-2"

export function AccionesInmueble({
  inmueble: i,
  conFicha,
  className,
  onAccion,
}: {
  inmueble: Inmueble
  /** En la tabla no hay botón aparte para abrir la ficha. */
  conFicha?: boolean
  className?: string
  onAccion: (accion: Accion) => void
}) {
  const { usuario: yo, puede } = useSesion()
  const permisos = permisosInmuebles(yo, puede)
  /* Igual que en la ficha: recién creado, primero van las fotos. */
  const nuevo = i.sitio === "Borrador" && !i.fotos.length
  const editar = permisos.modificar(i)
  const reasignar = !nuevo && permisos.asignar

  return (
    <DropdownMenu>
      <Tip label="Acciones">
        <DropdownMenuTrigger
          render={
            <Button
              variant="outline"
              size="icon-sm"
              className={className}
              aria-label={`Acciones de ${i.titulo}`}
            />
          }
        >
          <EllipsisVertical aria-hidden />
        </DropdownMenuTrigger>
      </Tip>
      {/* En la tabla el botón está en el borde derecho: abre hacia adentro. */}
      <DropdownMenuContent align={conFicha ? "end" : "start"} className="w-60">
        {conFicha && (
          <DropdownMenuItem
            className={opcion}
            render={<Link href={`/inmuebles/ficha?id=${i.id}`} />}
          >
            <Eye aria-hidden />
            Ver ficha
          </DropdownMenuItem>
        )}
        {editar && (
          <DropdownMenuItem
            className={opcion}
            render={<Link href={`/inmuebles/modificar?id=${i.id}`} />}
          >
            <Pencil aria-hidden />
            Editar
          </DropdownMenuItem>
        )}
        {reasignar && (
          <DropdownMenuItem
            className={opcion}
            onClick={() => onAccion("reasignar")}
          >
            <UserRound aria-hidden />
            Reasignar
          </DropdownMenuItem>
        )}
        <DropdownMenuItem
          className={opcion}
          render={<Link href={`/inmuebles/trazabilidad?id=${i.id}`} />}
        >
          <History aria-hidden />
          Trazabilidad
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
