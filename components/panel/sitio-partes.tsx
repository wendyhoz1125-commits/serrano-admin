"use client"

/* Lo que comparten Páginas, Textos y el editor de cada página. */
import { History } from "lucide-react"
import Link from "next/link"

import { PageHead } from "@/components/panel/page-head"
import { aRegistro, Linea } from "@/components/panel/publicacion-trazabilidad"
import { SinPermiso } from "@/components/panel/sin-permiso"
import { buttonVariants } from "@/components/ui/button"
import { NavTabs } from "@/components/ui/tabs"
import { Tip } from "@/components/ui/tooltip"
import { ajustesDe, historialAjustes } from "@/lib/historial-ajustes"
import { useSesion } from "@/lib/session"
import { permisosSitio, SITIO } from "@/lib/sitio"

const TITULO = "Sitio web"

export function SitioCabecera({ actual }: { actual: string }) {
  const { puede } = useSesion()
  const permisos = permisosSitio(puede)
  return (
    <>
      <PageHead
        title={TITULO}
        subtitle="Los textos, fotos y botones de las páginas públicas de Serrano."
        actions={
          <>
            <Tip label="Trazabilidad">
              <Link
                href="/sitio-web/trazabilidad"
                aria-label="Trazabilidad"
                className={buttonVariants({ variant: "outline", size: "icon" })}
              >
                <History aria-hidden />
              </Link>
            </Tip>
            <EnlaceSitio direccion="/">Ver sitio</EnlaceSitio>
          </>
        }
      />
      <NavTabs
        label={TITULO}
        actual={actual}
        items={[
          ...(permisos.paginas
            ? [{ label: "Páginas", href: "/sitio-web" }]
            : []),
          ...(permisos.textos
            ? [{ label: "Textos", href: "/sitio-web/textos" }]
            : []),
        ]}
      />
    </>
  )
}

/** Abre el sitio público en otra pestaña del navegador. */
export function EnlaceSitio({
  direccion,
  nombre,
  size,
  children,
}: {
  direccion: string
  /** Qué página abre, para lectores de pantalla. */
  nombre?: string
  size?: "sm"
  children: string
}) {
  return (
    <a
      href={SITIO + direccion}
      target="_blank"
      rel="noreferrer"
      aria-label={`${children}${nombre ? `: ${nombre}` : ""} (se abre en otra pestaña)`}
      className={buttonVariants({ variant: "outline", size })}
    >
      {children}
    </a>
  )
}

export function SitioTrazabilidad() {
  const { puede } = useSesion()
  const permisos = permisosSitio(puede)
  const eventos = ajustesDe(historialAjustes.useValor(), "sitio")
  if (!permisos.paginas && !permisos.textos)
    return <SinPermiso seccion={TITULO} />
  return (
    <Linea
      volver="/sitio-web"
      subtitulo={TITULO}
      deEjemplo={false}
      eventos={eventos.map(aRegistro).reverse()}
    />
  )
}
