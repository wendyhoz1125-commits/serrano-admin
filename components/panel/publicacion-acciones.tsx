"use client"

/* Las acciones de cada publicación y su historial. */
import {
  Camera,
  ClipboardCheck,
  EllipsisVertical,
  Eye,
  History,
} from "lucide-react"
import Link from "next/link"

import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Tip } from "@/components/ui/tooltip"
import { alcanza, type Publicacion } from "@/lib/casos"
import { useSesion } from "@/lib/session"

const opcion = "cursor-pointer gap-2 px-2 py-2"

export function AccionesPublicacion({ p }: { p: Publicacion }) {
  const { usuario, puede } = useSesion()
  const revisa =
    !!p.excepcion &&
    alcanza(usuario?.id, puede)(
      "aprobar-o-devolver-cualquier-publicacion",
      "aprobar-o-devolver-solo-sus-publicaciones"
    )(p)

  return (
    <DropdownMenu>
      <Tip label="Acciones">
        <DropdownMenuTrigger
          render={
            <Button
              variant="outline"
              size="icon-sm"
              aria-label={`Acciones de ${p.titulo}`}
            />
          }
        >
          <EllipsisVertical aria-hidden />
        </DropdownMenuTrigger>
      </Tip>
      <DropdownMenuContent align="end" className="w-52">
        <DropdownMenuItem
          className={opcion}
          render={<Link href={`/publicaciones/revisar?id=${p.id}`} />}
        >
          <Eye aria-hidden />
          Ver
        </DropdownMenuItem>
        {revisa && (
          <DropdownMenuItem
            className={opcion}
            render={<Link href={`/publicaciones/revisar?id=${p.id}`} />}
          >
            <ClipboardCheck aria-hidden />
            Resolver
          </DropdownMenuItem>
        )}
        {(p.pideFotos || p.sesion) && (
          <DropdownMenuItem
            className={opcion}
            render={<Link href={`/publicaciones/revisar?id=${p.id}`} />}
          >
            <Camera aria-hidden />
            Sesión de fotos
          </DropdownMenuItem>
        )}
        <DropdownMenuItem
          className={opcion}
          render={<Link href={`/publicaciones/trazabilidad?id=${p.id}`} />}
        >
          <History aria-hidden />
          Trazabilidad
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
