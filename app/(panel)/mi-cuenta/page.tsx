import type { Metadata } from "next"

import { MisDatos } from "@/components/panel/mis-datos"

export const metadata: Metadata = { title: "Mi cuenta" }

export default function Page() {
  return <MisDatos />
}
