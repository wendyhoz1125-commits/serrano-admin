import type { Metadata } from "next"
import { Suspense } from "react"

import { ClienteFicha } from "@/components/panel/cliente-ficha"

export const metadata: Metadata = { title: "Ficha del cliente" }

export default function Page() {
  return (
    <Suspense>
      <ClienteFicha />
    </Suspense>
  )
}
