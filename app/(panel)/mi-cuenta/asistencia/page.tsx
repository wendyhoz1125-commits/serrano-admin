import type { Metadata } from "next"

import { MiAsistencia } from "@/components/panel/mi-asistencia"

export const metadata: Metadata = { title: "Mi asistencia" }

export default function Page() {
  return <MiAsistencia />
}
