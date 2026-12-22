import type { Metadata } from "next"
import { Suspense } from "react"

import { CambiosView } from "@/components/panel/cambios-view"

export const metadata: Metadata = { title: "Cambios de propietarios" }

export default function Page() {
  return (
    <Suspense>
      <CambiosView />
    </Suspense>
  )
}
