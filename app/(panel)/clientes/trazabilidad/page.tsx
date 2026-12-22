import type { Metadata } from "next"
import { Suspense } from "react"

import { ClienteTrazabilidad } from "@/components/panel/cliente-trazabilidad"

export const metadata: Metadata = { title: "Trazabilidad del cliente" }

export default function Page() {
  return (
    <Suspense>
      <ClienteTrazabilidad />
    </Suspense>
  )
}
