import type { Metadata } from "next"

import { AccesoForm } from "@/components/panel/acceso-form"
import { AuthShell } from "@/components/panel/auth-shell"

export const metadata: Metadata = { title: "Iniciar sesión" }

export default function Page() {
  return (
    <AuthShell
      copy={{
        eyebrow: "Administración",
        title: "Panel del equipo de Serrano",
        text: "Gestiona lo que los clientes publican, ofertan y solicitan desde la plataforma.",
        items: [
          "Revisa y aprueba las publicaciones",
          "Sigue las ofertas hasta la entrega de escrituras",
          "Atiende solicitudes de crédito y seguro",
          "Responde a los clientes en un solo lugar",
        ],
      }}
    >
      <AccesoForm />
    </AuthShell>
  )
}
