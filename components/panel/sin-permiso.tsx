"use client"

import { Lock } from "lucide-react"
import Link from "next/link"

import { EmptyState } from "@/components/panel/empty-state"
import { buttonVariants } from "@/components/ui/button"
import { ADMINISTRADOR } from "@/lib/permisos"
import { useSesion } from "@/lib/session"
import { usuarios } from "@/lib/usuarios"

export function SinPermiso({ seccion }: { seccion: string }) {
  const { usuario } = useSesion()
  const admin = usuarios
    .useValor()
    .find((u) => u.tipos.includes(ADMINISTRADOR) && u.estado === "Activo")

  return (
    <EmptyState
      icon={Lock}
      titleAs="h1"
      title="No tienes permiso para ver esta sección"
      actions={
        <>
          <Link href="/" className={buttonVariants()}>
            Volver al inicio
          </Link>
          {admin && (
            <a
              href={`mailto:${admin.correo}?subject=${encodeURIComponent(`Acceso a ${seccion}`)}`}
              className={buttonVariants({ variant: "outline" })}
            >
              Contactar a un administrador
            </a>
          )}
        </>
      }
    >
      Tu tipo de usuario ({usuario?.tipos.join(", ")}) no incluye “{seccion}”.
      Si lo necesitas, pídeselo a un administrador.
    </EmptyState>
  )
}
