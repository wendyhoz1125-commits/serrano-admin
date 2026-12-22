"use client"

/* Lo que pasó con los casos que ve cada persona. */
import {
  Bell,
  CalendarDays,
  FileText,
  Landmark,
  MessageCircle,
  Tag,
  Users,
  Warehouse,
  type LucideIcon,
} from "lucide-react"
import Link from "next/link"
import { useState } from "react"

import { Filtro } from "@/components/panel/clientes-view"
import { Alternar } from "@/components/panel/configuracion-partes"
import { VER } from "@/components/panel/configuracion-pestanas"
import { EmptyState } from "@/components/panel/empty-state"
import { PageHead } from "@/components/panel/page-head"
import { Badge } from "@/components/ui/badge"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import {
  grupoDe,
  TEMAS,
  useNotificaciones,
  type Notificacion,
  type Tema,
} from "@/lib/notificaciones"
import { useSesion } from "@/lib/session"
import { cn } from "@/lib/utils"

const ICONOS: Record<Tema, LucideIcon> = {
  publicaciones: FileText,
  ofertas: Tag,
  solicitudes: Landmark,
  visitas: CalendarDays,
  conversaciones: MessageCircle,
  clientes: Users,
  inmuebles: Warehouse,
}

export function Notificaciones() {
  const { puede } = useSesion()
  const { lista, sinLeer, marcar } = useNotificaciones()
  const [vista, setVista] = useState<"todas" | "sin">("todas")
  const [elegido, setTema] = useState("")

  const temas = (Object.keys(TEMAS) as Tema[]).filter((t) =>
    lista.some((n) => n.tema === t)
  )
  const tema = temas.find((t) => t === elegido) ?? ""
  const nuevas = new Set(sinLeer.map((n) => n.id))
  const visibles = (vista === "sin" ? sinLeer : lista).filter(
    (n) => !tema || n.tema === tema
  )
  const verTodas = (
    <Button
      onClick={() => {
        setVista("todas")
        setTema("")
      }}
    >
      Ver todas
    </Button>
  )

  return (
    <>
      <PageHead
        title="Notificaciones"
        subtitle="Lo que pasó con los casos que ves en el panel."
        actions={
          <>
            {puede(VER) && (
              <Link
                href="/configuracion/avisos"
                className={buttonVariants({ variant: "outline" })}
              >
                Configurar avisos
              </Link>
            )}
            {sinLeer.length > 0 && (
              <Button
                variant="outline"
                onClick={() => marcar(sinLeer.map((n) => n.id))}
              >
                Marcar todo como leído
              </Button>
            )}
          </>
        }
      />
      {lista.length === 0 ? (
        <EmptyState icon={Bell} title="No tienes notificaciones">
          Cuando pase algo nuevo con tus casos, lo verás aquí.
        </EmptyState>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Alternar
              label="Qué notificaciones ver"
              valor={vista}
              onChange={setVista}
              opciones={[
                ["todas", `Todas · ${lista.length}`],
                ["sin", `Sin leer · ${sinLeer.length}`],
              ]}
            />
            {temas.length > 1 && (
              <Filtro
                label="Tema"
                todos="Todos los temas"
                valor={tema}
                opciones={temas.map((t) => [t, TEMAS[t]])}
                onChange={setTema}
              />
            )}
          </div>
          {visibles.length === 0 ? (
            <EmptyState
              icon={Bell}
              title={
                tema
                  ? `No tienes nada sin leer de ${TEMAS[tema]}`
                  : "No tienes notificaciones sin leer"
              }
              actions={verTodas}
            >
              Cuando pase algo nuevo con tus casos, lo verás aquí.
            </EmptyState>
          ) : (
            (["Hoy", "Ayer", "Antes"] as const).map((grupo) => {
              const suyas = visibles.filter((n) => grupoDe(n) === grupo)
              return (
                suyas.length > 0 && (
                  <section
                    key={grupo}
                    aria-label={grupo}
                    className="flex flex-col gap-3"
                  >
                    <h2 className="text-[22px]">{grupo}</h2>
                    <Card className="gap-0 overflow-hidden p-0">
                      <ul className="divide-y">
                        {suyas.map((n) => (
                          <Fila
                            key={n.id}
                            n={n}
                            nueva={nuevas.has(n.id)}
                            alAbrir={() => marcar([n.id])}
                          />
                        ))}
                      </ul>
                    </Card>
                  </section>
                )
              )
            })
          )}
        </>
      )}
    </>
  )
}

/** Toda la fila abre el caso y la marca como leída. */
function Fila({
  n,
  nueva,
  alAbrir,
}: {
  n: Notificacion
  nueva: boolean
  alAbrir: () => void
}) {
  const Icono = ICONOS[n.tema]
  return (
    <li
      className={cn(
        "relative flex flex-wrap items-center gap-x-4 gap-y-3 px-4 py-4 transition-[background-color,filter] hover:bg-muted active:brightness-95 md:px-5",
        nueva && "bg-accent hover:bg-accent hover:brightness-95"
      )}
    >
      <span
        aria-hidden
        className={cn(
          "flex size-11 shrink-0 items-center justify-center rounded-full border bg-background",
          nueva && "border-primary bg-primary text-primary-foreground"
        )}
      >
        <Icono className="size-5" />
      </span>
      <div className="min-w-0 flex-1 basis-52">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
          <Link
            href={n.href}
            onClick={alAbrir}
            className={cn(
              "text-base after:absolute after:inset-0",
              nueva ? "font-bold" : "font-semibold"
            )}
          >
            {n.titulo}
          </Link>
          {nueva && <Badge variant="info">Nueva</Badge>}
        </div>
        <p className="text-base">{n.detalle}</p>
        <span className="text-sm text-muted-foreground">
          {[TEMAS[n.tema], n.cuando].filter(Boolean).join(" · ")}
        </span>
      </div>
      <span
        aria-hidden
        className={buttonVariants({
          variant: "outline",
          size: "sm",
          className: "max-sm:ml-15",
        })}
      >
        Ver
      </span>
    </li>
  )
}
