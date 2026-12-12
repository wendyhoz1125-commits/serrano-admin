import type { Metadata } from "next"

import { InmueblesLista } from "@/components/panel/inmuebles-lista"

export const metadata: Metadata = { title: "Inmuebles" }

export default function Page() {
  return <InmueblesLista />
}
