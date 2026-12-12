import type { Metadata } from "next"
import { Suspense } from "react"

import { SolicitudesView } from "@/components/panel/solicitudes-view"

export const metadata: Metadata = { title: "Créditos y seguros" }

export default function Page() {
  return (
    <Suspense>
      <SolicitudesView />
    </Suspense>
  )
}
