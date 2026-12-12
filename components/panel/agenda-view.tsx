"use client"

import Link from "next/link"
import { useState } from "react"

import { Confirmar } from "@/components/panel/confirmar"
import { PageHead } from "@/components/panel/page-head"
import { SinPermiso } from "@/components/panel/sin-permiso"
import { Alert } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { buttonVariants } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { alcanza, reemplazar, visitas, type Visita } from "@/lib/casos"
import { useResumen } from "@/lib/inicio"
import { useSesion } from "@/lib/session"
import { nombreCompleto, usuarios } from "@/lib/usuarios"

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
  const [aviso, setAviso] = useState("")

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
  const porConfirmar = lista.filter((v) => v.estado === "Por confirmar").length

  return (
    <>
      <PageHead
        title="Agenda"
        subtitle={`Visitas de los próximos 7 días · ${porConfirmar} por confirmar.`}
      />
      {aviso && <Alert variant="success">{aviso}</Alert>}
      {dias.length === 0 && (
        <Card className="p-6">
          <p className="text-muted-foreground">
            No tienes visitas esta semana.
          </p>
        </Card>
      )}
      {dias.map((dia) => (
        <Card key={dia} className="gap-2 p-5">
          <h2 className="text-[22px]">{nombreDia(dia)}</h2>
          <ul className="divide-y">
            {lista
              .filter((v) => v.dia === dia)
              .map((v) => (
                <li
                  key={v.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3"
                >
                  <div className="min-w-[220px] flex-1">
                    <b className="block">
                      {v.hora} · {v.inmueble}
                    </b>
                    <span className="text-muted-foreground">
                      {v.tipo ? "Sesión de fotos" : "Visita"} con {v.cliente} ·
                      a cargo de {asesorDe(v)}
                    </span>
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
                      <Confirmar
                        boton="Proponer otra hora"
                        variant="outline"
                        titulo="Proponer otra hora"
                        detalle={`Le pedimos a ${v.cliente} elegir otro horario.`}
                        onConfirmar={() => {
                          reemplazar(visitas, {
                            ...v,
                            estado: "Otra hora propuesta",
                          })
                          setAviso(
                            `Propusiste otra hora a ${v.cliente}. (Modo de prueba: no se envía nada.)`
                          )
                        }}
                      />
                      <Confirmar
                        boton="Confirmar visita"
                        titulo="Confirmar visita"
                        detalle={`${v.hora} · ${v.inmueble} con ${v.cliente}.`}
                        onConfirmar={() => {
                          reemplazar(visitas, { ...v, estado: "Confirmada" })
                          setAviso(`Confirmaste la visita de ${v.cliente}.`)
                        }}
                      />
                    </>
                  )}
                </li>
              ))}
          </ul>
        </Card>
      ))}
    </>
  )
}
