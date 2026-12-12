import type { Metadata } from "next"
import { Suspense } from "react"

import { ModificarUsuario } from "@/components/panel/usuario-form"

export const metadata: Metadata = { title: "Modificar usuario" }

export default function Page() {
  return (
    <Suspense>
      <ModificarUsuario />
    </Suspense>
  )
}
