import type { Metadata } from "next"
import { Suspense } from "react"

import { SolicitudTrazabilidad } from "@/components/panel/solicitud-trazabilidad"

export const metadata: Metadata = { title: "Trazabilidad de la solicitud" }

export default function Page() {
  return (
    <Suspense>
      <SolicitudTrazabilidad />
    </Suspense>
  )
}
