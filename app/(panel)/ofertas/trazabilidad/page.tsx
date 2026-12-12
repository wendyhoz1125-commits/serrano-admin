import type { Metadata } from "next"
import { Suspense } from "react"

import { OfertaTrazabilidad } from "@/components/panel/oferta-trazabilidad"

export const metadata: Metadata = { title: "Trazabilidad de la oferta" }

export default function Page() {
  return (
    <Suspense>
      <OfertaTrazabilidad />
    </Suspense>
  )
}
