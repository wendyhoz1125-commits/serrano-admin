import type { Metadata } from "next"
import { Suspense } from "react"

import { SitioPagina } from "@/components/panel/sitio-paginas"

export const metadata: Metadata = { title: "Editar página" }

export default function Page() {
  return (
    <Suspense>
      <SitioPagina />
    </Suspense>
  )
}
