import type { Metadata } from "next"

import { PublicacionesView } from "@/components/panel/publicaciones-view"

export const metadata: Metadata = { title: "Publicaciones" }

export default function Page() {
  return <PublicacionesView />
}
