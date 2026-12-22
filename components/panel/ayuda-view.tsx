"use client"

/* Respuestas cortas para usar el panel, según lo que ve cada persona. */
import { ChevronDown, CircleHelp } from "lucide-react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { useState } from "react"

import { Filtro } from "@/components/panel/clientes-view"
import { EmptyState } from "@/components/panel/empty-state"
import { PageHead } from "@/components/panel/page-head"
import { llano } from "@/components/panel/publicacion-trazabilidad"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { TEMAS_AYUDA, type Pregunta } from "@/lib/ayuda"
import { digitos } from "@/lib/clientes"
import { configuracion } from "@/lib/configuracion"
import { ADMINISTRADOR } from "@/lib/permisos"
import { useSesion } from "@/lib/session"
import { nombreCompleto, usuarios } from "@/lib/usuarios"

type Resuelta = Omit<Pregunta, "respuesta"> & {
  respuesta: string
  tema: string
}

const rutaTema = (id: string) => `/ayuda?tema=${id}`

export function Ayuda() {
  const { puede } = useSesion()
  const config = configuracion.useValor()
  const router = useRouter()
  const pedido = useSearchParams().get("tema")
  const [buscar, setBuscar] = useState("")

  const temas = TEMAS_AYUDA.filter((t) => !t.ve || t.ve(puede)).map((t) => ({
    ...t,
    preguntas: t.preguntas
      .filter((p) => !p.permiso || puede(p.permiso))
      .map((p): Resuelta => ({
        ...p,
        tema: t.nombre,
        respuesta:
          typeof p.respuesta === "string" ? p.respuesta : p.respuesta(config),
      })),
  }))
  const actual = temas.find((t) => t.id === pedido) ?? temas[0]
  const buscado = buscar.trim()
  const palabras = llano(buscado).split(/\s+/)
  const halladas = !buscado
    ? []
    : temas
        .flatMap((t) => t.preguntas)
        .filter((p) => {
          const texto = llano(`${p.tema} ${p.pregunta} ${p.respuesta}`)
          return palabras.every((x) => texto.includes(x))
        })

  return (
    <>
      <PageHead
        title="Ayuda"
        subtitle="Respuestas cortas para usar el panel."
      />
      <Input
        type="search"
        aria-label="Buscar en la ayuda"
        placeholder="Escribe tu duda, por ejemplo: contraseña"
        className="h-9"
        value={buscar}
        onChange={(e) => setBuscar(e.target.value)}
      />
      <p className="sr-only" role="status">
        {buscado && `${halladas.length} respuestas`}
      </p>
      {!buscado ? (
        <div className="flex flex-col gap-5 lg:flex-row lg:gap-8">
          <nav
            aria-label="Temas de ayuda"
            className="hidden w-60 shrink-0 flex-col gap-1 lg:flex"
          >
            {temas.map((t) => (
              <Link
                key={t.id}
                href={rutaTema(t.id)}
                replace
                scroll={false}
                aria-current={t === actual ? "true" : undefined}
                className="rounded-lg px-3 py-2.5 text-base font-medium transition-colors hover:bg-muted aria-[current=true]:bg-accent aria-[current=true]:font-semibold"
              >
                {t.nombre}
              </Link>
            ))}
          </nav>
          <div className="lg:hidden">
            <Filtro
              label="Tema"
              valor={actual.id}
              opciones={temas.map((t) => [t.id, t.nombre])}
              onChange={(id) => router.replace(rutaTema(id), { scroll: false })}
            />
          </div>
          <section
            aria-labelledby="tema-ayuda"
            className="flex min-w-0 flex-1 flex-col gap-3.5"
          >
            <h2 id="tema-ayuda" className="text-[22px]">
              {actual.nombre}
            </h2>
            <Preguntas key={actual.id} lista={actual.preguntas} />
          </section>
        </div>
      ) : halladas.length ? (
        <section aria-label="Resultados" className="flex flex-col gap-3.5">
          <h2 className="text-[22px] break-words">
            {halladas.length}{" "}
            {halladas.length === 1 ? "respuesta" : "respuestas"} para «{buscado}
            »
          </h2>
          <Preguntas key={buscado} lista={halladas} conTema />
        </section>
      ) : (
        <EmptyState
          icon={CircleHelp}
          title={`No encontramos «${buscado}» en la ayuda`}
          actions={<Button onClick={() => setBuscar("")}>Ver los temas</Button>}
        >
          Prueba con otra palabra o mira los temas.
        </EmptyState>
      )}
      <Contacto />
    </>
  )
}

/** Solo una abierta a la vez; la primera llega abierta. */
function Preguntas({
  lista,
  conTema,
}: {
  lista: Resuelta[]
  conTema?: boolean
}) {
  return (
    <Card className="gap-0 divide-y overflow-hidden p-0">
      {lista.map((p, n) => (
        <details
          key={p.pregunta}
          name="ayuda"
          open={n === 0}
          className="group/p"
        >
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-4 py-4 transition-colors hover:bg-muted group-open/p:hover:bg-transparent focus-visible:-outline-offset-3 md:px-6 [&::-webkit-details-marker]:hidden">
            <span className="flex flex-col gap-0.5">
              {conTema && (
                <span className="text-sm text-muted-foreground">{p.tema}</span>
              )}
              <b className="text-base font-semibold">{p.pregunta}</b>
            </span>
            <ChevronDown
              aria-hidden
              className="size-[18px] shrink-0 group-open/p:rotate-180"
            />
          </summary>
          <div className="flex flex-col items-start gap-3.5 px-4 pb-5 md:px-6">
            <p className="max-w-[680px] text-base">{p.respuesta}</p>
            {p.enlace && (
              <Link
                href={p.enlace.href}
                className={buttonVariants({ variant: "outline", size: "sm" })}
              >
                {p.enlace.texto}
              </Link>
            )}
          </div>
        </details>
      ))}
    </Card>
  )
}

/** Quien administra el panel; no aparece si no hay otra persona a quien escribir. */
function Contacto() {
  const { usuario } = useSesion()
  const admin = usuarios
    .useValor()
    .find(
      (u) =>
        u.tipos.includes(ADMINISTRADOR) &&
        u.estado === "Activo" &&
        u.id !== usuario?.id
    )
  if (!admin) return null
  const whatsapp = digitos(
    admin.numeroWhatsapp || (admin.whatsapp ? admin.movil : "")
  )
  return (
    <Card className="flex-row flex-wrap items-center justify-between gap-x-6 gap-y-4 p-5 md:p-6">
      <div className="flex flex-col gap-1">
        <h2 className="text-xl">¿No encontraste la respuesta?</h2>
        <p className="text-base text-muted-foreground">
          Escríbele a quien administra el panel: {nombreCompleto(admin)}.
        </p>
      </div>
      <div className="flex flex-wrap gap-3 max-sm:w-full">
        {whatsapp && (
          <a
            href={`https://wa.me/${whatsapp}`}
            target="_blank"
            rel="noreferrer"
            aria-label="Escribir por WhatsApp (se abre en otra pestaña)"
            className={buttonVariants({ variant: "outline" })}
          >
            Escribir por WhatsApp
          </a>
        )}
        <a
          href={`mailto:${admin.correo}?subject=${encodeURIComponent("Ayuda con el panel")}`}
          className={buttonVariants({ variant: "outline" })}
        >
          Enviar correo
        </a>
      </div>
    </Card>
  )
}
