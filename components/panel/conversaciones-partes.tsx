"use client"

/* Lo que comparten los mensajes con asesor y el chat del asistente. */
import { ArrowLeft } from "lucide-react"
import { useEffect, useRef } from "react"

import { PageHead } from "@/components/panel/page-head"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { NavTabs } from "@/components/ui/tabs"
import { permisosConversaciones } from "@/lib/conversaciones"
import { useSesion } from "@/lib/session"
import { cn } from "@/lib/utils"

/** Título y pestañas; cada quien ve las que su tipo de usuario incluye. */
export function ConversacionesCabecera({ actual }: { actual: string }) {
  const { usuario, puede } = useSesion()
  const permisos = permisosConversaciones(usuario, puede)
  const pestanas = [
    permisos.seccion && { label: "Con asesor", href: "/conversaciones" },
    permisos.asistente && {
      label: "Chat del asistente",
      href: "/conversaciones/asistente",
    },
    (permisos.asistente || permisos.reglas) && {
      label: "Reglas del asistente",
      href: "/conversaciones/reglas",
    },
  ].filter((p) => !!p)
  return (
    <>
      <PageHead
        title="Conversaciones"
        subtitle={
          actual === "/conversaciones"
            ? "Mensajes de clientes que piden hablar con un asesor."
            : "Lo que los clientes hablan con el asistente y cómo debe responderles."
        }
      />
      {pestanas.length > 1 && (
        <NavTabs label="Conversaciones" actual={actual} items={pestanas} />
      )}
    </>
  )
}

/** Lista a la izquierda y conversación a la derecha. En pantallas pequeñas se
    ve una de las dos. */
export function Bandeja({
  buscar,
  placeholder,
  onBuscar,
  lista,
  vacio,
  abierta,
  children,
}: {
  buscar: string
  placeholder: string
  onBuscar: (texto: string) => void
  lista: React.ReactNode[]
  vacio: string
  /** La persona ya eligió una conversación. */
  abierta: boolean
  children?: React.ReactNode
}) {
  return (
    <Card className="grid gap-0 p-0 lg:min-h-[600px] lg:grid-cols-[340px_minmax(0,1fr)]">
      <div
        className={cn(
          "flex min-w-0 flex-col lg:border-r lg:border-border",
          abierta && "max-lg:hidden"
        )}
      >
        <div className="border-b border-border p-3.5">
          <Input
            type="search"
            aria-label={placeholder}
            placeholder={placeholder}
            value={buscar}
            onChange={(e) => onBuscar(e.target.value)}
          />
        </div>
        {lista.length ? (
          <ul className="flex flex-col lg:max-h-[640px] lg:overflow-y-auto">
            {lista}
          </ul>
        ) : (
          <p className="p-4 text-sm text-muted-foreground">{vacio}</p>
        )}
      </div>
      <div className={cn("flex min-w-0 flex-col", !abierta && "max-lg:hidden")}>
        {children}
      </div>
    </Card>
  )
}

export function FilaBandeja({
  nombre,
  hora,
  texto,
  actual,
  onElegir,
  children,
}: {
  nombre: string
  hora: string
  texto: string
  actual: boolean
  onElegir: () => void
  /** Insignias. */
  children?: React.ReactNode
}) {
  return (
    <li className="border-b border-border last:border-0">
      <button
        type="button"
        aria-current={actual || undefined}
        onClick={onElegir}
        className={cn(
          "flex w-full cursor-pointer flex-col gap-1 px-4 py-3.5 text-left text-sm outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset",
          actual && "lg:bg-accent"
        )}
      >
        <span className="flex w-full items-baseline justify-between gap-3">
          <b className="truncate">{nombre}</b>
          <span className="shrink-0 text-muted-foreground">{hora}</span>
        </span>
        <span className="line-clamp-2 text-muted-foreground">{texto}</span>
        {children && <span className="flex flex-wrap gap-2">{children}</span>}
      </button>
    </li>
  )
}

export function CabeceraChat({
  nombre,
  detalle,
  onVolver,
  children,
}: {
  nombre: string
  detalle: React.ReactNode
  onVolver: () => void
  /** Botones. */
  children?: React.ReactNode
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-4">
      <div className="flex min-w-0 items-center gap-3">
        <Button
          variant="outline"
          size="icon-sm"
          className="lg:hidden"
          aria-label="Volver a la lista"
          onClick={onVolver}
        >
          <ArrowLeft aria-hidden />
        </Button>
        <Avatar size="lg" aria-hidden>
          <AvatarFallback className="font-bold text-foreground">
            {nombre
              .split(" ")
              .slice(0, 2)
              .map((p) => p.charAt(0))
              .join("")}
          </AvatarFallback>
        </Avatar>
        <div className="flex min-w-0 flex-col">
          <h2 className="font-sans text-base font-semibold">{nombre}</h2>
          <span className="text-sm text-muted-foreground">{detalle}</span>
        </div>
      </div>
      <div className="flex flex-wrap gap-2.5">{children}</div>
    </div>
  )
}

/** Los mensajes; siempre empieza por lo más reciente. */
export function Hilo({
  cuantos,
  children,
}: {
  cuantos: number
  children: React.ReactNode
}) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const e = ref.current
    if (e) e.scrollTop = e.scrollHeight
  }, [cuantos])
  return (
    <div
      ref={ref}
      role="log"
      aria-label="Mensajes"
      tabIndex={0}
      className="flex max-h-[520px] min-h-60 flex-1 flex-col gap-3.5 overflow-y-auto bg-muted p-4 outline-none focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset lg:max-h-[640px]"
    >
      {children}
    </div>
  )
}

export function Burbuja({
  lado,
  firma,
  oscura,
  children,
}: {
  lado: "izquierda" | "derecha"
  firma: string
  oscura?: boolean
  children: React.ReactNode
}) {
  return (
    <div
      className={cn(
        "flex max-w-[85%] flex-col gap-1 rounded-xl px-4 py-2.5",
        lado === "derecha" ? "self-end" : "self-start",
        oscura
          ? "bg-primary text-primary-foreground"
          : "bg-card ring-1 ring-foreground/10"
      )}
    >
      <span className="break-words whitespace-pre-line">{children}</span>
      <span className={cn("text-sm", !oscura && "text-muted-foreground")}>
        {firma}
      </span>
    </div>
  )
}
