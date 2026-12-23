import type { Metadata } from "next"
import { Suspense } from "react"

import { CambioInmueble } from "@/components/panel/inmueble-cambio"

export const metadata: Metadata = { title: "Cambio del propietario" }

export default function Page() {
  return (
    <Suspense>
      <CambioInmueble />
    </Suspense>
  )
}
