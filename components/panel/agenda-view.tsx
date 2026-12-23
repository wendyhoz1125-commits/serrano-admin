"use client"

import Link from "next/link"
import { useState } from "react"

import { Casilla } from "@/components/panel/campo"
import { VentanaConfig } from "@/components/panel/configuracion-partes"
import { PageHead } from "@/components/panel/page-head"
import { SinPermiso } from "@/components/panel/sin-permiso"
import { Alert } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Field, Label, Select } from "@/components/ui/input"
import { alcanza, type Visita } from "@/lib/casos"
import { configuracion, habiles } from "@/lib/configuracion"
import { useResumen } from "@/lib/inicio"
import { useSesion } from "@/lib/session"
import { nombreCompleto, usuarios } from "@/lib/usuarios"
import { confirmarVisita, pasarAlAsesor } from "@/lib/visitas"

/** «Hoy, sábado 12 de diciembre». */
function nombreDia(dia: number) {
  const fecha = new Date()
  fecha.setDate(fecha.getDate() + dia)
  const texto = fecha.toLocaleDateString("es-CO", {
    weekday: "long",
    day: "numeric",
    month: "long",
  })
  if (dia === 0) return `Hoy, ${texto}`
  return texto.charAt(0).toUpperCase() + texto.slice(1)
}

export function AgendaView() {
  const { usuario, puede } = useSesion()
  const { visitas: lista } = useResumen()
  const equipo = usuarios.useValor()
  const plazo = habiles(configuracion.useValor().plazos.visita[0])
  const [aviso, setAviso] = useState("")
  const [registrando, setRegistrando] = useState<Visita>()

  if (!lista) return <SinPermiso seccion="Agenda" />

  const actualiza = alcanza(usuario?.id, puede)(
    "actualizar-cualquier-evento",
    "actualizar-solo-sus-eventos"
  )
  const asesorDe = (v: Visita) => {
    const u = equipo.find((x) => x.id === v.asesor)
    return u ? nombreCompleto(u) : "Sin asignar"
  }
  const dias = [...new Set(lista.map((v) => v.dia))].sort((a, b) => a - b)
  const esperan = lista.filter((v) => v.estado === "Por confirmar").length

  function alAsesor(v: Visita) {
    setAviso(
      pasarAlAsesor(v) === "Confirmada"
        ? `${asesorDe(v)} tiene la hora libre: la visita quedó confirmada.`
        : `${asesorDe(v)} tiene otra cita a esa hora: le propusimos otras a ${v.cliente}.`
    )
  }
  const prueba = (etiqueta: string, al: () => void) => (
    <Button
      variant="ghost"
      size="sm"
      className="h-auto min-h-7 whitespace-normal"
      onClick={al}
    >
      Modo de prueba: {etiqueta}
    </Button>
  )

  return (
    <>
      <PageHead
        title="Agenda"
        subtitle={`Visitas de los próximos 7 días · ${esperan} ${esperan === 1 ? "espera" : "esperan"} al propietario.`}
      />
      {aviso && <Alert variant="success">{aviso}</Alert>}
      {dias.length === 0 && (
        <Card className="p-5">
          <p className="text-muted-foreground">
            No tienes visitas esta semana.
          </p>
        </Card>
      )}
      {dias.map((dia) => (
        <Card key={dia} data-recorrido="dia" className="gap-2 p-5">
          <h2 className="text-xl">{nombreDia(dia)}</h2>
          <ul className="divide-y">
            {lista
              .filter((v) => v.dia === dia)
              .map((v) => (
                <li
                  key={v.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-2"
                >
                  <div className="min-w-[220px] flex-1">
                    <b className="block">
                      {v.hora} · {v.inmueble}
                      {v.tipologia && ` · ${v.tipologia}`}
                    </b>
                    <span className="text-muted-foreground">
                      {v.tipo ? "Sesión de fotos" : "Visita"} con {v.cliente} ·{" "}
                      {v.atiende
                        ? `atiende ${v.atiende}, propietario`
                        : `a cargo de ${asesorDe(v)}`}
                    </span>
                    {v.estado === "Por confirmar" && (
                      <span className="block text-sm text-muted-foreground">
                        Confirma desde su cuenta en {plazo}. Si no responde,
                        pasa al asesor.
                      </span>
                    )}
                    {!!v.propuestas?.length && (
                      <span className="block text-sm text-muted-foreground">
                        El cliente elige:{" "}
                        {v.propuestas
                          .map(
                            (x) =>
                              `${nombreDia(x.dia).split(",")[0].toLowerCase()} ${x.hora}`
                          )
                          .join(" · ")}
                      </span>
                    )}
                  </div>
                  {v.tipo && (
                    <Link
                      href={`/publicaciones/revisar?id=${v.id.slice(3)}`}
                      className={buttonVariants({
                        size: "sm",
                        variant: "outline",
                      })}
                    >
                      Ver o reagendar
                    </Link>
                  )}
                  <Badge
                    variant={
                      v.estado === "Confirmada"
                        ? "success"
                        : v.estado === "Por confirmar"
                          ? "secondary"
                          : "info"
                    }
                  >
                    {v.estado}
                  </Badge>
                  {v.estado === "Por confirmar" && actualiza(v) && (
                    <>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setRegistrando(v)}
                      >
                        Registrar en su nombre
                      </Button>
                      {prueba("no responde a tiempo", () => alAsesor(v))}
                    </>
                  )}
                  {!!v.propuestas?.length &&
                    actualiza(v) &&
                    prueba("el cliente elige la primera", () => {
                      confirmarVisita(v, v.propuestas![0])
                      setAviso(
                        `${v.cliente} eligió otra hora: quedó confirmada.`
                      )
                    })}
                </li>
              ))}
          </ul>
        </Card>
      ))}
      {registrando && (
        <Registrar
          v={registrando}
          asesor={asesorDe(registrando)}
          onCerrar={() => setRegistrando(undefined)}
          onListo={(atiende) => {
            setRegistrando(undefined)
            if (!atiende) return alAsesor(registrando)
            confirmarVisita(registrando)
            setAviso(
              `Registraste que ${registrando.atiende} confirmó la visita de ${registrando.cliente}.`
            )
          }}
        />
      )}
    </>
  )
}

const RESPUESTAS = ["Confirma la visita", "No puede atenderla"]

/** Lo que el propietario respondió por fuera de la plataforma. */
function Registrar({
  v,
  asesor,
  onCerrar,
  onListo,
}: {
  v: Visita
  asesor: string
  onCerrar: () => void
  onListo: (atiende: boolean) => void
}) {
  const [respuesta, setRespuesta] = useState(RESPUESTAS[0])
  const [confirmo, setConfirmo] = useState(false)
  return (
    <VentanaConfig
      titulo="Registrar en su nombre"
      descripcion={`${v.hora} · ${v.inmueble} con ${v.cliente}. Si no puede atenderla, pasa a ${asesor}.`}
      boton="Registrar"
      sinMotivo
      onCerrar={onCerrar}
      onGuardar={() => {
        if (!confirmo) return `Confirma que ${v.atiende} te dio esta respuesta.`
        onListo(respuesta === RESPUESTAS[0])
      }}
    >
      <Field>
        <Label htmlFor="respuesta-visita">Respuesta de {v.atiende}</Label>
        <Select
          id="respuesta-visita"
          value={respuesta}
          onChange={(e) => setRespuesta(e.target.value)}
        >
          {RESPUESTAS.map((x) => (
            <option key={x}>{x}</option>
          ))}
        </Select>
      </Field>
      <Casilla
        label={`${v.atiende} me dio esta respuesta y la registro en su nombre`}
        checked={confirmo}
        onChange={setConfirmo}
      />
    </VentanaConfig>
  )
}
