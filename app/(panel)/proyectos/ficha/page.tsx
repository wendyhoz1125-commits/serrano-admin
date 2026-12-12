import type { Metadata } from "next"
import { Suspense } from "react"

import { ProyectoFicha } from "@/components/panel/proyecto-ficha"

export const metadata: Metadata = { title: "Ficha del proyecto" }

export default function Page() {
  return (
    <Suspense>
      <ProyectoFicha />
    </Suspense>
  )
}
