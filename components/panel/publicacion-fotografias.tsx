"use client"

/* La fotografía profesional es opcional y no detiene la publicación: cuando se
   toma, sus fotos reemplazan las que envió el propietario. */
import { useState } from "react"

import { SubirFotos } from "@/components/panel/asistente"
import { CampoMotivo } from "@/components/panel/campo-motivo"
import { MensajeError } from "@/components/panel/campo"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Field, Input, Label, Select } from "@/components/ui/input"
import { publicaciones, visitas, type Publicacion } from "@/lib/casos"
import type { Foto } from "@/lib/inmuebles"
import { usarFotos } from "@/lib/publicar"
import { configSesiones, horaCorta, horasSesion, minutos } from "@/lib/sesiones"
import { useSesion } from "@/lib/session"
import { nombreCompleto, usuarios } from "@/lib/usuarios"
import { guardarPublicacion } from "@/lib/trazabilidad"

const LLENO = "No pudimos guardar: el navegador no tiene espacio."

/** AAAA-MM-DD en la hora local. */
const hoy = () => new Date().toLocaleDateString("sv-SE")

const fechaLarga = (fecha: string) =>
  new Date(`${fecha}T00:00`).toLocaleDateString("es-CO", {
    weekday: "long",
    day: "numeric",
    month: "long",
  })

export function FotografiasPublicacion({
  p,
  puede,
}: {
  p: Publicacion
  puede: boolean
}) {
  const { usuario } = useSesion()
  const equipo = usuarios.useValor()
  const fotografos = equipo.filter((u) => u.tipos.includes("Fotógrafo"))
  const lista = fotografos.length ? fotografos : equipo

  const [agendando, setAgendando] = useState(false)
  const [fecha, setFecha] = useState(p.sesion?.fecha ?? "")
  const [hora, setHora] = useState(p.sesion?.hora ?? "")
  const [fotografo, setFotografo] = useState(p.sesion?.fotografo ?? "")
  const [error, setError] = useState("")
  const [motivo, setMotivo] = useState("")

  const sesion = p.sesion
  const quien = usuario ? nombreCompleto(usuario) : "Equipo Serrano"
  const config = configSesiones.useValor()
  const elegido =
    fotografo ||
    (lista.some((u) => u.id === config.encargado)
      ? config.encargado
      : (lista[0]?.id ?? ""))
  /* Las horas que ese fotógrafo ya tiene ese día no se ofrecen. */
  const ocupadas = publicaciones
    .useValor()
    .filter(
      (x) =>
        x.id !== p.id &&
        x.sesion?.fecha === fecha &&
        !x.sesion.lista &&
        x.sesion.fotografo === elegido
    )
    .map((x) => x.sesion!.hora)
  const libres = horasSesion(config, elegido, fecha).filter(
    (h) =>
      !ocupadas.some((o) => Math.abs(minutos(o) - minutos(h)) < config.duracion)
  )
  /* La cita que ya tiene se conserva aunque haya cambiado el horario. */
  if (
    sesion &&
    fecha === sesion.fecha &&
    elegido === sesion.fotografo &&
    !libres.includes(sesion.hora)
  )
    libres.push(sesion.hora)
  libres.sort()
  const reagenda =
    !!sesion &&
    (fecha !== sesion.fecha ||
      hora !== sesion.hora ||
      elegido !== sesion.fotografo)
  const fotos = sesion?.fotos ?? []
  const nombreDe = (id: string) => {
    const u = equipo.find((x) => x.id === id)
    return u ? nombreCompleto(u) : "Sin asignar"
  }

  /** La sesión se ve también en la Agenda. */
  function anotar(evento?: { fecha: string; hora: string }) {
    const id = `FT-${p.id}`
    const resto = visitas.leer().filter((v) => v.id !== id)
    return visitas.guardar(
      evento
        ? [
            ...resto,
            {
              id,
              asesor: p.asesor,
              dia: 0,
              fecha: evento.fecha,
              hora: horaCorta(evento.hora),
              inmueble: p.titulo,
              cliente: p.cliente,
              estado: "Confirmada",
              tipo: "Fotografías",
            },
          ]
        : resto
    )
  }

  function agendar() {
    if (!fecha || fecha < hoy())
      return setError("Elige una fecha de hoy en adelante.")
    if (!libres.length)
      return setError(
        `${nombreDe(elegido)} no tiene horas libres ese día. Elige otra fecha.`
      )
    if (!libres.includes(hora)) return setError("Elige la hora.")
    if (reagenda && !motivo.trim())
      return setError("Escribe por qué cambias la cita.")
    const guardado =
      anotar({ fecha, hora }) &&
      guardarPublicacion(
        {
          ...p,
          sesion: {
            ...sesion,
            fecha,
            hora,
            fotografo: elegido,
            porCliente: sesion?.porCliente && !reagenda,
          },
        },
        quien,
        { motivo }
      )
    if (guardado) setMotivo("")
    setError(guardado ? "" : LLENO)
    if (guardado) setAgendando(false)
  }

  function guardarFotos(nuevas: Foto[]) {
    if (!sesion) return
    const guardado = guardarPublicacion(
      {
        ...p,
        sesion: { ...sesion, fotos: nuevas },
      },
      quien
    )
    setError(guardado ? "" : LLENO)
  }

  function ponerFotos() {
    setError(usarFotos(p, quien, fotos) ? "" : LLENO)
  }

  const formulario = (
    <>
      <div className="grid gap-x-4 gap-y-3.5 sm:grid-cols-3">
        <Field>
          <Label htmlFor="fecha-fotos">Fecha</Label>
          <Input
            id="fecha-fotos"
            type="date"
            min={hoy()}
            value={fecha}
            onChange={(e) => setFecha(e.target.value)}
          />
        </Field>
        <Field>
          <Label htmlFor="hora-fotos">Hora</Label>
          <Select
            id="hora-fotos"
            value={libres.includes(hora) ? hora : ""}
            onChange={(e) => setHora(e.target.value)}
          >
            <option value="">
              {libres.length ? "Elige la hora" : "Sin horarios libres"}
            </option>
            {libres.map((h) => (
              <option key={h} value={h}>
                {horaCorta(h)}
              </option>
            ))}
          </Select>
        </Field>
        <Field>
          <Label htmlFor="fotografo">Fotógrafo</Label>
          <Select
            id="fotografo"
            value={elegido}
            onChange={(e) => setFotografo(e.target.value)}
          >
            {lista.map((u) => (
              <option key={u.id} value={u.id}>
                {nombreCompleto(u)}
              </option>
            ))}
          </Select>
        </Field>
      </div>
      {reagenda && (
        <CampoMotivo id="motivo-cita" value={motivo} onChange={setMotivo} />
      )}
      <div className="flex flex-wrap gap-2.5">
        <Button onClick={agendar}>Guardar la cita</Button>
        <Button
          variant="outline"
          onClick={() => {
            setAgendando(false)
            setError("")
          }}
        >
          Cancelar
        </Button>
      </div>
    </>
  )

  return (
    <Card id="fotografias" className="scroll-mt-20 gap-3 p-5">
      <h2 className="text-xl">Fotografías</h2>
      {sesion?.lista ? (
        <p className="text-muted-foreground">
          La publicación ya tiene las {fotos.length} fotos de la sesión.
        </p>
      ) : sesion && !agendando ? (
        <>
          <p>
            Cita el <b>{fechaLarga(sesion.fecha)}</b> a las{" "}
            <b>{horaCorta(sesion.hora)}</b> con {nombreDe(sesion.fotografo)}.
            {sesion.porCliente && ` La eligió ${p.cliente} desde la web.`}
          </p>
          {puede && (
            <>
              <SubirFotos
                fotos={fotos}
                onChange={guardarFotos}
                titulo="Fotos de la sesión"
                vacio="Sube las fotos cuando se haga la sesión."
              />
              <div className="flex flex-wrap gap-2.5">
                <Button
                  disabled={!fotos.length || p.estado !== "Publicado"}
                  onClick={ponerFotos}
                >
                  Usar estas fotos
                </Button>
                <Button variant="outline" onClick={() => setAgendando(true)}>
                  Reagendar
                </Button>
              </div>
            </>
          )}
        </>
      ) : agendando ? (
        formulario
      ) : (
        <>
          <p className="text-muted-foreground">
            {p.cliente} pidió fotografía profesional, sin costo.
          </p>
          {puede && (
            <Button className="self-start" onClick={() => setAgendando(true)}>
              Agendar fotografías
            </Button>
          )}
        </>
      )}
      <MensajeError id="fotos-error">{error}</MensajeError>
    </Card>
  )
}
