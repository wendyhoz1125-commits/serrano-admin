import { SearchX } from "lucide-react"
import Link from "next/link"

import { EmptyState } from "@/components/panel/empty-state"
import { buttonVariants } from "@/components/ui/button"

export function SinInmueble() {
  return (
    <EmptyState
      icon={SearchX}
      titleAs="h1"
      title="No encontramos ese inmueble"
      actions={
        <Link href="/inmuebles" className={buttonVariants()}>
          Volver a inmuebles
        </Link>
      }
    >
      Puede que el enlace esté incompleto o que ya no exista.
    </EmptyState>
  )
}
