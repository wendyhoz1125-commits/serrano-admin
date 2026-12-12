import type { Metadata } from "next"
import Link from "next/link"

import {
  AuthCard,
  AuthShell,
  AuthTitle,
  StatusIcon,
} from "@/components/panel/auth-shell"
import { buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"

export const metadata: Metadata = { title: "Contraseña actualizada" }

export default function Page() {
  return (
    <AuthShell
      volver
      copy={{
        eyebrow: "Contraseña actualizada",
        title: "Listo, ya puedes volver a entrar al panel",
        text: "Tus pendientes y tus conversaciones siguen donde los dejaste.",
        items: [
          "Usa tu contraseña nueva para entrar",
          "Cerramos tus sesiones abiertas en otros equipos",
          "Te enviamos un correo de confirmación",
        ],
      }}
    >
      <AuthCard>
        <StatusIcon kind="ok" />
        <AuthTitle title="Tu contraseña se actualizó" />
        <p>
          Ya puedes iniciar sesión con tu contraseña nueva. Por seguridad
          cerramos tus sesiones abiertas en otros equipos y te enviamos un
          correo de confirmación.
        </p>
        <Link
          href="/acceso"
          className={cn(buttonVariants({ size: "lg" }), "w-full")}
        >
          Iniciar sesión
        </Link>
      </AuthCard>
    </AuthShell>
  )
}
