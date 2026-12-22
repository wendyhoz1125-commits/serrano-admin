"use client"

/* Los cambios que hacen los propietarios en lo que ya está publicado. */
import { FilePen } from "lucide-react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { useState } from "react"

import { MensajeError } from "@/components/panel/campo"
import { EmptyState } from "@/components/panel/empty-state"
import { PageHead } from "@/components/panel/page-head"
import { PublicacionesTabs } from "@/components/panel/publicaciones-tabs"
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
const RUTA = "/publicaciones/cambios"

export function CambiosView() {
  const { cambios } = useResumen()
  const id = useSearchParams().get("id")
  if (!cambios) return <SinPermiso seccion="Publicaciones" />
  const elegido = cambios.find((c) => c.id === id)
  if (elegido) return <Detalle key={elegido.id} c={elegido} />

  /* Primero los que esperan al equipo. */
  const lista = [...cambios].sort(
    (a, b) => Number(b.estado === "No pasó") - Number(a.estado === "No pasó")
  )
  return (
    <>
      <PageHead
        title="Publicaciones"
        subtitle="Los cambios se validan y se aplican al instante. Solo atiendes los que no pasan."
      />
      <PublicacionesTabs actual={RUTA} />
      {lista.length === 0 ? (
        <EmptyState icon={FilePen} title="No hay cambios de propietarios">
          Cuando un propietario cambie algo publicado, lo ves aquí.
        </EmptyState>
      ) : (
        <Table label="Cambios de propietarios">
          <TableHeader>
            <TableRow>
              <TableHead>Inmueble</TableHead>
              <TableHead>Propietario</TableHead>
              <TableHead>Qué cambió</TableHead>
              <TableHead>Cuándo</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead>
                <span className="sr-only">Acciones</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {lista.map((c) => {
              const [unico] = c.campos
              const pendiente = c.estado === "No pasó"
              return (
                <TableRow key={c.id}>
                  <TableCell>
                    <b className="block">{c.titulo}</b>
                    <span className="text-muted-foreground">{c.inmueble}</span>
                  </TableCell>
                  <TableCell>{c.cliente}</TableCell>
                  <TableCell>
                    <span className="block">{c.resumen}</span>
                    {c.campos.length === 1 && (
                      <span className="text-muted-foreground">
                        De {unico.antes} a {unico.despues}
                      </span>
                    )}
                  </TableCell>
                  <TableCell className="first-letter:uppercase">
                    {c.cuando}
                  </TableCell>
                  <TableCell>
                    <Badge variant={insigniaCambio[c.estado]}>{c.estado}</Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <Link
                      href={`${RUTA}?id=${c.id}`}
                      aria-label={`${pendiente ? "Resolver" : "Ver"} el cambio de ${c.titulo}`}
                      className={buttonVariants({
                        variant: pendiente ? "default" : "outline",
                        size: "sm",
                      })}
                    >
                      {pendiente ? "Resolver" : "Ver"}
                    </Link>
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      )}
    </>
  )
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
      <Volver href={RUTA} />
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
              <h2 className="text-[22px]">No pasó la validación</h2>
              <p>{c.problema} El sitio sigue mostrando los datos de antes.</p>
            </Card>
          )}
          <Card className="gap-4 p-5">
            <h2 className="text-[22px]">Qué cambió</h2>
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
              <h2 className="text-[22px]">Qué se hizo</h2>
              <ul className="flex flex-col divide-y">
                {c.historial.map((h) => (
                  <li key={h.fecha} className="py-3">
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
            <Card className="gap-4 p-5">
              <h2 className="text-[22px]">Qué hacer</h2>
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
              <h2 className="text-[22px]">En espera</h2>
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
            <h2 className="text-[22px]">Responsable</h2>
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
