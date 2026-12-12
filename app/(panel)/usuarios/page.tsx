import type { Metadata } from "next"

import { UsuariosLista } from "@/components/panel/usuarios-lista"

export const metadata: Metadata = { title: "Usuarios" }

export default function Page() {
  return <UsuariosLista />
}
