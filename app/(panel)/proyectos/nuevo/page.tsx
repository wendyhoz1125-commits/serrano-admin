import type { Metadata } from "next"

import { ProyectoNuevo } from "@/components/panel/proyecto-form"

export const metadata: Metadata = { title: "Nuevo proyecto" }

export default function Page() {
  return <ProyectoNuevo />
}
