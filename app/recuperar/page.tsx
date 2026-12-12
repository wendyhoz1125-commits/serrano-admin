import type { Metadata } from "next"

import { RecuperarForm } from "@/components/panel/recuperar-form"

export const metadata: Metadata = { title: "Recupera tu contraseña" }

export default function Page() {
  return <RecuperarForm />
}
