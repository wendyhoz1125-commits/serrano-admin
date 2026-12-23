"use client"

import Image from "next/image"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { ChevronDown, LogOut, Menu, X } from "lucide-react"
import { Suspense, useEffect, useState } from "react"

import { Breadcrumbs } from "@/components/panel/breadcrumbs"
import { LanguageMenu } from "@/components/panel/language-menu"
import {
  AyudaMenu,
  Recorrido,
  type Abierto,
} from "@/components/panel/recorrido"
import { fijos, principales, type Item } from "@/components/panel/nav"
import { useEnNavegador } from "@/lib/almacen"
import { useResumen } from "@/lib/inicio"
import { useNotificaciones } from "@/lib/notificaciones"
import { cerrarSesion, useSesion } from "@/lib/session"
import { inicialesDe, nombreCompleto, type Usuario } from "@/lib/usuarios"
import { cn } from "@/lib/utils"

const degradado =
  "on-dark bg-[linear-gradient(180deg,#0b0c0d_0%,#1a1c1e_45%,#2a2d30_100%)] text-white"

function Logo({ className }: { className: string }) {
  return (
    <Image
      src="/brand/logo-serrano-inmobiliaria.png"
      loading="eager"
      alt="Serrano Inmobiliaria"
      width={157}
      height={60}
      className={cn("w-auto brightness-0 invert", className)}
    />
  )
}

function Etiqueta() {
  return (
    <span className="inline-flex w-fit items-center rounded-full border border-white/30 bg-white/15 px-2.5 py-0.5 text-xs font-semibold tracking-[0.06em] uppercase">
      Administración
    </span>
  )
}

const enlaceMenu =
  "flex min-h-9 shrink-0 items-center gap-2.5 rounded-lg px-3 text-sm font-medium text-[#e4e7ea] transition-colors hover:bg-white/10 hover:text-white"

function Nav({ pathname }: { pathname: string }) {
  const resumen = useResumen()
  const { sinLeer } = useNotificaciones()
  const ruta = pathname.replace(/\/$/, "") || "/"
  const en = (href: string) => ruta === href || ruta.startsWith(`${href}/`)
  const una = (it: Item) => {
    if (it.sub)
      return (
        <details
          key={it.label}
          open={it.sub.some((s) => en(s.href))}
          className="group/g shrink-0"
        >
          <summary
            data-recorrido={it.label}
            className={cn(
              enlaceMenu,
              "cursor-pointer list-none [&::-webkit-details-marker]:hidden"
            )}
          >
            <it.icon aria-hidden className="size-[18px] shrink-0" />
            <span>{it.label}</span>
            <ChevronDown
              aria-hidden
              className="ml-auto size-4 transition-transform group-open/g:rotate-180"
            />
          </summary>
          <div className="mt-0.5 mb-2 ml-[26px] flex flex-col gap-0.5 border-l border-white/20 pl-3">
            {it.sub.map((s) => (
              <Link
                key={s.href}
                href={s.href}
                aria-current={en(s.href) ? "page" : undefined}
                className="flex min-h-8 items-center rounded-lg px-3 text-sm font-medium text-[#e4e7ea] hover:bg-white/10 hover:text-white aria-[current=page]:bg-white/15 aria-[current=page]:text-white"
              >
                {s.label}
              </Link>
            ))}
          </div>
        </details>
      )
    const n =
      it.pendientes === "publicaciones"
        ? resumen.publicaciones?.filter((p) => p.excepcion).length
        : it.pendientes === "notificaciones"
          ? sinLeer.length
          : it.pendientes && resumen[it.pendientes]?.length
    const actual =
      it.href === "/" ? ruta === "/" || ruta === "/tareas" : en(it.href)
    return (
      <Link
        key={it.href}
        href={it.href}
        data-recorrido={it.label}
        aria-current={actual ? "page" : undefined}
        className={cn(
          enlaceMenu,
          "aria-[current=page]:bg-white/15 aria-[current=page]:text-white aria-[current=page]:shadow-[inset_3px_0_0_#fff]"
        )}
      >
        <it.icon aria-hidden className="size-[18px] shrink-0" />
        <span>{it.label}</span>
        {n ? (
          <span
            aria-label={`${n} ${it.badgeLabel}`}
            className="ml-auto inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-white px-1.5 text-sm font-bold text-primary"
          >
            {n}
          </span>
        ) : null}
      </Link>
    )
  }

  return (
    <nav aria-label="Administración" className="flex flex-col gap-1">
      {principales.map(una)}
      <div role="separator" className="my-2 h-px shrink-0 bg-white/20" />
      {fijos.map(una)}
    </nav>
  )
}

function Cuenta({ usuario }: { usuario: Usuario }) {
  const router = useRouter()
  const enCuenta = usePathname().startsWith("/mi-cuenta")
  return (
    <div className="flex shrink-0 flex-col gap-3 border-t border-white/15 pt-4">
      <Link
        href="/mi-cuenta"
        aria-current={enCuenta ? "page" : undefined}
        className="flex items-center gap-3 rounded-lg p-1 hover:bg-white/10 aria-[current=page]:bg-white/15"
      >
        <span
          aria-hidden
          className="flex size-10 shrink-0 items-center justify-center rounded-full bg-white font-bold text-primary"
        >
          {inicialesDe(usuario)}
        </span>
        <span className="flex min-w-0 flex-col leading-tight">
          <b className="truncate">{nombreCompleto(usuario)}</b>
          <span className="truncate text-sm text-[#d5d9dd]">
            {usuario.tipos.join(", ")}
          </span>
        </span>
      </Link>
      <button
        type="button"
        onClick={() => {
          cerrarSesion()
          router.push("/acceso")
        }}
        className="flex h-9 w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-white bg-transparent text-sm font-medium hover:bg-white/15"
      >
        <LogOut aria-hidden className="size-4" />
        Cerrar sesión
      </button>
    </div>
  )
}

function IrAlAcceso({ destino }: { destino: string }) {
  const router = useRouter()
  useEffect(() => {
    const volver =
      destino === "/" ? "" : `?volver=${encodeURIComponent(destino)}`
    router.replace(`/acceso${volver}`)
  }, [router, destino])
  return null
}

/** Marco del panel: menú lateral fijo y contenido a la derecha. */
export function PanelShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const listo = useEnNavegador()
  const { usuario } = useSesion()

  /* Menú de pantallas chicas: se cierra al cambiar de ruta, con Escape o al tocar fuera. */
  const [recorrido, setRecorrido] = useState<Abierto | null>(null)
  const [movilEn, setMovilEn] = useState<string | null>(null)
  const movilAbierto = movilEn === pathname
  useEffect(() => {
    if (!movilAbierto) return
    const tecla = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMovilEn(null)
    }
    document.addEventListener("keydown", tecla)
    const antes = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => {
      document.removeEventListener("keydown", tecla)
      document.body.style.overflow = antes
    }
  }, [movilAbierto])

  /* Hasta leer la sesión no se dibuja nada: evita parpadeos. */
  if (!listo) return null
  if (!usuario) return <IrAlAcceso destino={pathname} />

  return (
    <div className="min-h-dvh bg-background lg:flex">
      <Suspense fallback={null}>
        <Recorrido
          usuario={usuario}
          abierto={recorrido}
          onCambio={setRecorrido}
        />
      </Suspense>
      <div className="hidden w-[280px] shrink-0 lg:block">
        <aside
          className={cn(
            degradado,
            "fixed inset-y-0 left-0 z-40 flex w-[280px] flex-col gap-4 px-4 pt-7 pb-6"
          )}
        >
          <div className="flex shrink-0 flex-col gap-4 pl-1">
            <Link href="/" aria-label="Serrano Inmobiliaria, inicio">
              <Logo className="h-12" />
            </Link>
            <Etiqueta />
          </div>
          <div className="-mx-1 min-h-0 flex-1 [scrollbar-width:thin] [scrollbar-color:rgb(255_255_255/0.3)_transparent] overflow-y-auto overscroll-contain p-1">
            <Nav pathname={pathname} />
          </div>
          <Cuenta usuario={usuario} />
        </aside>
      </div>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="on-dark sticky top-0 z-30 flex items-center gap-3 bg-primary px-4 py-3 text-white lg:hidden">
          <Link href="/" aria-label="Serrano Inmobiliaria, inicio">
            <Image
              src="/brand/monograma-s.webp"
              loading="eager"
              alt="Serrano"
              width={40}
              height={40}
              className="size-10 brightness-0 invert"
            />
          </Link>
          <div className="ml-auto flex items-center gap-1">
            <AyudaMenu onAbrir={setRecorrido} />
            <LanguageMenu />
          </div>
          <button
            type="button"
            aria-label="Abrir el menú"
            data-recorrido="menu"
            aria-expanded={movilAbierto}
            aria-controls="menu-movil"
            onClick={() => setMovilEn(pathname)}
            className="flex size-9 cursor-pointer items-center justify-center rounded-lg border border-white/40"
          >
            <Menu aria-hidden className="size-5" />
          </button>
        </header>

        <div
          className={cn(
            "fixed inset-0 z-50 lg:hidden",
            !movilAbierto && "pointer-events-none"
          )}
        >
          <div
            aria-hidden
            onClick={() => setMovilEn(null)}
            className={cn(
              "absolute inset-0 bg-black/55 transition-opacity duration-300",
              movilAbierto ? "opacity-100" : "opacity-0"
            )}
          />
          <aside
            id="menu-movil"
            aria-label="Menú"
            inert={!movilAbierto}
            className={cn(
              degradado,
              "absolute inset-y-0 right-0 flex h-dvh w-[min(320px,86vw)] flex-col gap-3 px-4 pt-3 pb-4 shadow-2xl transition-transform duration-300 ease-[var(--ease-enter)]",
              movilAbierto ? "translate-x-0" : "translate-x-full"
            )}
          >
            <div className="flex shrink-0 items-center justify-between">
              <Logo className="h-10" />
              <button
                type="button"
                aria-label="Cerrar el menú"
                onClick={() => setMovilEn(null)}
                className="flex size-9 cursor-pointer items-center justify-center rounded-lg border border-white/40 hover:bg-white/10"
              >
                <X aria-hidden className="size-5" />
              </button>
            </div>
            <Etiqueta />
            <div
              onClick={(e) => {
                if ((e.target as Element).closest("a")) setMovilEn(null)
              }}
              className="flex min-h-0 flex-1 flex-col gap-3"
            >
              <div className="-mx-1 min-h-0 flex-1 [scrollbar-width:thin] [scrollbar-color:rgb(255_255_255/0.3)_transparent] overflow-y-auto overscroll-contain p-1">
                <Nav pathname={pathname} />
              </div>
              <Cuenta usuario={usuario} />
            </div>
          </aside>
        </div>

        <main
          id="contenido"
          tabIndex={-1}
          className="stagger mx-auto flex w-full max-w-[1200px] flex-col gap-6 px-5 pt-6 pb-8 outline-none md:px-10 md:py-10 lg:pt-0"
        >
          {/* En móvil ya queda fija la barra de arriba. */}
          <div className="flex items-center justify-between gap-4 lg:sticky lg:top-0 lg:z-30 lg:-mx-10 lg:border-b lg:border-border lg:bg-background lg:px-10 lg:py-3">
            <Breadcrumbs />
            <div className="hidden items-center gap-1 lg:flex">
              <AyudaMenu onAbrir={setRecorrido} />
              <LanguageMenu />
            </div>
          </div>
          {children}
        </main>
      </div>
    </div>
  )
}
