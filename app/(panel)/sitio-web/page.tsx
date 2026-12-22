import type { Metadata } from "next"
import { Suspense } from "react"

import { SitioPaginas } from "@/components/panel/sitio-paginas"

export const metadata: Metadata = { title: "Sitio web" }

export default function Page() {
  return (
    <Suspense>
      <SitioPaginas />
    </Suspense>
  )
}
