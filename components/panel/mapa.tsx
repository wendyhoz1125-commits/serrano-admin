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

/** Calles del listado: las mismas que ve el cliente en «Buscar inmuebles». */
export function CallesListado({ ancho }: { ancho?: boolean }) {
  return ancho ? (
    <svg
      viewBox="0 0 1136 440"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden
      className="absolute inset-0 size-full"
    >
      <rect width="1136" height="440" fill="#E4E7EA" />
      <path
        d="M-20 330 C 200 300, 360 380, 560 330 S 900 250, 1160 290"
        fill="none"
        stroke="#D0CDCA"
        strokeWidth="30"
      />
      <rect x="430" y="120" width="130" height="80" rx="10" fill="#DCEBE3" />
      <rect x="800" y="250" width="150" height="90" rx="10" fill="#DCEBE3" />
      <g stroke="#FFFFFF" strokeLinecap="round" fill="none">
        <path
          d="M0 70H1136M0 150H1136M0 230H1136M0 300H1136M0 380H1136"
          strokeWidth="12"
        />
        <path
          d="M110 0V440M260 0V440M400 0V440M580 0V440M740 0V440M900 0V440M1040 0V440"
          strokeWidth="12"
        />
        <path d="M-20 400L760 -20" strokeWidth="22" />
      </g>
    </svg>
  ) : (
    <svg
      viewBox="0 0 400 940"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden
      className="absolute inset-0 size-full"
    >
      <rect width="400" height="940" fill="#E4E7EA" />
      <path
        d="M-20 700 C 100 660, 220 760, 420 690"
        fill="none"
        stroke="#D0CDCA"
        strokeWidth="30"
      />
      <rect x="40" y="150" width="110" height="80" rx="10" fill="#DCEBE3" />
      <rect x="250" y="420" width="120" height="90" rx="10" fill="#DCEBE3" />
      <rect x="60" y="560" width="100" height="70" rx="10" fill="#DCEBE3" />
      <g stroke="#FFFFFF" strokeLinecap="round" fill="none">
        <path
          d="M0 90H400M0 220H400M0 350H400M0 480H400M0 610H400M0 760H400M0 860H400"
          strokeWidth="12"
        />
        <path d="M60 0V940M170 0V940M280 0V940M360 0V940" strokeWidth="12" />
        <path d="M-20 820L420 120" strokeWidth="20" />
        <path d="M-20 300L360 940" strokeWidth="16" />
      </g>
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
