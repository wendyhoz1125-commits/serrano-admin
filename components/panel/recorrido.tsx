"use client"

import { Dialog as DialogPrimitive } from "@base-ui/react/dialog"
import {
  ChevronDown,
  CircleHelp,
  MousePointer2,
  Route,
  type LucideIcon,
} from "lucide-react"
import Link from "next/link"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { useEffect, useLayoutEffect, useRef, useState } from "react"

import { ArteCasa } from "@/components/panel/arte-casa"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  GENERAL,
  marcarVisto,
  pantallaDe,
  pasosGenerales,
  recorridos,
  SIN_FORMULARIO,
  type Paso,
} from "@/lib/recorrido"
import { useSesion } from "@/lib/session"
import type { Usuario } from "@/lib/usuarios"
import { cn } from "@/lib/utils"

/** El recorrido que se está mostrando: el general o el de una pantalla. */
export type Abierto = {
  paso: number
  /** Solo en el de una pantalla; se cierra si cambia la dirección. */
  pantalla?: {
    direccion: string
    nombre: string
    pasos: Paso[]
    /** Dónde estaba la página, para dejarla igual al salir. */
    alto: number
  }
}

type Caja = { x: number; y: number; w: number; h: number }

const seVe = (e: Element) => {
  const r = e.getBoundingClientRect()
  return r.width > 1 && r.height > 1
}

const conMarca = (marca: string) =>
  [...document.querySelectorAll(`[data-recorrido="${marca}"]`)].find((e) => {
    const r = e.getBoundingClientRect()
    /* El menú lateral cerrado queda por fuera de la ventana. */
    return seVe(e) && r.left >= 0 && r.left < innerWidth
  })

/** Lo que se explica en una pantalla; ver `Paso.donde`. */
function buscar(donde: string): Element | undefined {
  const contenido = document.getElementById("contenido")
  if (!contenido) return
  if (donde.startsWith("#"))
    return [
      ...contenido.querySelectorAll(`[data-recorrido="${donde.slice(1)}"]`),
    ].find(seVe)
  if (donde.startsWith("T:"))
    return [
      ...contenido.querySelectorAll(`[aria-label="${donde.slice(2)}"]`),
    ].find((e) => e.matches("[data-slot=tabs-list]") && seVe(e))
  if (donde.startsWith("C:"))
    return [...contenido.querySelectorAll("[data-slot=card]")].find((e) => {
      const titulo = e.querySelector("h2, h3, legend, [data-slot=card-title]")
      return seVe(e) && titulo?.textContent?.trim().startsWith(donde.slice(2))
    })
  const nombres = (e: Element) => [
    e.getAttribute("aria-label")?.trim(),
    e.textContent?.trim(),
  ]
  const controles = [
    ...contenido.querySelectorAll("a, button, input, summary, [role=tablist]"),
  ].filter(seVe)
  return (
    controles.find((e) => nombres(e).includes(donde)) ??
    controles.find((e) => nombres(e).some((n) => n?.startsWith(donde)))
  )
}

const encontrar = (paso: Paso) =>
  paso.donde.map(buscar).filter((e) => e !== undefined)

function juntar(elementos: Element[]): Caja | null {
  if (!elementos.length) return null
  const r = elementos.map((e) => e.getBoundingClientRect())
  const x = Math.min(...r.map((a) => a.left))
  const y = Math.min(...r.map((a) => a.top))
  return {
    x,
    y,
    w: Math.max(...r.map((a) => a.right)) - x,
    h: Math.max(...r.map((a) => a.bottom)) - y,
  }
}

/** Las explicaciones de la pantalla abierta; sin las que esta persona no ve. */
function pantallaAbierta() {
  const p = pantallaDe(location.pathname, location.search, (m) =>
    Boolean(buscar(`#${m}`))
  )
  const pasos = p?.pasos.filter((x) => encontrar(x).length > 0) ?? []
  return p && pasos.length
    ? {
        id: p.id,
        direccion: direccionActual(location.pathname, location.search),
        nombre: p.nombre,
        pasos,
        alto: scrollY,
      }
    : null
}

const direccionActual = (pathname: string, busqueda: string) =>
  (pathname.replace(/\/$/, "") || "/") +
  (busqueda ? `?${busqueda.replace(/^\?/, "")}` : "")

function Opcion({
  icono: Icono,
  children,
  ...props
}: React.ComponentProps<typeof DropdownMenuItem> & { icono: LucideIcon }) {
  return (
    <DropdownMenuItem {...props} className="min-h-8 cursor-pointer gap-2 px-2">
      <Icono aria-hidden className="size-4" />
      {children}
    </DropdownMenuItem>
  )
}

/** «Ayuda», junto al idioma: explica la pantalla abierta, repite el recorrido o lleva al Centro de ayuda. */
export function AyudaMenu({ onAbrir }: { onAbrir: (a: Abierto) => void }) {
  const [explicable, setExplicable] = useState(false)
  return (
    <DropdownMenu
      onOpenChange={(abre) => abre && setExplicable(pantallaAbierta() !== null)}
    >
      <DropdownMenuTrigger
        data-recorrido="ayuda"
        aria-label="Ayuda"
        className="flex h-8 cursor-pointer items-center gap-1.5 rounded-lg px-2.5 text-sm font-medium transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 aria-expanded:bg-muted on-dark:text-white on-dark:hover:bg-white/15 on-dark:hover:text-white on-dark:aria-expanded:bg-white/15"
      >
        <CircleHelp aria-hidden className="size-4" />
        <span className="hidden lg:inline">Ayuda</span>
        <ChevronDown aria-hidden className="hidden size-3.5 lg:block" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        {explicable && (
          <Opcion
            icono={MousePointer2}
            onClick={() => {
              const pantalla = pantallaAbierta()
              if (pantalla) onAbrir({ paso: 1, pantalla })
            }}
          >
            Cómo usar esta pantalla
          </Opcion>
        )}
        <Opcion icono={Route} onClick={() => onAbrir({ paso: 1 })}>
          Ver el recorrido
        </Opcion>
        <Opcion icono={CircleHelp} render={<Link href="/ayuda" />}>
          Centro de ayuda
        </Opcion>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

const ANCHO = 360
const MARGEN = 6
const ancha = () => matchMedia("(min-width: 1024px)").matches

/** Dónde va la tarjeta en computador y a qué lado queda la flecha, sin tapar lo que se explica. */
function ubicar(c: Caja, alto: number, alLado: boolean) {
  const W = document.documentElement.clientWidth
  const H = innerHeight
  const entre = (min: number, n: number, max: number) =>
    Math.max(min, Math.min(n, max))
  const centro = c.x + c.w / 2
  const x = entre(296, centro - ANCHO / 2, W - 16 - ANCHO)
  const flechaX = entre(20, centro - x - 7, ANCHO - 34)
  if (!alLado) {
    if (c.y + c.h + 20 + alto <= H - 8)
      return { x, y: c.y + c.h + 20, flecha: { left: flechaX, top: -7 } }
    if (c.y - 20 - alto >= 64)
      return {
        x,
        y: c.y - 20 - alto,
        flecha: { left: flechaX, bottom: -7 },
      }
  }
  const y = alLado
    ? entre(16, c.y - 14, H - 16 - alto)
    : entre(72, c.y + c.h / 2 - alto / 2, H - 16 - alto)
  const medio = alLado ? c.y + Math.min(c.h, 40) / 2 : c.y + c.h / 2
  const flechaY = entre(20, medio - y - 7, alto - 34)
  if (c.x + c.w + 24 + ANCHO <= W - 8)
    return {
      x: c.x + c.w + 24,
      y,
      flecha: { left: -7, top: flechaY },
    }
  if (c.x - 24 - ANCHO >= 288)
    return { x: c.x - 24 - ANCHO, y, flecha: { right: -7, top: flechaY } }
  return { x, y: H - 16 - alto, flecha: null }
}

type Lugar = {
  caja: Caja
  tarjeta: ReturnType<typeof ubicar>
  /** En celular, al final de la página la tarjeta pasa arriba para no tapar. */
  arriba: boolean
}

/** Velo, resaltado y tarjeta de un paso. */
function Explicacion({
  abierta,
  paso,
  n,
  total,
  rotulo,
  general,
  onPaso,
  onSalir,
}: {
  abierta: boolean
  paso: Paso | undefined
  n: number
  total: number
  rotulo: string
  general: boolean
  onPaso: (n: number) => void
  onSalir: () => void
}) {
  const tarjeta = useRef<HTMLDivElement>(null)
  const [lugar, setLugar] = useState<Lugar | null>(null)

  /* En una pantalla, lo que se explica se lleva a la vista. */
  useLayoutEffect(() => {
    if (!paso || general) return
    const elementos = encontrar(paso)
    elementos[0]?.scrollIntoView({ block: "nearest", inline: "nearest" })
    const c = juntar(elementos)
    if (!c) return
    const arriba = c.y + scrollY
    /* Lo que ocupa la tarjeta, con su separación. */
    const alto = (tarjeta.current?.offsetHeight || 262) + 36
    const aire = ancha()
      ? Math.max(72, Math.min(240, innerHeight - c.h - alto))
      : 90
    window.scrollTo({
      top: arriba + c.h + alto <= innerHeight ? 0 : arriba - aire,
      behavior: "instant",
    })
  }, [paso, general])

  /* El menú se abre y la pantalla cambia mientras se avanza: se vuelve a medir hasta que quede quieto. */
  useEffect(() => {
    if (!paso) return
    const leer = () => {
      const grande = ancha()
      const elementos = !general
        ? encontrar(paso)
        : (grande || paso.donde[0] === "ayuda" ? paso.donde : ["menu"])
            .map(conMarca)
            .filter((e) => e !== undefined)
      if (general && grande)
        elementos.at(-1)?.scrollIntoView({ block: "nearest" })
      const c = juntar(elementos)
      const alto = tarjeta.current?.offsetHeight || 262
      const m = general ? 0 : MARGEN
      let nuevo: Lugar | null = null
      if (c) {
        /* En celular la tarjeta va abajo y el resaltado termina antes. */
        const libre = innerHeight - alto - 32
        const arriba = !grande && c.y + c.h + m > libre && c.y - m > alto + 32
        const fin = grande || arriba ? innerHeight - 8 : libre
        const x = Math.max(4, c.x - m)
        const y = Math.max(4, c.y - m)
        const caja = {
          x,
          y,
          w: Math.min(c.x + c.w + m, innerWidth - 4) - x,
          h: Math.max(24, Math.min(c.y + c.h + m, fin) - y),
        }
        const alLado = general && paso.donde[0] !== "ayuda"
        let sitio = ubicar(caja, alto, alLado)
        /* Si no cabe en ningún lado, el resaltado termina antes y la tarjeta va debajo. */
        if (grande && !sitio.flecha) {
          caja.h = Math.max(24, innerHeight - alto - 32 - caja.y)
          sitio = ubicar(caja, alto, alLado)
        }
        nuevo = {
          caja,
          arriba,
          tarjeta: sitio,
        }
      }
      setLugar((antes) =>
        JSON.stringify(nuevo) === JSON.stringify(antes) ? antes : nuevo
      )
    }
    const primera = requestAnimationFrame(leer)
    const cada = setInterval(leer, 150)
    window.addEventListener("resize", leer)
    return () => {
      cancelAnimationFrame(primera)
      clearInterval(cada)
      window.removeEventListener("resize", leer)
    }
  }, [paso, general])

  const caja = lugar?.caja
  const ultimo = n === total

  return (
    <DialogPrimitive.Root
      open={abierta}
      onOpenChange={(a) => !a && onSalir()}
      disablePointerDismissal
    >
      <DialogPrimitive.Portal>
        {/* Sin medida todavía, velo completo; con ella, el velo es la sombra del hueco. */}
        <DialogPrimitive.Backdrop
          className={cn("fixed inset-0 z-[60]", !caja && "bg-primary/60")}
        />
        {caja && (
          <div
            aria-hidden
            data-slot="recorrido-luz"
            className="pointer-events-none fixed z-[60] rounded-lg shadow-[0_0_0_3px_#fff,0_0_0_9999px_rgb(26_28_30/0.6)]"
            style={{ left: caja.x, top: caja.y, width: caja.w, height: caja.h }}
          />
        )}
        <DialogPrimitive.Popup
          ref={tarjeta}
          data-slot="recorrido"
          className={cn(
            "fixed z-[70] flex flex-col gap-3 rounded-xl bg-background p-5 shadow-[0_24px_60px_rgb(26_28_30/0.3)] outline-none max-lg:inset-x-4 max-lg:mx-auto max-lg:max-w-[480px] lg:top-(--rec-y) lg:left-(--rec-x) lg:w-[360px]",
            lugar?.arriba ? "max-lg:top-4" : "max-lg:bottom-4"
          )}
          style={
            {
              "--rec-x": `${lugar?.tarjeta.x ?? 296}px`,
              "--rec-y": `${lugar?.tarjeta.y ?? 96}px`,
            } as React.CSSProperties
          }
        >
          {lugar?.tarjeta.flecha && (
            <span
              aria-hidden
              className="absolute hidden size-3.5 rotate-45 bg-background lg:block"
              style={lugar.tarjeta.flecha}
            />
          )}
          <span className="text-sm text-muted-foreground" aria-live="polite">
            {rotulo} {n} de {total}
          </span>
          <div
            aria-hidden
            className="h-1 overflow-hidden rounded-full bg-border"
          >
            <div
              className="h-full rounded-full bg-primary"
              style={{ width: `${(n / total) * 100}%` }}
            />
          </div>
          <DialogPrimitive.Title className="font-heading text-2xl leading-tight font-semibold">
            {paso?.titulo}
          </DialogPrimitive.Title>
          <DialogPrimitive.Description className="m-0">
            {paso?.texto}
            {general && n === 1 && (
              <span className="lg:hidden">
                {" "}
                Todas las secciones están en el menú de arriba.
              </span>
            )}
          </DialogPrimitive.Description>
          <div className="mt-1 flex items-center gap-2">
            {!ultimo && (
              <Button
                variant="ghost"
                className="max-sm:w-auto"
                onClick={onSalir}
              >
                Saltar
              </Button>
            )}
            <span className="flex-1" />
            {n > 1 && (
              <Button
                variant="outline"
                className="max-sm:w-auto"
                onClick={() => onPaso(n - 1)}
              >
                Atrás
              </Button>
            )}
            <Button
              autoFocus
              className="max-sm:w-auto"
              onClick={() => (ultimo ? onSalir() : onPaso(n + 1))}
            >
              {ultimo ? "Terminar" : "Siguiente"}
            </Button>
          </div>
        </DialogPrimitive.Popup>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  )
}

function Bienvenida({
  abierta,
  usuario,
  total,
  onSaltar,
  onEmpezar,
}: {
  abierta: boolean
  usuario: Usuario
  total: number
  onSaltar: () => void
  onEmpezar: () => void
}) {
  const { puede } = useSesion()
  const empezar = useRef<HTMLButtonElement>(null)
  const que = puede("ver-la-lista-de-usuarios")
    ? "dónde está cada cosa: el inventario, los negocios, los clientes y tu equipo."
    : puede("ver-solo-sus-ofertas") || puede("ver-cualquier-oferta")
      ? "dónde llevar tus publicaciones, tus negocios y tus clientes."
      : "dónde está cada cosa que necesitas."
  return (
    <DialogPrimitive.Root
      open={abierta}
      onOpenChange={(a) => !a && onSaltar()}
      disablePointerDismissal
    >
      <DialogPrimitive.Portal>
        <DialogPrimitive.Backdrop className="fixed inset-0 z-[60] bg-primary/60 transition-opacity duration-200 data-[ending-style]:opacity-0 data-[starting-style]:opacity-0" />
        <DialogPrimitive.Popup
          initialFocus={empezar}
          data-slot="recorrido"
          className="fixed top-1/2 left-1/2 z-[70] flex max-h-[calc(100dvh-32px)] w-[calc(100%-32px)] max-w-[480px] -translate-x-1/2 -translate-y-1/2 flex-col overflow-y-auto rounded-xl bg-background shadow-[0_24px_60px_rgb(26_28_30/0.3)] transition-[opacity,transform] duration-200 outline-none data-[ending-style]:opacity-0 data-[starting-style]:scale-95 data-[starting-style]:opacity-0 max-lg:top-auto max-lg:bottom-4 max-lg:translate-y-0"
        >
          <div className="flex shrink-0 justify-center bg-[linear-gradient(120deg,#0b0c0d_0%,#1a1c1e_45%,#3c4044_100%)] px-5 pt-5">
            <ArteCasa className="h-40 w-auto" />
          </div>
          <div className="flex flex-col gap-3 p-6">
            <DialogPrimitive.Title className="font-heading text-[24px] leading-tight font-semibold">
              Conoce tu panel, {usuario.nombre}
            </DialogPrimitive.Title>
            <DialogPrimitive.Description className="m-0">
              En {total} pasos cortos te mostramos {que}
            </DialogPrimitive.Description>
            <p className="text-muted-foreground">
              Si lo saltas, puedes verlo después desde «Ayuda», arriba a la
              derecha.
            </p>
            <div className="mt-1 flex justify-end gap-2">
              <Button
                variant="ghost"
                className="max-sm:w-auto"
                onClick={onSaltar}
              >
                Saltar
              </Button>
              <Button
                ref={empezar}
                className="max-sm:w-auto"
                onClick={onEmpezar}
              >
                Empezar recorrido
              </Button>
            </div>
          </div>
        </DialogPrimitive.Popup>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  )
}

/**
 * Recorrido guiado. La primera vez en Inicio da la bienvenida y ofrece el
 * general; después, la primera vez en cada pantalla explica sus acciones.
 */
export function Recorrido({
  usuario,
  abierto,
  onCambio,
}: {
  usuario: Usuario
  abierto: Abierto | null
  onCambio: (a: Abierto | null) => void
}) {
  const router = useRouter()
  const pathname = usePathname()
  const direccion = direccionActual(pathname, useSearchParams().toString())
  const { puede } = useSesion()
  const vistos = recorridos.useValor()[usuario.id]
  const visto = vistos?.includes(GENERAL) ?? false
  const pasos = pasosGenerales(puede)

  const general = abierto && !abierto.pantalla ? abierto : null
  const pantalla =
    abierto?.pantalla?.direccion === direccion ? abierto.pantalla : null
  const enCurso = general !== null || pantalla !== null

  /* Al salir se vuelve a donde se abrió. */
  const origen = useRef<string | null>(null)
  const navega = useRef(true)
  /* Donde terminó el general no empieza enseguida el de la pantalla. */
  const quieta = useRef<string | null>(null)
  const href = general ? pasos[general.paso - 1]?.href : undefined

  useEffect(() => {
    if (!href) return
    if (origen.current === null) {
      const aqui = location.pathname.replace(/\/$/, "") || "/"
      origen.current = aqui + location.search
      navega.current = SIN_FORMULARIO.includes(aqui)
    }
    if (navega.current) router.push(href)
    else window.scrollTo(0, 0)
  }, [href, router])

  /* La primera vez en una pantalla: espera a que cargue y no tenga otra ventana encima. */
  useEffect(() => {
    if (!visto || enCurso) return
    if (quieta.current === direccion) return
    quieta.current = null
    let intentos = 0
    const cada = setInterval(() => {
      if (++intentos > 12) return clearInterval(cada)
      if (intentos < 3 || document.querySelector("[role=dialog]")) return
      const p = pantallaAbierta()
      if (!p || p.direccion !== direccion) return
      clearInterval(cada)
      if (recorridos.leer()[usuario.id]?.includes(p.id)) return
      marcarVisto(usuario.id, p.id)
      onCambio({ paso: 1, pantalla: p })
    }, 300)
    return () => clearInterval(cada)
  }, [visto, enCurso, direccion, usuario.id, onCambio])

  function saltarBienvenida() {
    quieta.current = direccion
    marcarVisto(usuario.id, GENERAL)
  }

  function salir() {
    if (general) {
      quieta.current = origen.current ?? direccion
      marcarVisto(usuario.id, GENERAL)
      if (navega.current && origen.current) router.push(origen.current)
      origen.current = null
    } else window.scrollTo({ top: pantalla?.alto, behavior: "instant" })
    onCambio(null)
  }

  const lista = pantalla?.pasos ?? pasos
  const n = abierto?.paso ?? 1

  return (
    <>
      <Bienvenida
        abierta={!visto && !enCurso && direccion === "/"}
        usuario={usuario}
        total={pasos.length}
        onSaltar={saltarBienvenida}
        onEmpezar={() => {
          marcarVisto(usuario.id, GENERAL)
          onCambio({ paso: 1 })
        }}
      />
      <Explicacion
        abierta={enCurso}
        paso={enCurso ? lista[n - 1] : undefined}
        n={n}
        total={lista.length}
        rotulo={pantalla ? `${pantalla.nombre} ·` : "Paso"}
        general={!pantalla}
        onPaso={(paso) => abierto && onCambio({ ...abierto, paso })}
        onSalir={salir}
      />
    </>
  )
}
