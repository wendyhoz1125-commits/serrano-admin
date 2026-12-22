"use client"

import { NavTabs } from "@/components/ui/tabs"
import { useResumen } from "@/lib/inicio"

export function PublicacionesTabs({ actual }: { actual: string }) {
  const n = useResumen().cambios?.filter((c) => c.estado === "No pasó").length
  return (
    <NavTabs
      label="Secciones de publicaciones"
      actual={actual}
      items={[
        { label: "Publicaciones", href: "/publicaciones" },
        {
          label: `Cambios de propietarios${n ? ` (${n})` : ""}`,
          href: "/publicaciones/cambios",
        },
      ]}
    />
  )
}
