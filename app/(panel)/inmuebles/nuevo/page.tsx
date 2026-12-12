import type { Metadata } from "next"

import { InmuebleNuevo } from "@/components/panel/inmueble-asistente"

export const metadata: Metadata = { title: "Nuevo inmueble" }

export default function Page() {
  return <InmuebleNuevo />
}
