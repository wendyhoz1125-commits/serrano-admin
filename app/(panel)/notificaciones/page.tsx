import type { Metadata } from "next"

import { Notificaciones } from "@/components/panel/notificaciones-view"

export const metadata: Metadata = { title: "Notificaciones" }

export default function Page() {
  return <Notificaciones />
}
