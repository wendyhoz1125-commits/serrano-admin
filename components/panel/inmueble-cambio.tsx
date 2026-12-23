"use client"

/* Un cambio del propietario en su inmueble publicado: si no pasó la
   validación, aquí se decide. */
import { FilePen } from "lucide-react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { useState } from "react"

import { MensajeError } from "@/components/panel/campo"
import { EmptyState } from "@/components/panel/empty-state"
import { PageHead } from "@/components/panel/page-head"
import { SinPermiso } from "@/components/panel/sin-permiso"
import { Volver } from "@/components/panel/volver"
import { Alert } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Field, Label } from "@/components/ui/input"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Textarea } from "@/components/ui/textarea"
import { aplicarCambio, guardarCambio, insigniaCambio } from "@/lib/cambios"
import { alcanza, type CambioPropietario } from "@/lib/casos"
import { momentoDe } from "@/lib/conversaciones"
import { useResumen } from "@/lib/inicio"
import { useSesion } from "@/lib/session"
import { nombreCompleto, usuarios } from "@/lib/usuarios"

const LLENO = "No pudimos guardar: el navegador no tiene espacio."

export function CambioInmueble() {
  const { cambios } = useResumen()
  const id = useSearchParams().get("id")
  if (!cambios) return <SinPermiso seccion="Usados" />
  const c = cambios.find((x) => x.id === id)
  if (!c)
    return (
      <>
        <Volver href="/inmuebles" />
        <EmptyState
          icon={FilePen}
          titleAs="h1"
          title="No encontramos ese cambio"
        >
          Los cambios de cada inmueble están en su trazabilidad.
        </EmptyState>
      </>
    )
  return <Detalle key={c.id} c={c} />
}

function Detalle({ c }: { c: CambioPropietario }) {
  const { usuario, puede } = useSesion()
  const equipo = usuarios.useValor()
  const [motivo, setMotivo] = useState("")
  const [error, setError] = useState("")
  const [aviso, setAviso] = useState("")
  const quien = usuario ? nombreCompleto(usuario) : "Equipo Serrano"
  const asesor = equipo.find((u) => u.id === c.asesor)
  const permitido = alcanza(usuario?.id, puede)(
    "aprobar-o-devolver-cualquier-publicacion",
    "aprobar-o-devolver-solo-sus-publicaciones"
  )(c)

  function resolver(al: (motivo: string) => boolean, listo: string) {
    if (!motivo.trim()) return setError("Escribe el motivo.")
    if (!al(motivo.trim())) return setError(LLENO)
    setMotivo("")
    setAviso(`${listo} (Modo de prueba: no se envían correos.)`)
  }

  return (
    <>
      <Volver href={`/inmuebles/ficha?id=${c.inmueble}`} />
      <PageHead
        title={c.titulo}
        subtitle={`${c.inmueble} · cambio de ${c.cliente} · ${c.cuando}`}
        actions={<Badge variant={insigniaCambio[c.estado]}>{c.estado}</Badge>}
      />
      {aviso && <Alert variant="success">{aviso}</Alert>}
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="flex min-w-0 flex-col gap-5">
          {c.problema && c.estado !== "Aplicado" && (
            <Card className="gap-3 border-l-[6px] border-primary p-5">
              <h2 className="text-xl">No pasó la validación</h2>
              <p>{c.problema} El sitio sigue mostrando los datos de antes.</p>
            </Card>
          )}
          <Card className="gap-3 p-5">
            <h2 className="text-xl">Qué cambió</h2>
            <Table label="Datos que cambian">
              <TableHeader>
                <TableRow>
                  <TableHead>Dato</TableHead>
                  <TableHead>Antes</TableHead>
                  <TableHead>Nuevo</TableHead>
                  <TableHead>Validación</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {c.campos.map((x) => (
                  <TableRow key={x.campo}>
                    <TableCell className="text-muted-foreground">
                      {x.campo}
                    </TableCell>
                    <TableCell>{x.antes}</TableCell>
                    <TableCell className="font-semibold">{x.despues}</TableCell>
                    <TableCell>
                      <Badge variant={x.pasa ? "success" : "destructive"}>
                        {x.pasa ? "Cumple" : "No pasó"}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            {c.mensaje && (
              <p>
                <b>{c.cliente}:</b> “{c.mensaje}”
              </p>
            )}
          </Card>
          {!!c.historial?.length && (
            <Card className="gap-3 p-5">
              <h2 className="text-xl">Qué se hizo</h2>
              <ul className="flex flex-col divide-y">
                {c.historial.map((h) => (
                  <li key={h.fecha} className="py-2">
                    <b className="block">{h.texto}</b>
                    <span className="text-muted-foreground">
                      {h.quien} · {momentoDe(h.fecha)}
                      {h.motivo && ` · ${h.motivo}`}
                    </span>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>
        <aside className="flex min-w-0 flex-col gap-5">
          {c.estado === "No pasó" && (
            <Card className="gap-3 p-5">
              <h2 className="text-xl">Qué hacer</h2>
              {permitido ? (
                <>
                  <Field>
                    <Label htmlFor="motivo-propietario">Motivo</Label>
                    <Textarea
                      id="motivo-propietario"
                      rows={3}
                      aria-invalid={!!error}
                      aria-describedby="motivo-propietario-error"
                      placeholder="Lo ve el propietario"
                      value={motivo}
                      onChange={(e) => {
                        setMotivo(e.target.value)
                        setError("")
                      }}
                    />
                  </Field>
                  <MensajeError id="motivo-propietario-error">
                    {error}
                  </MensajeError>
                  <Button
                    onClick={() =>
                      resolver(
                        (m) =>
                          guardarCambio(
                            c,
                            { estado: "Espera soporte" },
                            quien,
                            { texto: "Pidió un soporte", motivo: m }
                          ),
                        `Le pedimos el soporte a ${c.cliente}.`
                      )
                    }
                  >
                    Pedir un soporte
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() =>
                      resolver(
                        (m) => aplicarCambio(c, quien, m),
                        "Cambio aplicado: el sitio ya muestra los datos nuevos."
                      )
                    }
                  >
                    Aplicar el cambio
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() =>
                      resolver(
                        (m) =>
                          guardarCambio(c, { estado: "Sin aplicar" }, quien, {
                            texto: "Lo dejó como estaba",
                            motivo: m,
                          }),
                        "Quedó como estaba."
                      )
                    }
                  >
                    Dejar como estaba
                  </Button>
                  <p className="text-sm text-muted-foreground">
                    El propietario recibe la respuesta por correo.
                  </p>
                </>
              ) : (
                <p className="text-muted-foreground">
                  Tu tipo de usuario no puede resolver este cambio.
                </p>
              )}
            </Card>
          )}
          {c.estado === "Espera soporte" && (
            <Card className="gap-3 p-5">
              <h2 className="text-xl">En espera</h2>
              <p className="text-muted-foreground">
                {c.cliente} debe subir el soporte. Si pasa la validación, el
                cambio se aplica solo.
              </p>
              {permitido && (
                <>
                  <Button
                    variant="ghost"
                    className="h-auto min-h-8 whitespace-normal"
                    onClick={() =>
                      setAviso(
                        aplicarCambio(
                          c,
                          "Validación automática",
                          "El soporte pasó la validación."
                        )
                          ? "El soporte pasó y el cambio se aplicó solo."
                          : LLENO
                      )
                    }
                  >
                    Modo de prueba: el soporte pasa la validación
                  </Button>
                  <Button
                    variant="ghost"
                    className="h-auto min-h-8 whitespace-normal"
                    onClick={() =>
                      setAviso(
                        guardarCambio(
                          c,
                          { estado: "No pasó" },
                          "Validación automática",
                          { texto: "El soporte no pasó la validación" }
                        )
                          ? "El soporte no pasó: decide qué hacer."
                          : LLENO
                      )
                    }
                  >
                    Modo de prueba: el soporte no pasa
                  </Button>
                </>
              )}
            </Card>
          )}
          <Card className="gap-3 p-5">
            <h2 className="text-xl">Responsable</h2>
            <p>{asesor ? nombreCompleto(asesor) : "Sin asignar"}</p>
            <Link
              href={`/inmuebles/ficha?id=${c.inmueble}`}
              className={buttonVariants({ variant: "outline" })}
            >
              Ver el inmueble
            </Link>
          </Card>
        </aside>
      </div>
    </>
  )
}
