import type { Metadata } from "next"

import { NuevoInmueble } from "@/components/panel/inmueble-form"

export const metadata: Metadata = { title: "Nuevo inmueble" }

export default function Page() {
  return <NuevoInmueble />
}
