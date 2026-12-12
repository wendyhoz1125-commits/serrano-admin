import type { Metadata } from "next"
import { Suspense } from "react"

import { InmuebleFotos } from "@/components/panel/inmueble-fotos"

export const metadata: Metadata = { title: "Fotos del inmueble" }

export default function Page() {
  return (
    <Suspense>
      <InmuebleFotos />
    </Suspense>
  )
}
