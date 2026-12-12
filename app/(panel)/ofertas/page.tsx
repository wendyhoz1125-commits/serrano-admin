import type { Metadata } from "next"
import { Suspense } from "react"

import { OfertasView } from "@/components/panel/ofertas-view"

export const metadata: Metadata = { title: "Ofertas y cierres" }

export default function Page() {
  return (
    <Suspense>
      <OfertasView />
    </Suspense>
  )
}
