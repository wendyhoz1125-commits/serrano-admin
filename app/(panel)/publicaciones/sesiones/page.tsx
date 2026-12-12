import type { Metadata } from "next"

import { ConfiguracionSesiones } from "@/components/panel/sesiones-config"

export const metadata: Metadata = { title: "Sesiones de fotos" }

export default function Page() {
  return <ConfiguracionSesiones />
}
