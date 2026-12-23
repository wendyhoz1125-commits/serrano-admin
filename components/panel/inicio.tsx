"use client"

import { FileText, House, ShieldCheck, Tag } from "lucide-react"
import Link from "next/link"

import { EmptyState } from "@/components/panel/empty-state"
import { PageHead } from "@/components/panel/page-head"
import { Badge } from "@/components/ui/badge"
import { buttonVariants } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { ETAPAS_OFERTA, faltanDocumentos } from "@/lib/casos"
import { useResumen, type Atencion } from "@/lib/inicio"
import { EXCEPCIONES, insigniaPublicacion } from "@/lib/publicaciones"
import { useSesion } from "@/lib/session"
import { useTareas } from "@/lib/tareas"
import { nombreCompleto, usuarios } from "@/lib/usuarios"

const ICONOS: Record<Atencion["area"], typeof Tag> = {
  publicaciones: FileText,
  ofertas: Tag,
  solicitudes: ShieldCheck,
}

/** «1 visita», «3 visitas». */
const contar = (n: number, uno: string, varios: string) =>
  `${n} ${n === 1 ? uno : varios}`

export function Inicio() {
  const { usuario } = useSesion()
  const r = useResumen()
  const { lista: tareas } = useTareas()
  const equipo = usuarios.useValor()
  if (!usuario) return null

  const { ofertas, solicitudes } = r
  const publicaciones = r.publicaciones?.filter((p) => p.excepcion) ?? null
  const visitasHoy = r.visitas?.filter((v) => v.dia === 0) ?? null
  const porResponder = r.conversaciones?.length ?? 0
  const hayPendientes =
    porResponder > 0 ||
    [publicaciones, ofertas, solicitudes, visitasHoy].some((l) => l?.length)

  if (!hayPendientes)
    return (
      <>
        <PageHead
          title={`Hola, ${usuario.nombre}`}
          subtitle="Esto es lo que pasa hoy en la plataforma."
        />
        <EmptyState
          icon={House}
          title="Hoy no tienes nada pendiente"
          actions={
            <>
              {visitasHoy && (
                <Enlace href="/agenda">Ver agenda de la semana</Enlace>
              )}
              {publicaciones && (
                <Enlace href="/publicaciones">Ver publicaciones</Enlace>
              )}
            </>
          }
        >
          No hay publicaciones con excepción, ofertas que esperen al equipo ni
          mensajes sin responder. Te avisamos cuando llegue algo.
        </EmptyState>
      </>
    )

  const indicadores = [
    publicaciones && {
      href: "/publicaciones?excepcion=con",
      titulo: "Publicaciones con excepción",
      valor: publicaciones.length,
      nota: (() => {
        const n = publicaciones.filter((p) => p.horas > 24).length
        return n === 1 ? "1 lleva más de 1 día" : `${n} llevan más de 1 día`
      })(),
    },
    ofertas && {
      href: "/ofertas",
      titulo: "Ofertas en curso",
      valor: ofertas.length,
      nota: (() => {
        const n = ofertas.filter((o) => o.etapa === 2).length
        return `${contar(n, "espera", "esperan")} pago de apartado`
      })(),
    },
    solicitudes && {
      href: "/creditos-seguros",
      titulo: "Créditos y seguros abiertos",
      valor: solicitudes.length,
      nota: (() => {
        const n = solicitudes.filter(faltanDocumentos).length
        return `${contar(n, "necesita", "necesitan")} documentos`
      })(),
    },
    r.visitas &&
      visitasHoy && {
        href: "/agenda",
        titulo: "Visitas esta semana",
        valor: r.visitas.length,
        nota: `${contar(visitasHoy.length, "es", "son")} hoy`,
      },
  ].filter((x) => !!x)

  const asesorDe = (id: string) => {
    const u = equipo.find((x) => x.id === id)
    return u ? nombreCompleto(u) : "Sin asignar"
  }
  const restantes = (visitasHoy?.length ?? 0) - 3

  return (
    <>
      <header className="on-dark banner-in flex min-h-[190px] flex-col justify-center gap-3 rounded-[18px] bg-[linear-gradient(120deg,#0b0c0d_0%,#1a1c1e_45%,#3c4044_100%)] px-6 py-8 text-white md:px-11">
        <h1 className="text-[clamp(28px,3.4vw,38px)] leading-tight text-white">
          Hola, {usuario.nombre}
        </h1>
        <p className="text-lg text-[#e4e7ea]">
          {r.delEquipo
            ? "Esto es lo que necesita el equipo hoy."
            : "Esto es lo que tienes para hoy."}
        </p>
        <div className="flex flex-wrap gap-2.5">
          {!!publicaciones?.length && (
            <Chip href="/publicaciones?excepcion=con">
              {contar(publicaciones.length, "publicación", "publicaciones")} con
              excepción
            </Chip>
          )}
          {porResponder > 0 && (
            <Chip href="/conversaciones">
              {contar(porResponder, "conversación", "conversaciones")} sin
              responder
            </Chip>
          )}
        </div>
      </header>

      {indicadores.length > 0 && (
        <section
          aria-label="Resumen"
          data-recorrido="resumen"
          className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-5"
        >
          {indicadores.map((k) => (
            <Link key={k.titulo} href={k.href} className="rounded-xl">
              <Card className="lift h-full gap-1 border border-transparent p-5">
                <span className="text-base text-muted-foreground">
                  {k.titulo}
                </span>
                <b className="font-heading text-4xl leading-tight">{k.valor}</b>
                <span className="text-muted-foreground">{k.nota}</span>
              </Card>
            </Link>
          ))}
        </section>
      )}

      {r.atencion.length > 0 && (
        <Card
          data-recorrido="atencion"
          className="gap-1 border-l-[6px] border-primary px-4 py-5 md:px-6"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <h2 className="text-lg">
              {r.delEquipo
                ? "Requiere atención del equipo"
                : "Requiere tu atención"}
            </h2>
            <Link
              href="/tareas"
              className="font-semibold underline decoration-2 underline-offset-[5px]"
            >
              Ver todas las tareas ({tareas.length})
            </Link>
          </div>
          <ul className="divide-y">
            {r.atencion.map((a) => {
              const Icono = ICONOS[a.area]
              return (
                <li
                  key={a.titulo}
                  className="flex flex-wrap items-center gap-4 py-2"
                >
                  <span
                    aria-hidden
                    className="flex size-11 shrink-0 items-center justify-center rounded-full bg-accent text-accent-foreground"
                  >
                    <Icono className="size-5" />
                  </span>
                  <div className="min-w-[200px] flex-1">
                    <b className="block text-base">{a.titulo}</b>
                    <span className="text-muted-foreground">{a.detalle}</span>
                  </div>
                  <Link
                    href={a.href}
                    className={buttonVariants({ className: "max-sm:w-full" })}
                  >
                    {a.accion}
                  </Link>
                </li>
              )
            })}
          </ul>
        </Card>
      )}

      {(publicaciones || ofertas) && (
        <div className="grid gap-5 lg:grid-cols-2">
          {publicaciones && (
            <Bloque
              titulo="Publicaciones con excepción"
              href="/publicaciones"
              enlace="Ver todas"
            >
              {publicaciones.length === 0 && (
                <Vacio>No tienes excepciones por resolver.</Vacio>
              )}
              <ul className="divide-y">
                {publicaciones.slice(0, 4).map((p) => (
                  <Fila
                    key={p.id}
                    titulo={p.titulo}
                    detalle={`${EXCEPCIONES[p.excepcion!.tipo].titulo} · ${p.cuando}`}
                  >
                    <Badge variant={insigniaPublicacion[p.estado]}>
                      {p.estado}
                    </Badge>
                  </Fila>
                ))}
              </ul>
            </Bloque>
          )}
          {ofertas && (
            <Bloque
              titulo="Ofertas por etapa"
              href="/ofertas"
              enlace="Ver ofertas"
            >
              <ul className="flex flex-col gap-3.5">
                {ETAPAS_OFERTA.map((etapa) => {
                  const n = ofertas.filter(
                    (o) => ETAPAS_OFERTA[o.etapa] === etapa
                  ).length
                  return (
                    <li key={etapa}>
                      <div className="flex justify-between gap-3">
                        <span>{etapa}</span>
                        <b>{n}</b>
                      </div>
                      <div
                        aria-hidden
                        className="h-2.5 overflow-hidden rounded-full bg-border"
                      >
                        <div
                          className="fill-in h-full rounded-full bg-primary"
                          style={{
                            width: `${ofertas.length ? (n / ofertas.length) * 100 : 0}%`,
                          }}
                        />
                      </div>
                    </li>
                  )
                })}
              </ul>
            </Bloque>
          )}
        </div>
      )}

      {visitasHoy && (
        <Bloque titulo="Agenda de hoy" href="/agenda" enlace="Ver agenda">
          {visitasHoy.length === 0 && <Vacio>No tienes visitas hoy.</Vacio>}
          <ul className="divide-y">
            {visitasHoy.slice(0, 3).map((v) => (
              <Fila
                key={v.hora}
                titulo={`${v.hora} · ${v.inmueble}`}
                detalle={`Visita con ${v.cliente} · a cargo de ${asesorDe(v.asesor)}`}
              >
                <Badge
                  variant={v.estado === "Confirmada" ? "success" : "secondary"}
                >
                  {v.estado}
                </Badge>
              </Fila>
            ))}
          </ul>
          {restantes > 0 && (
            <Vacio>Y {contar(restantes, "visita", "visitas")} más hoy.</Vacio>
          )}
        </Bloque>
      )}
    </>
  )
}

function Enlace({ href, children }: { href: string; children: string }) {
  return (
    <Link href={href} className={buttonVariants({ variant: "outline" })}>
      {children}
    </Link>
  )
}

function Chip({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="inline-flex min-h-[34px] items-center rounded-full border border-white/30 bg-white/15 px-3.5 font-semibold hover:bg-white/25"
    >
      {children}
    </Link>
  )
}

function Bloque({
  titulo,
  href,
  enlace,
  children,
}: {
  titulo: string
  href: string
  enlace: string
  children: React.ReactNode
}) {
  return (
    <Card className="min-w-0 gap-4 p-5 md:p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h2 className="text-xl">{titulo}</h2>
        <Link
          href={href}
          className="font-semibold underline decoration-2 underline-offset-[5px]"
        >
          {enlace}
        </Link>
      </div>
      {children}
    </Card>
  )
}

function Fila({
  titulo,
  detalle,
  children,
}: {
  titulo: string
  detalle: string
  children: React.ReactNode
}) {
  return (
    <li className="flex items-center justify-between gap-3 py-2">
      <div className="min-w-0">
        <b className="block font-semibold">{titulo}</b>
        <span className="text-muted-foreground">{detalle}</span>
      </div>
      {children}
    </li>
  )
}

function Vacio({ children }: { children: React.ReactNode }) {
  return <p className="text-muted-foreground">{children}</p>
}
