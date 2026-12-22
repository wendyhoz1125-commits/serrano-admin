import type { Metadata } from "next"
import { Suspense } from "react"

import { Ayuda } from "@/components/panel/ayuda-view"

export const metadata: Metadata = { title: "Ayuda" }

export default function Page() {
  return (
    <Suspense>
      <Ayuda />
    </Suspense>
  )
}
