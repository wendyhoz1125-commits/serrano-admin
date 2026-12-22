import type { Metadata } from "next"
import { Suspense } from "react"

import { InformeComercial } from "@/components/panel/informes-view"

export const metadata: Metadata = { title: "Informes" }

export default function Page() {
  return (
    <Suspense>
      <InformeComercial />
    </Suspense>
  )
}
