import type { Metadata } from "next"
import { Suspense } from "react"

import { SitioTextos } from "@/components/panel/sitio-textos"

export const metadata: Metadata = { title: "Textos del sitio" }

export default function Page() {
  return (
    <Suspense>
      <SitioTextos />
    </Suspense>
  )
}
