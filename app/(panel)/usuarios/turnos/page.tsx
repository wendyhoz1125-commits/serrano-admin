import type { Metadata } from "next"

import { TurnosView } from "@/components/panel/turnos-view"

export const metadata: Metadata = { title: "Turnos" }

export default function Page() {
  return <TurnosView />
}
