import type { Metadata } from "next"

import { ProyectosLista } from "@/components/panel/proyectos-lista"

export const metadata: Metadata = { title: "Proyectos" }

export default function Page() {
  return <ProyectosLista />
}
