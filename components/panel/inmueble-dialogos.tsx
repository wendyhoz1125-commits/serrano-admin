"use client"

import { useState } from "react"

import { Casilla, MensajeError } from "@/components/panel/campo"
import { Alert } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import {
  DialogClose,
  DialogContent,
  DialogFooter,
} from "@/components/ui/dialog"
import { Field, Label, Select } from "@/components/ui/input"
import { asesoresDe, guardarInmueble, type Inmueble } from "@/lib/inmuebles"
import { nombreCompleto, usuarios } from "@/lib/usuarios"

const SIN_ESPACIO =
  "No pudimos guardar: el navegador no tiene espacio. Quita alguna foto."

export function Reasignar({
  inmueble,
  onListo,
}: {
  inmueble: Inmueble
  onListo: (aviso: string) => void
}) {
  const equipo = usuarios.useValor()
  const hoy = equipo.find((u) => u.id === inmueble.asesor)
  const opciones = asesoresDe(equipo).filter((u) => u.id !== inmueble.asesor)
  const [elegido, setElegido] = useState(opciones[0]?.id ?? "")
  const visitas = inmueble.visitasAgendadas ?? 0
  const clientes = inmueble.interesados?.length ?? 0
  const [pasarVisitas, setPasarVisitas] = useState(true)
  const [pasarClientes, setPasarClientes] = useState(true)
  const [error, setError] = useState("")

  function guardar() {
    const nueva = opciones.find((u) => u.id === elegido)
    if (!nueva) return
    if (!guardarInmueble({ ...inmueble, asesor: nueva.id }))
      return setError(SIN_ESPACIO)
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
          {visitas > 0 && (
            <Casilla
              label={`Pasar también las visitas agendadas (${visitas})`}
              checked={pasarVisitas}
              onChange={setPasarVisitas}
            />
          )}
          {clientes > 0 && (
            <Casilla
              label={`Pasar los clientes interesados (${clientes})`}
              checked={pasarClientes}
              onChange={setPasarClientes}
            />
          )}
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
