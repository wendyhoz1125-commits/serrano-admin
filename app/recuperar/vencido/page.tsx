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

export const metadata: Metadata = { title: "Este enlace venció" }

export default function Page() {
  return (
    <AuthShell
      volver
      copy={{
        eyebrow: "Enlace vencido",
        title: "Ese enlace ya no sirve, pero puedes pedir otro",
        text: "Por seguridad, cada enlace dura 1 hora y se usa una sola vez.",
        items: [
          "Pide un enlace nuevo con tu correo",
          "Te llega en unos minutos",
          "Tu contraseña actual no ha cambiado",
        ],
      }}
    >
      <AuthCard>
        <StatusIcon kind="warn" />
        <AuthTitle title="Este enlace venció" />
        <p>
          El enlace para crear tu contraseña ya se usó o pasó el tiempo
          permitido. Pide uno nuevo y lo recibes en unos minutos.
        </p>
        <Link
          href="/recuperar"
          className={cn(buttonVariants({ size: "lg" }), "w-full")}
        >
          Pedir un enlace nuevo
        </Link>
        <p className="text-sm text-muted-foreground">
          ¿Te invitaron hace más de 48 horas? Pídele a un administrador que te
          invite otra vez.
        </p>
        <p className="text-sm text-muted-foreground">
          ¿Ya la recordaste?{" "}
          <Link
            href="/acceso"
            className="font-semibold text-foreground underline underline-offset-4"
          >
            Iniciar sesión
          </Link>
        </p>
      </AuthCard>
    </AuthShell>
  )
}
