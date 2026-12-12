import type { Metadata } from "next"

import { AsistenciaView } from "@/components/panel/asistencia-view"

export const metadata: Metadata = { title: "Asistencia" }

export default function Page() {
  return <AsistenciaView />
}
