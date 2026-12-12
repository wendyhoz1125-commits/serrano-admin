"use client"

/* Horarios y fotógrafo con los que se agendan las sesiones de fotos. */
import { History, X } from "lucide-react"
import Link from "next/link"
import { useState } from "react"

import { CampoMotivo } from "@/components/panel/campo-motivo"
import { Casilla, MensajeError } from "@/components/panel/campo"
import { PageHead } from "@/components/panel/page-head"
import { SinPermiso } from "@/components/panel/sin-permiso"
import { Volver } from "@/components/panel/volver"
import { Alert } from "@/components/ui/alert"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Tip } from "@/components/ui/tooltip"
import { Field, Input, Label, Select } from "@/components/ui/input"
import { anotarAjuste } from "@/lib/historial-ajustes"
import { useResumen } from "@/lib/inicio"
import {
  configSesiones,
  DIAS,
  horaCorta,
  nombresDias,
  type ConfigSesiones,
} from "@/lib/sesiones"
import { useSesion } from "@/lib/session"
import { nombreCompleto, usuarios } from "@/lib/usuarios"

export function ConfiguracionSesiones() {
  const { publicaciones } = useResumen()
  const { puede } = useSesion()
  /* Fuera del formulario, que se vuelve a montar al guardar. */
  const [aviso, setAviso] = useState("")
  const config = configSesiones.useValor()
  if (!publicaciones) return <SinPermiso seccion="Publicaciones" />
  return (
    <Formulario
      aviso={aviso}
      setAviso={setAviso}
      key={JSON.stringify(config)}
      config={config}
      edita={puede("modificar-cualquier-publicacion")}
    />
  )
}

function Formulario({
  aviso,
  setAviso,
  config,
  edita,
}: {
  aviso: string
  setAviso: (aviso: string) => void
  config: ConfigSesiones
  edita: boolean
}) {
  const equipo = usuarios.useValor()
  const { usuario } = useSesion()
  const [motivo, setMotivo] = useState("")
  const nombreDe = (id: string) => {
    const u = equipo.find((x) => x.id === id)
    return u ? nombreCompleto(u) : "Sin asignar"
  }
  const fotografos = equipo.filter((u) => u.tipos.includes("Fotógrafo"))
  const lista = fotografos.length ? fotografos : equipo
  const [d, setD] = useState(config)
  const [hora, setHora] = useState("")
  const [error, setError] = useState("")
  const cambiado = JSON.stringify(d) !== JSON.stringify(config)

  function poner(cambio: Partial<ConfigSesiones>) {
    setD({ ...d, ...cambio })
    setAviso("")
    setError("")
  }

  function agregar() {
    if (!hora) return setError("Elige la hora que quieres agregar.")
    if (d.horas.includes(hora)) return setError("Esa hora ya está.")
    poner({ horas: [...d.horas, hora].sort() })
    setHora("")
  }

  function guardar() {
    if (!d.dias.length) return setError("Marca al menos un día.")
    if (!d.horas.length) return setError("Agrega al menos un horario.")
    if (!motivo.trim()) return setError("Escribe por qué haces el cambio.")
    const horas = (lista: string[]) => lista.map(horaCorta).join(", ")
    const campos: [string, string, string][] = [
      [
        "Fotógrafo encargado",
        nombreDe(d.fotografo),
        nombreDe(config.fotografo),
      ],
      ["Días disponibles", nombresDias(d.dias), nombresDias(config.dias)],
      ["Horarios de sesión", horas(d.horas), horas(config.horas)],
    ]
    const cambiados = campos.filter(([, ahora, antes]) => ahora !== antes)
    if (
      !anotarAjuste(
        "sesiones",
        usuario ? nombreCompleto(usuario) : "Equipo Serrano",
        "Cambió la configuración de las sesiones",
        cambiados,
        motivo
      ) ||
      !configSesiones.guardar(d)
    )
      return setError("No pudimos guardar: el navegador no tiene espacio.")
    setAviso("Guardamos la configuración.")
  }

  return (
    <>
      <Volver href="/publicaciones" />
      <PageHead
        title="Sesiones de fotos"
        subtitle="Con esto se agendan las citas de fotografía de las publicaciones."
        actions={
          <Tip label="Trazabilidad">
            <Link
              href="/publicaciones/trazabilidad?de=sesiones"
              aria-label="Trazabilidad"
              className={buttonVariants({
                variant: "outline",
                size: "icon",
                className: "max-sm:ml-auto",
              })}
            >
              <History aria-hidden />
            </Link>
          </Tip>
        }
      />
      {aviso && <Alert variant="success">{aviso}</Alert>}
      <Card className="gap-6 p-5">
        <fieldset disabled={!edita} className="flex flex-col gap-6">
          <Field className="max-w-sm">
            <Label htmlFor="encargado">Fotógrafo encargado</Label>
            <Select
              id="encargado"
              value={d.fotografo}
              disabled={!edita}
              onChange={(e) => poner({ fotografo: e.target.value })}
            >
              {lista.map((u) => (
                <option key={u.id} value={u.id}>
                  {nombreCompleto(u)}
                </option>
              ))}
            </Select>
            <p className="text-sm text-muted-foreground">
              Sale elegido al agendar; en cada cita se puede cambiar.
            </p>
          </Field>

          <div className="flex flex-col gap-2.5">
            <b>Días disponibles</b>
            <div className="flex flex-wrap gap-x-6 gap-y-2">
              {DIAS.map(([n, nombre]) => (
                <Casilla
                  key={n}
                  label={nombre}
                  checked={d.dias.includes(n)}
                  onChange={(marcado) =>
                    poner({
                      dias: marcado
                        ? [...d.dias, n].sort()
                        : d.dias.filter((x) => x !== n),
                    })
                  }
                />
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-2.5">
            <b>Horarios de sesión</b>
            <ul className="flex flex-wrap gap-2">
              {d.horas.map((h) => (
                <li
                  key={h}
                  className="flex items-center gap-1 rounded-lg border border-border py-1 pr-1 pl-3 font-semibold"
                >
                  {horaCorta(h)}
                  {edita && (
                    <Button
                      type="button"
                      size="icon-sm"
                      variant="ghost"
                      aria-label={`Quitar las ${horaCorta(h)}`}
                      onClick={() =>
                        poner({ horas: d.horas.filter((x) => x !== h) })
                      }
                    >
                      <X aria-hidden />
                    </Button>
                  )}
                </li>
              ))}
              {!d.horas.length && (
                <li className="text-muted-foreground">No hay horarios.</li>
              )}
            </ul>
            {edita && (
              <div className="flex flex-wrap items-end gap-2">
                <Field>
                  <Label htmlFor="hora">Nuevo horario</Label>
                  <Input
                    id="hora"
                    type="time"
                    className="w-40"
                    value={hora}
                    onChange={(e) => setHora(e.target.value)}
                  />
                </Field>
                <Button type="button" variant="outline" onClick={agregar}>
                  Agregar
                </Button>
              </div>
            )}
          </div>
        </fieldset>
        {cambiado && (
          <CampoMotivo
            id="motivo-sesiones"
            value={motivo}
            onChange={(v) => {
              setMotivo(v)
              setError("")
            }}
          />
        )}
        <MensajeError id="sesiones-error">{error}</MensajeError>
        {edita ? (
          <div className="flex flex-wrap gap-2.5">
            <Button disabled={!cambiado} onClick={guardar}>
              Guardar cambios
            </Button>
            <Button
              variant="outline"
              disabled={!cambiado}
              onClick={() => {
                setD(config)
                setError("")
              }}
            >
              Descartar cambios
            </Button>
          </div>
        ) : (
          <p className="text-muted-foreground">
            Tu tipo de usuario puede ver la configuración, pero no modificarla.
          </p>
        )}
      </Card>
    </>
  )
}
