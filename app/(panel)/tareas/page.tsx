import type { Metadata } from "next"
import { Suspense } from "react"

import { TareasView } from "@/components/panel/tareas-view"

export const metadata: Metadata = { title: "Mis tareas" }

export default function Page() {
  return (
    <Suspense>
      <TareasView />
    </Suspense>
  )
}
