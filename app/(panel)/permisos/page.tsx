import type { Metadata } from "next"

import { PermisosView } from "@/components/panel/permisos-view"

export const metadata: Metadata = { title: "Permisos" }

export default function Page() {
  return <PermisosView />
}
