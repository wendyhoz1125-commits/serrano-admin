import type { Metadata } from "next"
import { Suspense } from "react"

import { TrazabilidadPublicacion } from "@/components/panel/publicacion-trazabilidad"

export const metadata: Metadata = { title: "Trazabilidad" }

export default function Page() {
  return (
    <Suspense>
      <TrazabilidadPublicacion />
    </Suspense>
  )
}
