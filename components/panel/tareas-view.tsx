"use client"

/* Una sola bandeja con lo que espera al equipo. */
import { ListChecks } from "lucide-react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { useState } from "react"

import { EmptyState } from "@/components/panel/empty-state"
import { PageHead } from "@/components/panel/page-head"
import { SinPermiso } from "@/components/panel/sin-permiso"
import { Alert } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button, buttonVariants } from "@/components/ui/button"
import { Select } from "@/components/ui/input"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { configuracion, habiles } from "@/lib/configuracion"
import {
  MODULOS,
  reasignarVencidas,
  textoPlazo,
  useTareas,
  type Modulo,
} from "@/lib/tareas"
import { nombreCompleto, usuarios } from "@/lib/usuarios"

type Vista = "todas" | "vencidas" | Modulo

export function TareasView() {
  const { lista, modulos, delEquipo } = useTareas()
  const equipo = usuarios.useValor()
  const plazo = habiles(configuracion.useValor().plazos.asesor[0])
  const pedido = useSearchParams().get("modulo")
  const [vista, setVista] = useState<Vista>(
    modulos.find((m) => m === pedido) ?? "todas"
  )
  const [persona, setPersona] = useState("")
  const [orden, setOrden] = useState("vence")
  const [aviso, setAviso] = useState("")

  if (!modulos.length) return <SinPermiso seccion="Mis tareas" />

  const nombre = (id: string) => {
    const u = equipo.find((x) => x.id === id)
    return u ? nombreCompleto(u) : "Sin asignar"
  }
  const personas = [...new Set(lista.map((t) => t.asesor))]
  const suyas = lista.filter((t) => !persona || t.asesor === persona)
  const en = (v: Vista) =>
    suyas.filter(
      (t) => v === "todas" || (v === "vencidas" ? t.vencida : t.modulo === v)
    )
  const visibles = en(vista).sort(
    (a, b) => a.vence.localeCompare(b.vence) * (orden === "vence" ? 1 : -1)
  )
  const vistas: [Vista, string][] = [
    ["todas", "Todas"],
    ["vencidas", "Vencidas"],
    ...modulos.map((m): [Vista, string] => [m, MODULOS[m]]),
  ]
  const vencidas = en("vencidas").length

  return (
    <>
      <PageHead
        title="Mis tareas"
        subtitle="Todo lo pendiente en una sola bandeja."
        actions={
          <Badge variant="info">
            {suyas.length} {suyas.length === 1 ? "pendiente" : "pendientes"}
          </Badge>
        }
      />
      {aviso && <Alert variant="success">{aviso}</Alert>}
      <Tabs value={vista} onValueChange={(v) => setVista(v as Vista)}>
        <TabsList aria-label="Tipo de tarea">
          {vistas.map(([valor, texto]) => (
            <TabsTrigger key={valor} value={valor}>
              {texto} · {en(valor).length}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
      <div className="flex flex-wrap items-center gap-3">
        {delEquipo && (
          <Select
            aria-label="Persona"
            className="h-9 w-full sm:w-64"
            value={persona}
            onChange={(e) => setPersona(e.target.value)}
          >
            <option value="">Todo el equipo</option>
            {personas.map((id) => (
              <option key={id} value={id}>
                {nombre(id)}
              </option>
            ))}
          </Select>
        )}
        <Select
          aria-label="Orden"
          className="h-9 w-full sm:w-64"
          value={orden}
          onChange={(e) => setOrden(e.target.value)}
        >
          <option value="vence">Vence primero</option>
          <option value="recientes">Más recientes</option>
        </Select>
      </div>
      {visibles.length === 0 ? (
        <EmptyState icon={ListChecks} title="No hay tareas aquí">
          Cuando algo necesite al equipo, aparece en esta lista.
        </EmptyState>
      ) : (
        <Table label="Tareas">
          <TableHeader>
            <TableRow>
              <TableHead>Tarea</TableHead>
              <TableHead>Módulo</TableHead>
              {delEquipo && <TableHead>Asesor</TableHead>}
              <TableHead>Estado</TableHead>
              <TableHead>Plazo</TableHead>
              <TableHead>
                <span className="sr-only">Acciones</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {visibles.map((t) => (
              <TableRow key={t.id}>
                <TableCell className="min-w-[240px] whitespace-normal">
                  <b className="block">{t.titulo}</b>
                  <span className="text-muted-foreground">{t.detalle}</span>
                </TableCell>
                <TableCell>{MODULOS[t.modulo]}</TableCell>
                {delEquipo && <TableCell>{nombre(t.asesor)}</TableCell>}
                <TableCell>
                  <Badge variant={t.vencida ? "destructive" : "info"}>
                    {t.vencida ? "Vencida" : "Pendiente"}
                  </Badge>
                </TableCell>
                <TableCell className="whitespace-nowrap">
                  {textoPlazo(t)}
                </TableCell>
                <TableCell className="text-right">
                  <Link
                    href={t.href}
                    aria-label={`${t.accion}: ${t.titulo}`}
                    className={buttonVariants({
                      variant: t.vencida ? "default" : "outline",
                      size: "sm",
                    })}
                  >
                    {t.accion}
                  </Link>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
      <p className="text-sm text-muted-foreground">
        Tienes {plazo} para cada tarea. Si se vence, pasa sola a otro asesor y
        sale en Notificaciones.
      </p>
      {delEquipo && vencidas > 0 && (
        <Button
          variant="ghost"
          className="h-auto min-h-8 self-start whitespace-normal"
          onClick={() => {
            const n = reasignarVencidas(suyas)
            setAviso(
              `${n === 1 ? "Pasó 1 tarea vencida" : `Pasaron ${n} tareas vencidas`} a otro responsable y quedó el aviso. (Modo de prueba.)`
            )
          }}
        >
          Modo de prueba: se reasignan las vencidas
        </Button>
      )}
    </>
  )
}
