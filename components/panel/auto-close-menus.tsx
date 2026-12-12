"use client"

import { usePathname } from "next/navigation"
import { useEffect } from "react"

/** Cierra los menús <details data-autoclose> al pulsar fuera, con Escape o al cambiar de página. */
export function AutoCloseMenus() {
  const pathname = usePathname()

  useEffect(() => {
    const abiertos = () =>
      document.querySelectorAll<HTMLDetailsElement>(
        "details[data-autoclose][open]"
      )
    const cerrar = (except?: Node | null) =>
      abiertos().forEach((d) => {
        if (!except || !d.contains(except)) d.removeAttribute("open")
      })
    const onPointer = (e: PointerEvent) => cerrar(e.target as Node)
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return
      const d = abiertos()[0]
      cerrar()
      d?.querySelector<HTMLElement>("summary")?.focus()
    }
    document.addEventListener("pointerdown", onPointer)
    document.addEventListener("keydown", onKey)
    return () => {
      document.removeEventListener("pointerdown", onPointer)
      document.removeEventListener("keydown", onKey)
    }
  }, [])

  useEffect(() => {
    document
      .querySelectorAll<HTMLDetailsElement>("details[data-autoclose][open]")
      .forEach((d) => d.removeAttribute("open"))
  }, [pathname])

  return null
}
