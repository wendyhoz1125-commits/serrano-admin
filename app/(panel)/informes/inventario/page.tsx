import type { Metadata } from "next"
import { Suspense } from "react"

import { InformeInventario } from "@/components/panel/informes-view"

export const metadata: Metadata = { title: "Informe de inventario" }

export default function Page() {
  return (
    <Suspense>
      <InformeInventario />
    </Suspense>
  )
}
