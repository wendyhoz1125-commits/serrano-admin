import Link from "next/link"

import { buttonVariants } from "@/components/ui/button"

export default function NotFound() {
  return (
    <main
      id="contenido"
      className="flex min-h-dvh flex-col items-center justify-center gap-4 px-5 text-center"
    >
      <h1 className="text-[clamp(26px,3.1vw,34px)] leading-tight">
        No encontramos esta página
      </h1>
      <p className="text-muted-foreground">
        Revisa la dirección o vuelve al inicio del panel.
      </p>
      <Link href="/" className={buttonVariants()}>
        Volver al inicio
      </Link>
    </main>
  )
}
