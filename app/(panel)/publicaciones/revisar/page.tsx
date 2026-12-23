import type { Metadata } from "next"
import { Suspense } from "react"

import { PublicacionRevision } from "@/components/panel/publicacion-revision"

export const metadata: Metadata = { title: "Publicación" }

export default function Page() {
  return (
    <Suspense>
      <PublicacionRevision />
    </Suspense>
  )
}
