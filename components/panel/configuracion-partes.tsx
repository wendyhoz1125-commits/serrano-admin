"use client"

/* Lo que comparten las pestañas de Configuración: guardar con motivo,
   en un formulario completo o en una ventana. */
import { useState } from "react"

import { CampoMotivo } from "@/components/panel/campo-motivo"
import { MensajeError } from "@/components/panel/campo"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
} from "@/components/ui/dialog"
import { configuracion, type Configuracion } from "@/lib/configuracion"
import { anotarAjuste } from "@/lib/historial-ajustes"
import { useSesion } from "@/lib/session"
import { nombreCompleto } from "@/lib/usuarios"

export type Pestana = {
  config: Configuracion
  edita: boolean
  onListo: (aviso: string) => void
}

/** `[campo, ahora, antes]` */
export type Cambio = [campo: string, despues: string, antes: string]

const SIN_ESPACIO = "No pudimos guardar: el navegador no tiene espacio."

/** Guarda una parte y la anota. Devuelve el error, si lo hay. */
export function useGuardarConfig() {
  const { usuario } = useSesion()
  return (
    parte: Partial<Configuracion>,
    accion: string,
    cambios: Cambio[],
    motivo = ""
  ): string | undefined => {
    const listo =
      configuracion.guardar({ ...configuracion.leer(), ...parte }) &&
      anotarAjuste(
        "configuracion",
        usuario ? nombreCompleto(usuario) : "Equipo Serrano",
        accion,
        cambios.filter(([, ahora, antes]) => ahora !== antes),
        motivo
      )
    return listo ? undefined : SIN_ESPACIO
  }
}

export const Nota = ({ children }: { children: React.ReactNode }) => (
  <p className="max-w-4xl text-muted-foreground">{children}</p>
)

/** Formulario que se guarda completo. */
export function FormularioConfig({
  edita,
  cambiado,
  onGuardar,
  onDescartar,
  children,
}: {
  edita: boolean
  cambiado: boolean
  /** Devuelve el error, si lo hay. */
  onGuardar: (motivo: string) => string | undefined
  onDescartar: () => void
  children: React.ReactNode
}) {
  const [motivo, setMotivo] = useState("")
  const [error, setError] = useState<string>()
  return (
    <form
      noValidate
      className="flex flex-col gap-5"
      onChange={() => setError(undefined)}
      onSubmit={(e) => {
        e.preventDefault()
        setError(
          motivo.trim() ? onGuardar(motivo) : "Escribe por qué haces el cambio."
        )
      }}
    >
      <fieldset disabled={!edita} className="flex min-w-0 flex-col gap-5">
        {children}
      </fieldset>
      {edita ? (
        <Card className="gap-3 px-5 py-3">
          {cambiado && (
            <CampoMotivo
              id="motivo-config"
              value={motivo}
              onChange={setMotivo}
            />
          )}
          <MensajeError id="config-error">{error}</MensajeError>
          <div className="flex flex-wrap items-center justify-end gap-2.5">
            <p className="mr-auto text-sm text-muted-foreground">
              {cambiado
                ? "Tienes cambios sin guardar."
                : "No hay cambios por guardar."}
            </p>
            <Button
              type="button"
              variant="outline"
              disabled={!cambiado}
              onClick={() => {
                onDescartar()
                setMotivo("")
                setError(undefined)
              }}
            >
              Descartar cambios
            </Button>
            <Button type="submit" disabled={!cambiado}>
              Guardar cambios
            </Button>
          </div>
        </Card>
      ) : (
        <SoloLectura />
      )}
    </form>
  )
}

export const SoloLectura = () => (
  <Nota>
    Tu tipo de usuario puede ver la configuración, pero no modificarla.
  </Nota>
)

/** Ventana para crear, modificar o borrar una sola cosa. */
export function VentanaConfig({
  titulo,
  descripcion,
  boton = "Guardar cambios",
  borrar,
  sinMotivo,
  onGuardar,
  onCerrar,
  children,
}: {
  titulo: string
  descripcion: string
  boton?: string
  borrar?: boolean
  /** Lo nuevo no pide motivo. */
  sinMotivo?: boolean
  /** Devuelve el error, si lo hay. */
  onGuardar: (motivo: string) => string | undefined
  onCerrar: () => void
  children?: React.ReactNode
}) {
  const [motivo, setMotivo] = useState("")
  const [error, setError] = useState<string>()
  return (
    <Dialog open onOpenChange={(abierto) => !abierto && onCerrar()}>
      <DialogContent
        className="max-w-[560px]"
        title={titulo}
        description={descripcion}
      >
        <form
          noValidate
          className="rejilla-ventana"
          onChange={() => setError(undefined)}
          onSubmit={(e) => {
            e.preventDefault()
            setError(
              sinMotivo || motivo.trim()
                ? onGuardar(motivo)
                : "Escribe por qué haces el cambio."
            )
          }}
        >
          {children}
          {!sinMotivo && (
            <CampoMotivo
              id="motivo-ventana"
              value={motivo}
              onChange={setMotivo}
            />
          )}
          <MensajeError id="ventana-error">{error}</MensajeError>
          <DialogFooter>
            <DialogClose render={<Button variant="outline" />}>
              Cancelar
            </DialogClose>
            <Button type="submit" variant={borrar ? "destructive" : "default"}>
              {boton}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

/** Botones de uno u otro, como los de la vista previa del contrato. */
export function Alternar<T extends string>({
  label,
  opciones,
  valor,
  onChange,
}: {
  label: string
  opciones: readonly (readonly [T, string])[]
  valor: T
  onChange: (v: T) => void
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className="flex w-fit max-w-full flex-wrap rounded-lg border border-border bg-card p-0.5 max-sm:w-full"
    >
      {opciones.map(([id, texto]) => (
        <Button
          key={id}
          type="button"
          size="xs"
          className="max-sm:flex-1"
          variant={valor === id ? "default" : "ghost"}
          aria-pressed={valor === id}
          onClick={() => onChange(id)}
        >
          {texto}
        </Button>
      ))}
    </div>
  )
}
