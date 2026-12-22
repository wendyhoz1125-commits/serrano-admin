import type { Metadata } from "next"
import { Suspense } from "react"

import { ClientesView } from "@/components/panel/clientes-view"

export const metadata: Metadata = { title: "Clientes" }

export default function Page() {
  return (
    <Suspense>
      <ClientesView />
    </Suspense>
  )
}
