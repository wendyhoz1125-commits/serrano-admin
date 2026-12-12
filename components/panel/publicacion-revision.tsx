"use client"

import { FileText } from "lucide-react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { useState } from "react"

import { MensajeError } from "@/components/panel/campo"
import { EmptyState } from "@/components/panel/empty-state"
import { PageHead } from "@/components/panel/page-head"
import { ContratoPublicacion } from "@/components/panel/publicacion-contrato"
import { DocumentosPublicacion } from "@/components/panel/publicacion-documentos"
import { insigniaPublicacion } from "@/components/panel/publicaciones-view"
import { FotografiasPublicacion } from "@/components/panel/publicacion-fotografias"
import { InformacionPublicacion } from "@/components/panel/publicacion-informacion"
import { CampoMotivo } from "@/components/panel/campo-motivo"
import { SinPermiso } from "@/components/panel/sin-permiso"
import { Volver } from "@/components/panel/volver"
import { Badge } from "@/components/ui/badge"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
} from "@/components/ui/dialog"
import { Field, Label, Select } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { dejarAviso } from "@/lib/aviso"
import {
  alcanza,
  documentosDe,
  reemplazar,
  type EstadoPublicacion,
  type Publicacion,
  visitas,
} from "@/lib/casos"
import { contratoGeneral, llenarContrato } from "@/lib/contrato"
import { asesoresDe, pesos } from "@/lib/inmuebles"
import { useResumen } from "@/lib/inicio"
import { horaCorta } from "@/lib/sesiones"
import { useSesion } from "@/lib/session"
import { nombreCompleto, usuarios } from "@/lib/usuarios"
import { guardarPublicacion } from "@/lib/trazabilidad"

type Accion = "aprobar" | "cambios" | "rechazar"

export function PublicacionRevision() {
  const id = useSearchParams().get("id")
  const { publicaciones: lista } = useResumen()
  if (!lista) return <SinPermiso seccion="Publicaciones" />
  const p = lista.find((x) => x.id === id)
  if (!p)
    return (
      <EmptyState
        icon={FileText}
        titleAs="h1"
        title="No encontramos esa publicación"
        actions={
          <Link href="/publicaciones" className={buttonVariants()}>
            Ver publicaciones
          </Link>
        }
      >
        Puede que la lleve otra persona o que ya no exista.
      </EmptyState>
    )
  return <Revision key={p.id} p={p} />
}

function Revision({ p }: { p: Publicacion }) {
  const router = useRouter()
  const { usuario, puede } = useSesion()
  const equipo = usuarios.useValor()
  const quien = usuario ? nombreCompleto(usuario) : "Equipo Serrano"
  const [asesor, setAsesor] = useState(p.asesor)
  const [mensaje, setMensaje] = useState(p.mensaje ?? "")
  const [nota, setNota] = useState(p.nota ?? "")
  const [accion, setAccion] = useState<Accion | null>(null)
  const [error, setError] = useState("")

  /* «Ver» abre la publicación sin las acciones del proceso. */
  const soloVer = useSearchParams().get("modo") === "ver"
  const permitido = alcanza(usuario?.id, puede)(
    "aprobar-o-devolver-cualquier-publicacion",
    "aprobar-o-devolver-solo-sus-publicaciones"
  )(p)
  const resuelve = permitido && !soloVer
  const decide = p.estado === "En revisión" && resuelve
  const asigna =
    puede("asignar-cualquier-publicacion-a-otro-usuario") ||
    puede("asignar-sus-publicaciones-a-otro-usuario")
  const anota =
    permitido ||
    alcanza(usuario?.id, puede)(
      "modificar-cualquier-publicacion",
      "modificar-solo-sus-publicaciones"
    )(p)
  const cambiado = asesor !== p.asesor || nota.trim() !== (p.nota ?? "")
  const [guardadoAviso, setGuardadoAviso] = useState("")
  const [motivo, setMotivo] = useState("")
  /* Poner la primera nota no es corregir nada. */
  const pideMotivo = asesor !== p.asesor || (!!p.nota && nota.trim() !== p.nota)
  const faltaMotivo = pideMotivo && !motivo.trim()
  /* Quien ya la lleva sigue en la lista aunque no sea asesor. */
  const elegibles = asesoresDe(equipo)
  const asesores = [
    ...elegibles,
    ...equipo.filter((u) => u.id === p.asesor && !elegibles.includes(u)),
  ]

  /* Fuera de la revisión, asesor y nota se guardan aparte. */
  function guardarDatos() {
    if (faltaMotivo) return setGuardadoAviso("Escribe por qué haces el cambio.")
    const guardado = guardarPublicacion(
      {
        ...p,
        asesor,
        nota: nota.trim() || undefined,
      },
      quien,
      { motivo }
    )
    if (guardado) setMotivo("")
    /* La sesión de fotos queda a cargo del mismo asesor. */
    const cita = visitas.leer().find((v) => v.id === `FT-${p.id}`)
    if (cita) reemplazar(visitas, { ...cita, asesor })
    setGuardadoAviso(
      guardado
        ? "Guardamos los cambios."
        : "No pudimos guardar: el navegador no tiene espacio."
    )
  }
  const conContrato = p.estado !== "Rechazada"
  const general = contratoGeneral.useValor()
  const porAprobar = documentosDe(p).filter((d) => !p.documentos?.[d]?.aprobado)
  const rechazados = documentosDe(p).flatMap((d) => {
    const r = p.documentos?.[d]
    return r && !r.aprobado ? [`- ${d}: ${r.motivo}`] : []
  })

  function resolver(estado: EstadoPublicacion, aviso: string) {
    const guardado = guardarPublicacion(
      {
        ...p,
        asesor,
        estado,
        contrato:
          estado === "Firma de contrato"
            ? (p.contrato ?? llenarContrato(general, p))
            : p.contrato,
        mensaje: mensaje.trim() || undefined,
        nota: nota.trim() || undefined,
      },
      quien,
      { motivo }
    )
    if (!guardado)
      return setError("No pudimos guardar: el navegador no tiene espacio.")
    dejarAviso(`${aviso} (Modo de prueba: no se envían correos.)`)
    router.push("/publicaciones")
  }

  /* Sin motivo no se abre la confirmación. */
  function pedir(accion: Accion) {
    if (faltaMotivo) return setGuardadoAviso("Escribe por qué haces el cambio.")
    setAccion(accion)
  }

  function confirmar() {
    if (accion === "aprobar")
      return resolver(
        "Firma de contrato",
        `Aprobaste ${p.titulo}: pasa a firma de contrato.`
      )
    if (!mensaje.trim())
      return setError("Escríbele al propietario qué pasa con su publicación.")
    if (accion === "cambios")
      return resolver(
        "Cambios solicitados",
        `Solicitaste correcciones a ${p.cliente} sobre ${p.titulo}.`
      )
    resolver("Rechazada", `Rechazaste ${p.titulo}.`)
  }

  const textos = {
    aprobar: {
      titulo: "Aprobar y pasar a firma de contrato",
      detalle: `${p.cliente} recibe el contrato para firmar. Después de la firma, pasas el inmueble al inventario.`,
      boton: "Aprobar y enviar contrato",
    },
    cambios: {
      titulo: "Solicitar correcciones al propietario",
      detalle: `La publicación queda en «Cambios solicitados» hasta que ${p.cliente} los envíe.`,
      boton: "Enviar correcciones",
    },
    rechazar: {
      titulo: "Rechazar publicación",
      detalle: `${p.cliente} verá el motivo. Esta acción no se puede deshacer.`,
      boton: "Rechazar publicación",
    },
  }

  return (
    <>
      <Volver href="/publicaciones" />
      <PageHead
        title={p.titulo}
        subtitle={`${p.ciudad} · ${pesos(p.precio)} · enviada ${p.cuando} por ${p.cliente}`}
        actions={
          <Badge variant={insigniaPublicacion[p.estado]}>{p.estado}</Badge>
        }
      />
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="flex flex-col gap-5">
          {resuelve &&
            ((p.estado === "Firma de contrato" && p.firma) ||
              p.estado === "Agenda fotos") && <FotografiasPublicacion p={p} />}
          <InformacionPublicacion p={p} />
          <DocumentosPublicacion p={p} puede={resuelve} />
          {conContrato && <ContratoPublicacion p={p} puede={resuelve} />}
        </div>

        <Card className="gap-4 p-5 lg:sticky lg:top-20 lg:max-h-[calc(100dvh-96px)] lg:overflow-y-auto">
          <h2 className="text-[22px]">Tu decisión</h2>
          <Field>
            <Label htmlFor="asesor">Asesor responsable</Label>
            <Select
              id="asesor"
              value={asesor}
              disabled={!asigna}
              onChange={(e) => {
                setAsesor(e.target.value)
                setGuardadoAviso("")
              }}
            >
              {asesores.map((u) => (
                <option key={u.id} value={u.id}>
                  {nombreCompleto(u)}
                </option>
              ))}
            </Select>
          </Field>
          <Field>
            <Label htmlFor="nota">Nota interna (opcional)</Label>
            <Textarea
              id="nota"
              rows={3}
              placeholder="Solo la ve el equipo de Serrano"
              value={nota}
              disabled={!anota}
              onChange={(e) => {
                setNota(e.target.value)
                setGuardadoAviso("")
              }}
            />
          </Field>
          {pideMotivo && (
            <CampoMotivo
              id="motivo-cambio"
              value={motivo}
              onChange={(v) => {
                setMotivo(v)
                setGuardadoAviso("")
              }}
            />
          )}
          {decide ? (
            <>
              <p role="status" className="text-sm font-semibold empty:hidden">
                {guardadoAviso}
              </p>
              <Button
                disabled={porAprobar.length > 0}
                onClick={() => pedir("aprobar")}
              >
                Aprobar y pasar a firma
              </Button>
              {rechazados.length > 0 ? (
                <p role="status" className="text-sm font-semibold">
                  {rechazados.length === 1
                    ? "Hay 1 documento rechazado"
                    : `Hay ${rechazados.length} documentos rechazados`}
                  : solicita las correcciones al cliente.
                </p>
              ) : porAprobar.length > 0 ? (
                <p className="text-sm text-muted-foreground">
                  Para aprobar, primero aprueba los documentos.
                </p>
              ) : null}
              <Button
                variant={rechazados.length ? "default" : "outline"}
                onClick={() => {
                  if (!mensaje && rechazados.length)
                    setMensaje(
                      `Revisa estos documentos:\n${rechazados.join("\n")}`
                    )
                  pedir("cambios")
                }}
              >
                Solicitar correcciones
              </Button>
              <Button variant="destructive" onClick={() => pedir("rechazar")}>
                Rechazar publicación
              </Button>
            </>
          ) : (
            <>
              <p className="text-muted-foreground">
                {p.estado === "En revisión" && !soloVer
                  ? "Tu tipo de usuario no puede aprobar ni devolver esta publicación."
                  : `Ya está en «${p.estado}».`}
                {p.mensaje && ` Mensaje enviado: ${p.mensaje}`}
                {soloVer &&
                  p.estado === "Agenda fotos" &&
                  p.sesion &&
                  ` Cita de fotos: ${p.sesion.fecha}, ${horaCorta(p.sesion.hora)}.`}
              </p>
              {(asigna || anota) && (
                <Button disabled={!cambiado} onClick={guardarDatos}>
                  Guardar cambios
                </Button>
              )}
              <p role="status" className="text-sm text-muted-foreground">
                {guardadoAviso}
              </p>
            </>
          )}
        </Card>
      </div>

      <Dialog
        open={accion !== null}
        onOpenChange={(abierto) => {
          if (!abierto) {
            setAccion(null)
            setError("")
          }
        }}
      >
        {accion && (
          <DialogContent
            title={textos[accion].titulo}
            description={textos[accion].detalle}
          >
            {accion !== "aprobar" && (
              <Field>
                <Label htmlFor="mensaje">Mensaje para el propietario</Label>
                <Textarea
                  id="mensaje"
                  rows={4}
                  aria-invalid={!!error}
                  placeholder="Ej. La foto de la fachada sale oscura. ¿Puedes subir otra?"
                  value={mensaje}
                  onChange={(e) => {
                    setMensaje(e.target.value)
                    setError("")
                  }}
                />
              </Field>
            )}
            <MensajeError id="decision-error">{error}</MensajeError>
            <DialogFooter>
              <DialogClose render={<Button variant="outline" />}>
                Cancelar
              </DialogClose>
              <Button
                variant={accion === "rechazar" ? "destructive" : "default"}
                onClick={confirmar}
              >
                {textos[accion].boton}
              </Button>
            </DialogFooter>
          </DialogContent>
        )}
      </Dialog>
    </>
  )
}
