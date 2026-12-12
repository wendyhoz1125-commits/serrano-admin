"use client"

import { ArrowLeft } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"

import { buttonVariants } from "@/components/ui/button"

/** Regresa a la pantalla anterior; `href` sirve si se entró directo. */
export function Volver({
  href,
  texto = "Volver",
}: {
  href: string
  texto?: string
}) {
  const router = useRouter()
  return (
    <Link
      href={href}
      onClick={(e) => {
        if (texto !== "Volver" || window.history.length < 2) return
        e.preventDefault()
        router.back()
      }}
      className={buttonVariants({
        variant: "outline",
        size: "sm",
        className: "self-start",
      })}
    >
      <ArrowLeft aria-hidden />
      {texto}
    </Link>
  )
}
