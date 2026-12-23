"use client"

/* Las acciones de cada publicación y su historial. */
import {
  Camera,
  ClipboardCheck,
  EllipsisVertical,
  Eye,
  History,
  UserRound,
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

export function AccionesPublicacion({
  p,
  onAsignar,
}: {
  p: Publicacion
  onAsignar: () => void
}) {
  const { usuario, puede } = useSesion()
  const revisa =
    !!p.excepcion &&
    alcanza(usuario?.id, puede)(
      "aprobar-o-devolver-cualquier-publicacion",
      "aprobar-o-devolver-solo-sus-publicaciones"
    )(p)
  const asigna = alcanza(usuario?.id, puede)(
    "asignar-cualquier-publicacion-a-otro-usuario",
    "asignar-sus-publicaciones-a-otro-usuario"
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
          {revisa ? <ClipboardCheck aria-hidden /> : <Eye aria-hidden />}
          {revisa ? "Resolver" : "Ver"}
        </DropdownMenuItem>
        {asigna && (
          <DropdownMenuItem className={opcion} onClick={onAsignar}>
            <UserRound aria-hidden />
            Asignar asesor
          </DropdownMenuItem>
        )}
        {(p.pideFotos || p.sesion) && (
          <DropdownMenuItem
            className={opcion}
            render={
              <Link href={`/publicaciones/revisar?id=${p.id}#fotografias`} />
            }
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
