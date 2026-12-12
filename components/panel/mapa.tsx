/* Mapas de ejemplo. Se reemplazan por un mapa real cuando se elija el proveedor. */
import { MapPin } from "lucide-react"

import type { Punto } from "@/lib/asistencia"

/** Calles dibujadas sobre un fondo `bg-muted`. */
export function Calles() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      className="absolute inset-0 size-full stroke-background"
      strokeWidth="10"
    >
      {["M0 30H100", "M0 70H100", "M20 0V100", "M55 0V100", "M80 0L70 100"].map(
        (d) => (
          <path key={d} d={d} vectorEffect="non-scaling-stroke" />
        )
      )}
    </svg>
  )
}

const rotulo =
  "rounded-lg bg-popover px-3 py-2 text-sm font-semibold text-popover-foreground shadow-md"

/** Un solo lugar, con su dirección. */
export function MapaLugar({ lugar }: { lugar: string }) {
  return (
    <div
      role="img"
      aria-label={`Mapa de ejemplo con la ubicación: ${lugar}`}
      className="relative h-[200px] w-full overflow-hidden rounded-lg bg-muted"
    >
      <Calles />
      <MapPin
        aria-hidden
        className="absolute top-1/2 left-1/2 size-11 -translate-x-1/2 -translate-y-full fill-primary text-background"
      />
      <span className={`absolute bottom-3.5 left-3.5 mr-3.5 ${rotulo}`}>
        {lugar}
      </span>
    </div>
  )
}

/** Varias personas a la vez, cada una con su rótulo. */
export function MapaEquipo({
  pines,
}: {
  pines: { id: string; rotulo: string; descripcion: string; punto: Punto }[]
}) {
  return (
    <div
      role="img"
      aria-label={
        pines.length
          ? `Mapa de ejemplo. ${pines.map((p) => p.descripcion).join(". ")}.`
          : "Mapa de ejemplo. Nadie ha marcado hoy."
      }
      className="relative h-[240px] w-full overflow-hidden rounded-lg bg-muted"
    >
      <Calles />
      {pines.map((p) => (
        <span
          key={p.id}
          aria-hidden
          style={{ left: `${p.punto.x}%`, top: `${p.punto.y}%` }}
          className="absolute flex -translate-x-1/2 -translate-y-1/2 items-center gap-2 rounded-full bg-popover px-3 py-1.5 text-sm font-semibold whitespace-nowrap text-popover-foreground shadow-md"
        >
          <i className="size-2.5 rounded-full bg-primary" />
          {p.rotulo}
        </span>
      ))}
      {pines.length === 0 && (
        <span aria-hidden className={`absolute bottom-3.5 left-3.5 ${rotulo}`}>
          Nadie ha marcado hoy
        </span>
      )}
    </div>
  )
}
