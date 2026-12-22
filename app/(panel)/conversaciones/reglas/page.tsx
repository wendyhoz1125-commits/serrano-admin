import type { Metadata } from "next"
import { Suspense } from "react"

import { ConversacionesReglas } from "@/components/panel/conversaciones-reglas"

export const metadata: Metadata = { title: "Reglas del asistente" }

export default function Page() {
  return (
    <Suspense>
      <ConversacionesReglas />
    </Suspense>
  )
}
