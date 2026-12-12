import type { Metadata } from "next"
import { Suspense } from "react"

import { InmuebleModificar } from "@/components/panel/inmueble-asistente"

export const metadata: Metadata = { title: "Modificar inmueble" }

export default function Page() {
  return (
    <Suspense>
      <InmuebleModificar />
    </Suspense>
  )
}
