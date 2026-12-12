import type { Metadata } from "next"
import { Suspense } from "react"

import { ModificarInmueble } from "@/components/panel/inmueble-form"

export const metadata: Metadata = { title: "Modificar inmueble" }

export default function Page() {
  return (
    <Suspense>
      <ModificarInmueble />
    </Suspense>
  )
}
