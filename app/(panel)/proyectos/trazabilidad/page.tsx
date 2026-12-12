import type { Metadata } from "next"
import { Suspense } from "react"

import { TrazabilidadFicha } from "@/components/panel/ficha-trazabilidad"

export const metadata: Metadata = { title: "Trazabilidad" }

export default function Page() {
  return (
    <Suspense>
      <TrazabilidadFicha de="proyectos" />
    </Suspense>
  )
}
