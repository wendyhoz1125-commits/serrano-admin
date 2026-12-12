import type { Metadata } from "next"
import { Suspense } from "react"

import { InmuebleFicha } from "@/components/panel/inmueble-ficha"

export const metadata: Metadata = { title: "Ficha del inmueble" }

export default function Page() {
  return (
    <Suspense>
      <InmuebleFicha />
    </Suspense>
  )
}
