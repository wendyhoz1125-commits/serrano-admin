"use client"

/* Asignar o cambiar el asesor de una publicación desde la lista. */
import { useState } from "react"

import { MensajeError } from "@/components/panel/campo"
import { CampoMotivo } from "@/components/panel/campo-motivo"
import { Alert } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import {
  DialogClose,
  DialogContent,
  DialogFooter,
} from "@/components/ui/dialog"
import { Field, Label, Select } from "@/components/ui/input"
import type { Publicacion } from "@/lib/casos"
import { asesoresDe } from "@/lib/inmuebles"
import { guardarEquipo } from "@/lib/publicar"
import { useSesion } from "@/lib/session"
import { nombreCompleto, usuarios } from "@/lib/usuarios"

export function AsignarAsesor({
  p,
  onListo,
}: {
  p: Publicacion
  onListo: (aviso: string) => void
}) {
  const { usuario } = useSesion()
  const equipo = usuarios.useValor()
  const hoy = equipo.find((u) => u.id === p.asesor)
  const opciones = asesoresDe(equipo).filter((u) => u.id !== p.asesor)
  const [elegido, setElegido] = useState(opciones[0]?.id ?? "")
  const [motivo, setMotivo] = useState("")
  const [error, setError] = useState("")

  function guardar() {
    const nueva = opciones.find((u) => u.id === elegido)
    if (!nueva) return
    /* La primera asignación no corrige nada: no pide motivo. */
    if (hoy && !motivo.trim())
      return setError("Escribe por qué haces el cambio.")
    if (
      !guardarEquipo(
        p,
        { asesor: nueva.id },
        usuario ? nombreCompleto(usuario) : "Equipo Serrano",
        motivo
      )
    )
      return setError("No pudimos guardar: el navegador no tiene espacio.")
    onListo(
      `${p.titulo}: ahora la lleva ${nombreCompleto(nueva)}. (Modo de prueba: no se envían avisos.)`
    )
  }

  return (
    <DialogContent
      title="Asignar asesor"
      description={`${p.titulo}. ${hoy ? `Hoy la lleva ${nombreCompleto(hoy)}.` : "Hoy no tiene a nadie asignado."}`}
    >
      {!opciones.length ? (
        <p className="text-muted-foreground">
          No hay otra persona activa que pueda llevar la publicación.
        </p>
      ) : (
        <>
          <Field>
            <Label htmlFor="asesor-publicacion">Asesor</Label>
            <Select
              id="asesor-publicacion"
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
          {hoy && (
            <CampoMotivo
              id="motivo-asesor"
              value={motivo}
              onChange={(v) => {
                setMotivo(v)
                setError("")
              }}
            />
          )}
          <Alert variant="info">La persona asignada recibe un aviso.</Alert>
          <MensajeError id="asesor-publicacion-error">{error}</MensajeError>
        </>
      )}
      <DialogFooter>
        <DialogClose render={<Button variant="outline" />}>
          Cancelar
        </DialogClose>
        <Button disabled={!opciones.length} onClick={guardar}>
          Asignar
        </Button>
      </DialogFooter>
    </DialogContent>
  )
}
