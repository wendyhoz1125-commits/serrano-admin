"use client"

import { useState } from "react"

import { Casilla, Etiqueta, MensajeError } from "@/components/panel/campo"
import { Alert } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import {
  DialogClose,
  DialogContent,
  DialogFooter,
} from "@/components/ui/dialog"
import { Field, Label, Select } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import {
  asesoresDe,
  conDisponibilidad,
  disponibilidadesDe,
  guardarInmueble,
  OFERTA_PENDIENTE,
  type Disponibilidad,
  type Inmueble,
} from "@/lib/inmuebles"
import { nombreCompleto, usuarios } from "@/lib/usuarios"

const SIN_ESPACIO =
  "No pudimos guardar: el navegador no tiene espacio. Quita alguna foto."

export function CambiarDisponibilidad({
  inmueble,
  onListo,
}: {
  inmueble: Inmueble
  onListo: (aviso: string) => void
}) {
  const opciones = disponibilidadesDe(inmueble)
  const [nueva, setNueva] = useState<Disponibilidad>(inmueble.disponibilidad)
  const [nota, setNota] = useState(inmueble.nota ?? "")
  const [error, setError] = useState("")
  const bloqueado = nueva === "Vendido" && !!inmueble.ofertaEnRevision

  function guardar() {
    if (bloqueado) return setError(OFERTA_PENDIENTE)
    const guardado = guardarInmueble({
      ...conDisponibilidad(inmueble, nueva),
      nota: nota.trim() || undefined,
    })
    if (!guardado) return setError(SIN_ESPACIO)
    onListo(`Guardamos la disponibilidad: ${nueva}.`)
  }

  return (
    <DialogContent
      title="Cambiar disponibilidad"
      description={`${inmueble.titulo} · hoy está ${inmueble.disponibilidad}.`}
    >
      <Field>
        <Label htmlFor="disponibilidad">Nueva disponibilidad</Label>
        <Select
          id="disponibilidad"
          aria-invalid={!!error}
          aria-describedby={error ? "disponibilidad-error" : undefined}
          value={nueva}
          onChange={(e) => {
            setNueva(e.target.value as Disponibilidad)
            setError("")
          }}
        >
          {opciones.map((d) => (
            <option key={d}>{d}</option>
          ))}
        </Select>
        <MensajeError id="disponibilidad-error">{error}</MensajeError>
      </Field>
      <Field>
        <Label htmlFor="nota">
          <Etiqueta texto="Nota interna (opcional)" />
        </Label>
        <Textarea
          id="nota"
          rows={3}
          placeholder="Solo la ve el equipo de Serrano"
          value={nota}
          onChange={(e) => setNota(e.target.value)}
        />
      </Field>
      <Alert variant="info">
        Con <b>Vendido</b>, <b>Arrendado</b> o <b>Retirado</b> el inmueble deja
        de verse en el sitio y en los portales.
        {inmueble.ofertaEnRevision && ` ${OFERTA_PENDIENTE}`}
      </Alert>
      <DialogFooter>
        <DialogClose render={<Button variant="outline" />}>
          Cancelar
        </DialogClose>
        <Button onClick={guardar}>Guardar disponibilidad</Button>
      </DialogFooter>
    </DialogContent>
  )
}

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
