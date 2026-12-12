import type { Metadata } from "next"

import { ContratoGeneral } from "@/components/panel/contrato-general"

export const metadata: Metadata = { title: "Contrato general" }

export default function Page() {
  return <ContratoGeneral />
}
