import type { Metadata } from "next"
import { Suspense } from "react"

import { AsistenteTrazabilidad } from "@/components/panel/conversaciones-reglas"

export const metadata: Metadata = { title: "Trazabilidad del asistente" }

export default function Page() {
  return (
    <Suspense>
      <AsistenteTrazabilidad />
    </Suspense>
  )
}
