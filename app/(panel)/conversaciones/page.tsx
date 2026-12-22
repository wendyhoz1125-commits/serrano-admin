import type { Metadata } from "next"
import { Suspense } from "react"

import { ConversacionesView } from "@/components/panel/conversaciones-view"

export const metadata: Metadata = { title: "Conversaciones" }

export default function Page() {
  return (
    <Suspense>
      <ConversacionesView />
    </Suspense>
  )
}
