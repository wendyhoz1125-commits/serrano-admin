import type { Metadata } from "next"
import { Suspense } from "react"

import { PublicacionRevision } from "@/components/panel/publicacion-revision"

export const metadata: Metadata = { title: "Revisar publicación" }

export default function Page() {
  return (
    <Suspense>
      <PublicacionRevision />
    </Suspense>
  )
}
