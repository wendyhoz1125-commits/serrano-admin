import type { Metadata } from "next"

import { NuevoUsuario } from "@/components/panel/usuario-form"

export const metadata: Metadata = { title: "Nuevo usuario" }

export default function Page() {
  return <NuevoUsuario />
}
