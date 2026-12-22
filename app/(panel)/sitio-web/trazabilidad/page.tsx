import type { Metadata } from "next"
import { Suspense } from "react"

import { SitioTrazabilidad } from "@/components/panel/sitio-partes"

export const metadata: Metadata = { title: "Trazabilidad del sitio" }

export default function Page() {
  return (
    <Suspense>
      <SitioTrazabilidad />
    </Suspense>
  )
}
