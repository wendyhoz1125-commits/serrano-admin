"use client"

/* Mapa junto a las fichas, como en el listado del sitio web.
   Las calles son de ejemplo hasta elegir el proveedor de mapas. */
import { Maximize2, Minimize2, Minus, Plus } from "lucide-react"
import Link from "next/link"
import { useEffect, useState } from "react"

import { FotoInmueble } from "@/components/panel/foto-inmueble"
import { CallesListado } from "@/components/panel/mapa"
import type { Foto } from "@/lib/inmuebles"
import { cn } from "@/lib/utils"

export type Marcador = {
  id: string
  punto?: { x: number; y: number }
  /** Texto corto sobre el pin. */
  pin: string
  href: string
  foto?: Foto
  lugar: string
  titulo: string
  datos: string
  precio: string
}

/** «$ 980 M», para el pin. */
export const enMillones = (n: number) =>
  `$ ${(n / 1_000_000).toLocaleString("es-CO", { maximumFractionDigits: 1, useGrouping: "always" })} M`

const ZOOMS = [1, 1.5, 2.2]

export function MapaListado({
  lista,
  varios,
  activo: idActivo,
  onElegir,
  className,
}: {
  lista: Marcador[]
  /** «usados» o «proyectos». */
  varios: string
  /** El que está seleccionado en el mapa y en las tarjetas. */
  activo: string
  onElegir: (id: string) => void
  className?: string
}) {
  const [zoom, setZoom] = useState(0)
  const [ampliado, setAmpliado] = useState(false)
  const conPunto = lista.filter((i) => i.punto)
  const activo = conPunto.find((i) => i.id === idActivo)
  const sinPunto = lista.length - conPunto.length
  /* Se acerca alrededor del seleccionado. */
  const centro = activo?.punto ?? { x: 50, y: 50 }
  const z = ZOOMS[zoom]
  const lugar = (p: { x: number; y: number }) => ({
    left: `${centro.x + (p.x - centro.x) * z}%`,
    top: `${centro.y + (p.y - centro.y) * z}%`,
  })

  /* A pantalla completa: Esc lo cierra y la página de atrás no se desplaza. */
  useEffect(() => {
    if (!ampliado) return
    const tecla = (e: KeyboardEvent) => e.key === "Escape" && setAmpliado(false)
    document.addEventListener("keydown", tecla)
    const previo = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => {
      document.removeEventListener("keydown", tecla)
      document.body.style.overflow = previo
    }
  }, [ampliado])

  const controles = [
    {
      nombre: "Acercar",
      Icono: Plus,
      apagado: zoom === ZOOMS.length - 1,
      alPulsar: () => setZoom((n) => n + 1),
    },
    {
      nombre: "Alejar",
      Icono: Minus,
      apagado: zoom === 0,
      alPulsar: () => setZoom((n) => n - 1),
    },
    {
      nombre: ampliado
        ? "Salir de pantalla completa"
        : "Ver el mapa en pantalla completa",
      Icono: ampliado ? Minimize2 : Maximize2,
      apagado: false,
      alPulsar: () => setAmpliado((v) => !v),
    },
  ]

  return (
    <aside
      aria-label={`Mapa de ${varios}`}
      className={cn(
        "isolate overflow-hidden bg-muted",
        ampliado
          ? "fixed inset-0 z-[80] h-dvh"
          : "relative h-[520px] rounded-xl",
        !ampliado && className
      )}
    >
      <div
        className="absolute inset-0"
        style={{
          transform: `scale(${z})`,
          transformOrigin: `${centro.x}% ${centro.y}%`,
        }}
      >
        <CallesListado ancho={ampliado} />
      </div>
      {conPunto.map((i) => (
        <button
          key={i.id}
          type="button"
          aria-label={`${i.titulo}, ${i.precio}`}
          aria-pressed={i.id === idActivo}
          onClick={() => onElegir(i.id)}
          style={lugar(i.punto!)}
          className="absolute z-[1] -translate-x-1/2 -translate-y-full cursor-pointer rounded-full bg-primary px-3.5 py-2 text-base leading-tight font-bold whitespace-nowrap text-primary-foreground shadow-[0_4px_12px_rgb(26_28_30/0.28)] transition-transform duration-150 after:absolute after:bottom-[-6px] after:left-1/2 after:-z-10 after:size-3 after:-translate-x-1/2 after:rotate-45 after:rounded-sm after:bg-inherit hover:scale-105 aria-pressed:z-[2] aria-pressed:border-2 aria-pressed:border-primary aria-pressed:bg-card aria-pressed:text-primary aria-pressed:after:border-r-2 aria-pressed:after:border-b-2 aria-pressed:after:border-primary"
        >
          {i.pin}
        </button>
      ))}
      <p className="absolute top-4 left-4 z-10 max-w-[calc(100%-96px)] rounded-lg bg-card px-4 py-3 text-base font-semibold shadow-[0_4px_12px_rgb(26_28_30/0.18)]">
        Mapa de {varios}
        <span className="block font-normal text-muted-foreground">
          {conPunto.length} en el mapa
          {sinPunto > 0 && ` · ${sinPunto} sin ubicación`}
        </span>
      </p>
      <div className="absolute top-4 right-4 z-10 flex flex-col gap-2">
        {controles.map(({ nombre, Icono, apagado, alPulsar }) => (
          <button
            key={nombre}
            type="button"
            aria-label={nombre}
            disabled={apagado}
            onClick={alPulsar}
            className="flex size-12 cursor-pointer items-center justify-center rounded-lg border border-border bg-card transition-colors hover:border-input hover:bg-muted disabled:cursor-default disabled:text-muted-foreground disabled:hover:border-border disabled:hover:bg-card"
          >
            <Icono aria-hidden className="size-6" strokeWidth={2.4} />
          </button>
        ))}
      </div>
      {activo && (
        <Link
          href={activo.href}
          className={cn(
            "absolute inset-x-4 bottom-4 z-10 flex items-center gap-3.5 rounded-xl bg-card p-3 shadow-[0_12px_32px_rgb(26_28_30/0.22)]",
            ampliado && "sm:right-auto sm:w-[440px]"
          )}
        >
          <FotoInmueble foto={activo.foto} className="size-24 rounded-xl" />
          <span className="flex min-w-0 flex-col gap-1">
            <span className="text-muted-foreground">{activo.lugar}</span>
            <b className="font-heading text-xl leading-tight">
              {activo.titulo}
            </b>
            <span className="text-base font-medium">{activo.datos}</span>
            <span className="text-xl font-bold whitespace-nowrap">
              {activo.precio}
            </span>
          </span>
        </Link>
      )}
    </aside>
  )
}
