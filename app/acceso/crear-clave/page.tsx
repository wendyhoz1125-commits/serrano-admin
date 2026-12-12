import type { Metadata } from "next"

import { AuthShell } from "@/components/panel/auth-shell"
import { ClaveForm } from "@/components/panel/clave-form"

export const metadata: Metadata = { title: "Crea tu contraseña" }

export default function Page() {
  return (
    <AuthShell
      copy={{
        eyebrow: "Bienvenida al equipo",
        title: "Crea tu contraseña para entrar al panel",
        text: "Un administrador creó tu cuenta. Solo falta que elijas tu contraseña.",
        items: [
          "Mínimo 8 caracteres",
          "Mezcla letras y números",
          "El enlace de invitación se usa una sola vez",
        ],
      }}
    >
      <ClaveForm modo="invitacion" />
    </AuthShell>
  )
}
