import type { Metadata } from "next"

import { InmueblesLista } from "@/components/panel/inmuebles-lista"

export const metadata: Metadata = { title: "Usados" }

export default function Page() {
  return <InmueblesLista />
}
