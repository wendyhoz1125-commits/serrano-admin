"use client"

import { MapPin } from "lucide-react"
import { useRef } from "react"

import { Calles } from "@/components/panel/mapa"
import { Button } from "@/components/ui/button"
import type { Punto } from "@/lib/asistencia"

const limite = (n: number) => Math.round(Math.min(95, Math.max(5, n)))

/** Mapa de ejemplo: se marca el punto con clic, arrastrando o con las flechas.
    Se reemplaza por un mapa real cuando se elija el proveedor. */
export function MapaSede({
  punto,
  onChange,
  guia = {
    puesto: "Arrastra el pin hasta la entrada",
    vacio: "Pulsa el mapa en la entrada",
  },
}: {
  punto?: Punto
  onChange: (p?: Punto) => void
  /** Texto sobre el mapa, con el pin puesto y sin él. */
  guia?: { puesto: string; vacio: string }
}) {
  const caja = useRef<HTMLDivElement>(null)
  const actual = punto ?? { x: 52, y: 52 }

  function poner(e: React.PointerEvent) {
    const r = caja.current!.getBoundingClientRect()
    onChange({
      x: limite(((e.clientX - r.left) / r.width) * 100),
      y: limite(((e.clientY - r.top) / r.height) * 100),
    })
  }

  function teclas(e: React.KeyboardEvent) {
    const paso: Record<string, [number, number]> = {
      ArrowLeft: [-2, 0],
      ArrowRight: [2, 0],
      ArrowUp: [0, -4],
      ArrowDown: [0, 4],
    }
    const d = paso[e.key]
    if (!d) return
    e.preventDefault()
    onChange({ x: limite(actual.x + d[0]), y: limite(actual.y + d[1]) })
  }

  return (
    <div className="flex flex-col items-start gap-2">
      <div
        ref={caja}
        role="application"
        tabIndex={0}
        aria-label={`Mapa de ejemplo. ${punto ? `Pin en ${punto.x} % a lo ancho y ${punto.y} % a lo alto.` : "Sin ubicación."} Usa las flechas para mover el pin.`}
        onKeyDown={teclas}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId)
          poner(e)
        }}
        onPointerMove={(e) => {
          if (e.currentTarget.hasPointerCapture(e.pointerId)) poner(e)
        }}
        className="relative h-[200px] w-full cursor-crosshair touch-none overflow-hidden rounded-lg bg-muted"
      >
        <Calles />
        {punto && (
          <MapPin
            aria-hidden
            style={{ left: `${punto.x}%`, top: `${punto.y}%` }}
            className="pointer-events-none absolute size-11 -translate-x-1/2 -translate-y-full fill-primary text-background"
          />
        )}
        <span className="pointer-events-none absolute bottom-3.5 left-3.5 rounded-lg bg-popover px-3 py-2 text-sm font-semibold text-popover-foreground shadow-md">
          {punto ? guia.puesto : guia.vacio}
        </span>
      </div>
      {punto && (
        <Button variant="ghost" size="sm" onClick={() => onChange(undefined)}>
          Quitar ubicación
        </Button>
      )}
    </div>
  )
}
