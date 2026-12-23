"use client"

/* Tarjeta de Usados y Proyectos: la misma del listado del cliente
   (`components/site/cards.tsx`). En lugar del corazón lleva el menú de acciones. */
import { ChevronLeft, ChevronRight, MapPin } from "lucide-react"
import Link from "next/link"
import { useState } from "react"

import { FotoInmueble } from "@/components/panel/foto-inmueble"
import { buttonVariants } from "@/components/ui/button"
import type { Foto } from "@/lib/inmuebles"
import { cn } from "@/lib/utils"

const flecha =
  "absolute top-1/2 z-30 flex size-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-card text-foreground shadow-md after:absolute after:-inset-1"

/** Fotos con flechas y puntos; con una sola no hay nada que pasar. */
function Fotos({ fotos, nombre }: { fotos: Foto[]; nombre: string }) {
  const [i, setI] = useState(0)
  const total = fotos.length
  const actual = total ? i % total : 0
  /* Con muchas fotos los puntos no caben: se ven hasta cinco. */
  const puntos = Math.min(total, 5)
  const punto = total > 5 ? Math.round((actual * 4) / (total - 1)) : actual

  return (
    <>
      <FotoInmueble
        foto={fotos[actual]}
        alt={
          total > 1
            ? `Foto ${actual + 1} de ${total} de ${nombre}`
            : `Foto de ${nombre}`
        }
        className="photo-zoom size-full"
      />
      <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-b from-transparent to-black/75" />
      {total > 1 && (
        <>
          {(
            [
              ["Foto anterior", -1, ChevronLeft, "left-2.5"],
              ["Foto siguiente", 1, ChevronRight, "right-2.5"],
            ] as const
          ).map(([texto, paso, Icono, lado]) => (
            <button
              key={texto}
              type="button"
              aria-label={`${texto} de ${nombre}`}
              onClick={() => setI((actual + paso + total) % total)}
              className={cn(flecha, lado)}
            >
              <Icono aria-hidden className="size-5" />
            </button>
          ))}
          <span
            aria-hidden
            className="absolute inset-x-0 bottom-[50px] z-10 flex justify-center gap-1.5"
          >
            {Array.from({ length: puntos }, (_, n) => (
              <i
                key={n}
                className={cn(
                  "size-[11px] rounded-full border border-black/30",
                  n === punto ? "bg-white" : "bg-white/55"
                )}
              />
            ))}
          </span>
        </>
      )}
    </>
  )
}

export function TarjetaInventario({
  id,
  nombre,
  fotos,
  insignias,
  ciudad,
  detalle,
  medidas,
  entrega,
  unidades,
  antesDelPrecio,
  precio,
  seleccionada,
  href,
  acciones,
}: {
  id: string
  nombre: string
  fotos: Foto[]
  insignias: React.ReactNode
  ciudad: string
  /** Bajo el nombre: código y estrato, o la constructora. */
  detalle: string
  medidas: string[]
  /** Solo en los proyectos. */
  entrega?: string
  unidades?: string
  /** «Desde», en los proyectos. */
  antesDelPrecio?: string
  precio: string
  seleccionada?: boolean
  href: string
  /** Menú de acciones, sobre la foto. */
  acciones: React.ReactNode
}) {
  return (
    <article
      id={`tarjeta-${id}`}
      aria-current={seleccionada ? "true" : undefined}
      className={cn(
        "lift relative isolate flex h-full scroll-mt-24 flex-col overflow-hidden rounded-xl border border-border bg-card",
        seleccionada && "border-primary shadow-[0_0_0_2px_var(--primary)]"
      )}
    >
      <div className="relative h-[230px] overflow-hidden">
        <Fotos fotos={fotos} nombre={nombre} />
        <div className="absolute top-3 right-3 z-30">{acciones}</div>
        <div className="absolute top-4 right-16 left-4 z-10 flex flex-wrap gap-2">
          {insignias}
        </div>
        <span className="absolute bottom-3.5 left-4 z-10 flex items-center gap-1.5 text-sm font-semibold text-white">
          <MapPin aria-hidden className="size-4" strokeWidth={2.2} />
          {ciudad}
        </span>
      </div>
      <div className="flex flex-1 flex-col gap-2 px-4 pt-4 pb-2 text-sm">
        <h2 className="text-xl leading-tight">{nombre}</h2>
        <span className="text-muted-foreground">{detalle}</span>
        <ul className="flex flex-wrap gap-x-3 font-medium">
          {medidas.map((m) => (
            <li key={m}>{m}</li>
          ))}
        </ul>
        {entrega && <span className="font-semibold">{entrega}</span>}
        {unidades && <span className="text-muted-foreground">{unidades}</span>}
        {seleccionada && (
          <span className="font-bold">● Seleccionado en el mapa</span>
        )}
        <p className="mt-auto flex flex-col">
          {antesDelPrecio && (
            <span className="text-muted-foreground">{antesDelPrecio}</span>
          )}
          <span className="text-[19px] leading-tight font-bold whitespace-nowrap">
            {precio}
          </span>
        </p>
      </div>
      <div className="px-4 pt-2 pb-4">
        <Link
          href={href}
          aria-label={`Ver ficha de ${nombre}`}
          className={buttonVariants({
            variant: "outline",
            className: "w-full",
          })}
        >
          Ver ficha
        </Link>
      </div>
      {/* Toda la tarjeta abre la ficha; las flechas y el menú quedan por encima. */}
      <Link
        href={href}
        aria-hidden
        tabIndex={-1}
        className="absolute inset-0 z-20"
      />
    </article>
  )
}
