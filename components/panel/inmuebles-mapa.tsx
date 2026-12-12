"use client"

/* Mapa junto a las fichas, como en el listado del sitio web.
   Las calles son de ejemplo hasta elegir el proveedor de mapas. */
import { Maximize2, Minimize2 } from "lucide-react"
import Link from "next/link"
import { useEffect, useState } from "react"

import { FotoInmueble } from "@/components/panel/foto-inmueble"
import { Calles } from "@/components/panel/mapa"
import { medidas, precioDe, type Foto, type Inmueble } from "@/lib/inmuebles"
import { cn } from "@/lib/utils"

/** «$ 980 M» o «$ 2,8 M / mes». */
const corto = (i: Inmueble) => {
  const n = i.precioVenta ?? i.precioArriendo ?? 0
  const millones = (n / 1_000_000).toLocaleString("es-CO", {
    maximumFractionDigits: 1,
  })
  return `$ ${millones} M${i.precioVenta === undefined ? " / mes" : ""}`
}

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

export function MapaListado({
  lista,
  uno,
  varios,
  className,
}: {
  lista: Marcador[]
  /** «inmueble» / «inmuebles». */
  uno: string
  varios: string
  className?: string
}) {
  const [elegido, setElegido] = useState("")
  const [ampliado, setAmpliado] = useState(false)
  const conPunto = lista.filter((i) => i.punto)
  const activo = conPunto.find((i) => i.id === elegido) ?? conPunto[0]
  const sinPunto = lista.length - conPunto.length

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

  return (
    <aside
      aria-label={`Mapa de ${varios}`}
      className={cn(
        "isolate overflow-hidden bg-muted",
        ampliado
          ? "fixed inset-0 z-[80] h-dvh"
          : "relative h-[520px] rounded-xl ring-1 ring-foreground/10",
        !ampliado && className
      )}
    >
      <Calles />
      {conPunto.map((i) => (
        <button
          key={i.id}
          type="button"
          aria-label={`${i.titulo}, ${i.precio}`}
          aria-pressed={i.id === activo?.id}
          onClick={() => setElegido(i.id)}
          style={{ left: `${i.punto!.x}%`, top: `${i.punto!.y}%` }}
          className="absolute z-[1] -translate-x-1/2 -translate-y-full cursor-pointer rounded-full bg-primary px-3 py-1.5 text-sm font-bold whitespace-nowrap text-primary-foreground shadow-md aria-pressed:z-[2] aria-pressed:border-2 aria-pressed:border-primary aria-pressed:bg-popover aria-pressed:text-popover-foreground"
        >
          {i.pin}
        </button>
      ))}
      <p className="absolute top-4 left-4 z-10 max-w-[calc(100%-80px)] rounded-lg bg-popover px-3 py-2 text-sm font-semibold text-popover-foreground shadow-md">
        {conPunto.length} {conPunto.length === 1 ? uno : varios} en el mapa
        {sinPunto > 0 && (
          <span className="block font-normal text-muted-foreground">
            {sinPunto} sin ubicación
          </span>
        )}
      </p>
      <button
        type="button"
        aria-label={
          ampliado
            ? "Salir de pantalla completa"
            : "Ver el mapa en pantalla completa"
        }
        onClick={() => setAmpliado((v) => !v)}
        className="absolute top-4 right-4 z-10 flex size-10 cursor-pointer items-center justify-center rounded-lg border border-border bg-card hover:bg-muted"
      >
        {ampliado ? (
          <Minimize2 aria-hidden className="size-5" />
        ) : (
          <Maximize2 aria-hidden className="size-5" />
        )}
      </button>
      {activo && (
        <Link
          href={activo.href}
          className={cn(
            "absolute inset-x-3 bottom-3 z-10 flex items-center gap-3 rounded-xl bg-popover p-3 text-popover-foreground shadow-lg",
            ampliado && "sm:right-auto sm:w-[420px]"
          )}
        >
          <FotoInmueble foto={activo.foto} className="size-20 rounded-lg" />
          <span className="flex min-w-0 flex-col">
            <span className="text-sm text-muted-foreground">
              {activo.lugar}
            </span>
            <b className="font-heading text-lg leading-tight">
              {activo.titulo}
            </b>
            <span className="text-sm">{activo.datos}</span>
            <b>{activo.precio}</b>
          </span>
        </Link>
      )}
    </aside>
  )
}

export function InmueblesMapa({
  lista,
  className,
}: {
  lista: Inmueble[]
  className?: string
}) {
  return (
    <MapaListado
      uno="inmueble"
      varios="inmuebles"
      className={className}
      lista={lista.map((i) => ({
        id: i.id,
        punto: i.punto,
        pin: corto(i),
        href: `/inmuebles/ficha?id=${i.id}`,
        foto: i.fotos[0],
        lugar: `${i.zona} · ${i.ciudad}`,
        titulo: i.titulo,
        datos: medidas(i).join(" · "),
        precio: precioDe(i),
      }))}
    />
  )
}
