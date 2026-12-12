"use client"

import { Moon, Sun } from "lucide-react"
import { useSyncExternalStore } from "react"

import { buttonVariants } from "@/components/ui/button"
import { Tip } from "@/components/ui/tooltip"
import { CLAVE_TEMA } from "@/lib/tema"
import { cn } from "@/lib/utils"

type Tema = "claro" | "oscuro"
const KEY = CLAVE_TEMA
const EVENTO = "serrano:tema"

function leer(): Tema {
  try {
    return localStorage.getItem(KEY) === "oscuro" ? "oscuro" : "claro"
  } catch {
    return "claro"
  }
}

function suscribir(cb: () => void) {
  window.addEventListener("storage", cb)
  window.addEventListener(EVENTO, cb)
  return () => {
    window.removeEventListener("storage", cb)
    window.removeEventListener(EVENTO, cb)
  }
}

/** Cambia entre tema claro y oscuro; se recuerda en el navegador. */
export function ThemeToggle({ className }: { className?: string }) {
  const tema = useSyncExternalStore(suscribir, leer, () => "claro" as Tema)
  const oscuro = tema === "oscuro"

  function alternar() {
    const siguiente: Tema = oscuro ? "claro" : "oscuro"
    try {
      localStorage.setItem(KEY, siguiente)
    } catch {}
    document.documentElement.classList.toggle("dark", siguiente === "oscuro")
    window.dispatchEvent(new Event(EVENTO))
  }

  return (
    <Tip label={oscuro ? "Tema claro" : "Tema oscuro"} side="bottom">
      <button
        type="button"
        onClick={alternar}
        aria-label={oscuro ? "Cambiar a tema claro" : "Cambiar a tema oscuro"}
        className={cn(
          buttonVariants({ variant: "ghost", size: "icon" }),
          "icon-turn flex-none",
          className
        )}
      >
        {oscuro ? <Sun aria-hidden /> : <Moon aria-hidden />}
      </button>
    </Tip>
  )
}
