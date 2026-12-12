import type { Metadata } from "next"

import { AuthShell } from "@/components/panel/auth-shell"
import { ClaveForm } from "@/components/panel/clave-form"

export const metadata: Metadata = { title: "Contraseña nueva" }

export default function Page() {
  return (
    <AuthShell
      volver
      copy={{
        eyebrow: "Casi listo",
        title: "Crea una contraseña nueva para tu cuenta",
        text: "Elige una que puedas recordar y que no uses en otros sitios.",
        items: [
          "Mínimo 8 caracteres",
          "Mezcla letras y números",
          "Puedes mostrarla mientras escribes",
        ],
      }}
    >
      <ClaveForm modo="nueva" />
    </AuthShell>
  )
}
