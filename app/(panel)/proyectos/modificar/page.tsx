import type { Metadata } from "next"
import { Suspense } from "react"

import { ProyectoModificar } from "@/components/panel/proyecto-form"

export const metadata: Metadata = { title: "Editar proyecto" }

export default function Page() {
  return (
    <Suspense>
      <ProyectoModificar />
    </Suspense>
  )
}
