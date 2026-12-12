import { Hammer } from "lucide-react"
import Link from "next/link"

import { EmptyState } from "@/components/panel/empty-state"
import { buttonVariants } from "@/components/ui/button"

/** Sección diseñada que aún no está programada. */
export function Pendiente({
  titleAs = "h1",
  title,
}: {
  titleAs?: "h1" | "h2"
  title: string
}) {
  return (
    <EmptyState
      icon={Hammer}
      titleAs={titleAs}
      title={title}
      actions={
        <Link
          href="/usuarios"
          className={buttonVariants({ variant: "outline" })}
        >
          Ir a Usuarios
        </Link>
      }
    >
      Esta sección está diseñada y aún no programada.
    </EmptyState>
  )
}
