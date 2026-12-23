"use client"

/* Las mismas acciones de los inmuebles: ver ficha, editar y reasignar. */
import { EllipsisVertical, Eye, Pencil, UserRound, History } from "lucide-react"
import Link from "next/link"
import { useState } from "react"

import { CampoMotivo } from "@/components/panel/campo-motivo"
import { MensajeError } from "@/components/panel/campo"
import { Alert } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import {
  DialogClose,
  DialogContent,
  DialogFooter,
} from "@/components/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Field, Label, Select } from "@/components/ui/input"
import { Tip } from "@/components/ui/tooltip"
import { asesoresDe } from "@/lib/inmuebles"
import {
  guardarProyecto,
  permisosProyectos,
  type Proyecto,
} from "@/lib/proyectos"
import { useSesion } from "@/lib/session"
import { nombreCompleto, usuarios } from "@/lib/usuarios"

const opcion = "cursor-pointer gap-2 px-2 py-2"

export function AccionesProyecto({
  proyecto: p,
  conFicha,
  className,
  onReasignar,
}: {
  proyecto: Proyecto
  /** En la tabla no hay botón aparte para abrir la ficha. */
  conFicha?: boolean
  className?: string
  onReasignar: () => void
}) {
  const { usuario: yo, puede } = useSesion()
  const permisos = permisosProyectos(yo, puede)
  const editar = permisos.modificar(p)

  return (
    <DropdownMenu>
      <Tip label="Acciones">
        <DropdownMenuTrigger
          render={
            <Button
              variant="outline"
              size="icon-sm"
              className={className}
              aria-label={`Acciones de ${p.nombre}`}
            />
          }
        >
          <EllipsisVertical aria-hidden />
        </DropdownMenuTrigger>
      </Tip>
      <DropdownMenuContent align="end" className="w-60">
        {conFicha && (
          <DropdownMenuItem
            className={opcion}
            render={<Link href={`/proyectos/ficha?id=${p.id}`} />}
          >
            <Eye aria-hidden />
            Ver ficha
          </DropdownMenuItem>
        )}
        {editar && (
          <DropdownMenuItem
            className={opcion}
            render={<Link href={`/proyectos/modificar?id=${p.id}`} />}
          >
            <Pencil aria-hidden />
            Editar
          </DropdownMenuItem>
        )}
        {permisos.asignar && (
          <DropdownMenuItem className={opcion} onClick={onReasignar}>
            <UserRound aria-hidden />
            Reasignar
          </DropdownMenuItem>
        )}
        <DropdownMenuItem
          className={opcion}
          render={<Link href={`/proyectos/trazabilidad?id=${p.id}`} />}
        >
          <History aria-hidden />
          Trazabilidad
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export function ReasignarProyecto({
  proyecto,
  onListo,
}: {
  proyecto: Proyecto
  onListo: (aviso: string) => void
}) {
  const equipo = usuarios.useValor()
  const hoy = equipo.find((u) => u.id === proyecto.asesor)
  const opciones = asesoresDe(equipo).filter((u) => u.id !== proyecto.asesor)
  const [elegido, setElegido] = useState(opciones[0]?.id ?? "")
  const [motivo, setMotivo] = useState("")
  const [error, setError] = useState("")

  function guardar() {
    const nueva = opciones.find((u) => u.id === elegido)
    if (!nueva) return
    if (!motivo.trim()) return setError("Escribe por qué haces el cambio.")
    if (!guardarProyecto({ ...proyecto, asesor: nueva.id }, motivo))
      return setError("No pudimos guardar: el navegador no tiene espacio.")
    onListo(
      `Ahora la asesoría la lleva ${nombreCompleto(nueva)}. (Modo de prueba: no se envían avisos.)`
    )
  }

  return (
    <DialogContent
      title="Reasignar la asesoría"
      description={
        hoy
          ? `Hoy la lleva ${nombreCompleto(hoy)}.`
          : "Hoy no tiene a nadie asignado."
      }
    >
      {!opciones.length ? (
        <p className="text-muted-foreground">
          No hay otra persona activa que pueda llevar la asesoría.
        </p>
      ) : (
        <>
          <Field>
            <Label htmlFor="asignada">Nueva persona asignada</Label>
            <Select
              id="asignada"
              value={elegido}
              onChange={(e) => setElegido(e.target.value)}
            >
              {opciones.map((u) => (
                <option key={u.id} value={u.id}>
                  {nombreCompleto(u)}
                </option>
              ))}
            </Select>
          </Field>
          <CampoMotivo
            id="motivo-asesor"
            value={motivo}
            onChange={(v) => {
              setMotivo(v)
              setError("")
            }}
          />
          <Alert variant="info">La persona asignada recibe un aviso.</Alert>
          <MensajeError id="asignada-error">{error}</MensajeError>
        </>
      )}
      <DialogFooter>
        <DialogClose render={<Button variant="outline" />}>
          Cancelar
        </DialogClose>
        <Button disabled={!opciones.length} onClick={guardar}>
          Reasignar
        </Button>
      </DialogFooter>
    </DialogContent>
  )
}
