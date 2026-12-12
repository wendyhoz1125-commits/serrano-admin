"use client"

import { ChevronDown, Globe } from "lucide-react"
import { useSyncExternalStore } from "react"

import { cn } from "@/lib/utils"

type Idioma = "es" | "en"
const KEY = "serrano-admin:idioma"
const idiomas: Record<Idioma, string> = { es: "Español", en: "Inglés" }

function leer(): Idioma {
  try {
    return localStorage.getItem(KEY) === "en" ? "en" : "es"
  } catch {
    return "es"
  }
}

function suscribir(cb: () => void) {
  window.addEventListener("storage", cb)
  window.addEventListener(KEY, cb)
  return () => {
    window.removeEventListener("storage", cb)
    window.removeEventListener(KEY, cb)
  }
}

/* Por ahora solo guarda la elección: los textos del panel siguen en español. */
export function LanguageMenu() {
  const activo = useSyncExternalStore(suscribir, leer, () => "es" as Idioma)

  function elegir(i: Idioma, e: React.MouseEvent<HTMLButtonElement>) {
    try {
      localStorage.setItem(KEY, i)
    } catch {}
    window.dispatchEvent(new Event(KEY))
    e.currentTarget.closest("details")?.removeAttribute("open")
  }

  return (
    <details data-autoclose className="group/lng relative flex-none">
      <summary
        aria-label={`Idioma: ${idiomas[activo]}`}
        className="flex h-8 cursor-pointer list-none items-center gap-1.5 rounded-lg px-2.5 text-sm font-medium transition-colors outline-none group-open/lng:bg-muted group-open/lng:text-foreground hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 on-dark:text-white on-dark:group-open/lng:bg-white/15 on-dark:group-open/lng:text-white on-dark:hover:bg-white/15 on-dark:hover:text-white [&::-webkit-details-marker]:hidden"
      >
        <Globe aria-hidden className="size-4" />
        <span>{activo.toUpperCase()}</span>
        <ChevronDown aria-hidden className="size-3.5" />
      </summary>
      <div
        role="group"
        aria-label="Idioma"
        className="absolute top-full right-0 z-60 flex min-w-44 flex-col gap-0.5 rounded-lg bg-popover p-1 text-popover-foreground shadow-md ring-1 ring-foreground/10"
      >
        {(["es", "en"] as const).map((i) => (
          <button
            key={i}
            type="button"
            aria-current={activo === i ? "true" : undefined}
            onClick={(e) => elegir(i, e)}
            className={cn(
              "flex min-h-8 w-full cursor-pointer items-center justify-between gap-3 rounded-md px-2 text-left text-sm hover:bg-accent",
              activo === i && "bg-accent font-medium"
            )}
          >
            {idiomas[i]}
            {activo === i && <span aria-hidden>✓</span>}
          </button>
        ))}
      </div>
    </details>
  )
}
