import type { Metadata } from "next"
import { Suspense } from "react"

import { ClientesEmbudo } from "@/components/panel/clientes-embudo"

export const metadata: Metadata = { title: "Embudo de clientes" }

export default function Page() {
  return (
    <Suspense>
      <ClientesEmbudo />
    </Suspense>
  )
}
