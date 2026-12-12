import type { Metadata } from "next"

import { SedesView } from "@/components/panel/sedes-view"

export const metadata: Metadata = { title: "Sedes" }

export default function Page() {
  return <SedesView />
}
