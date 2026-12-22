import type { Metadata } from "next"
import { Suspense } from "react"

import { ConversacionesAsistente } from "@/components/panel/conversaciones-asistente"

export const metadata: Metadata = { title: "Chat del asistente" }

export default function Page() {
  return (
    <Suspense>
      <ConversacionesAsistente />
    </Suspense>
  )
}
