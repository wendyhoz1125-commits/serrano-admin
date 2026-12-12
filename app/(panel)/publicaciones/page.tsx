import type { Metadata } from "next"
import { Suspense } from "react"

import { PublicacionesView } from "@/components/panel/publicaciones-view"

export const metadata: Metadata = { title: "Publicaciones" }

export default function Page() {
  return (
    <Suspense>
      <PublicacionesView />
    </Suspense>
  )
}
