"use client"

import { FileText } from "lucide-react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { useState } from "react"

import { MensajeError } from "@/components/panel/campo"
import { EmptyState } from "@/components/panel/empty-state"
import { FotoInmueble } from "@/components/panel/foto-inmueble"
import { PageHead } from "@/components/panel/page-head"
import { insigniaPublicacion } from "@/components/panel/publicaciones-view"
import { SinPermiso } from "@/components/panel/sin-permiso"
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
  publicaciones,
  reemplazar,
  type EstadoPublicacion,
  type Publicacion,
} from "@/lib/casos"
import { asesoresDe, pesos } from "@/lib/inmuebles"
import { useResumen } from "@/lib/inicio"
import { useSesion } from "@/lib/session"
import { nombreCompleto, usuarios } from "@/lib/usuarios"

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
  const [asesor, setAsesor] = useState(p.asesor)
  const [mensaje, setMensaje] = useState(p.mensaje ?? "")
  const [nota, setNota] = useState(p.nota ?? "")
  const [accion, setAccion] = useState<Accion | null>(null)
  const [error, setError] = useState("")

  const decide =
    p.estado === "En revisión" &&
    alcanza(usuario?.id, puede)(
      "aprobar-o-devolver-cualquier-publicacion",
      "aprobar-o-devolver-solo-sus-publicaciones"
    )(p)

  function resolver(estado: EstadoPublicacion, aviso: string) {
    const guardado = reemplazar(publicaciones, {
      ...p,
      asesor,
      estado,
      mensaje: mensaje.trim() || undefined,
      nota: nota.trim() || undefined,
    })
    if (!guardado)
      return setError("No pudimos guardar: el navegador no tiene espacio.")
    dejarAviso(`${aviso} (Modo de prueba: no se envían correos.)`)
    router.push("/publicaciones")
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
        `Pediste cambios a ${p.cliente} sobre ${p.titulo}.`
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
      titulo: "Pedir cambios al propietario",
      detalle: `La publicación queda en «Cambios solicitados» hasta que ${p.cliente} los envíe.`,
      boton: "Enviar solicitud de cambios",
    },
    rechazar: {
      titulo: "Rechazar publicación",
      detalle: `${p.cliente} verá el motivo. Esta acción no se puede deshacer.`,
      boton: "Rechazar publicación",
    },
  }

  return (
    <>
      <PageHead
        title={p.titulo}
        subtitle={`${p.ciudad} · ${pesos(p.precio)} · enviada ${p.cuando} por ${p.cliente}`}
        actions={
          <Badge variant={insigniaPublicacion[p.estado]}>{p.estado}</Badge>
        }
      />
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <Card className="gap-4 p-5">
          <h2 className="text-[22px]">Lo que envió</h2>
          <FotoInmueble
            foto={{ id: p.id, src: `/fotos/muestra-${p.foto}.jpg` }}
            className="aspect-[16/9] w-full rounded-lg object-cover"
          />
          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              ["Tipo", p.tipo],
              ["Ciudad", p.ciudad],
              ["Precio", pesos(p.precio)],
              ["Propietario", p.cliente],
            ].map(([k, v]) => (
              <div key={k}>
                <dt className="text-muted-foreground">{k}</dt>
                <dd className="font-semibold">{v}</dd>
              </div>
            ))}
          </dl>
        </Card>

        <Card className="gap-4 p-5">
          <h2 className="text-[22px]">Tu decisión</h2>
          {decide ? (
            <>
              <Field>
                <Label htmlFor="asesor">Asesor responsable</Label>
                <Select
                  id="asesor"
                  value={asesor}
                  disabled={
                    !puede("asignar-cualquier-publicacion-a-otro-usuario") &&
                    !puede("asignar-sus-publicaciones-a-otro-usuario")
                  }
                  onChange={(e) => setAsesor(e.target.value)}
                >
                  {asesoresDe(equipo).map((u) => (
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
                  onChange={(e) => setNota(e.target.value)}
                />
              </Field>
              <Button onClick={() => setAccion("aprobar")}>
                Aprobar y pasar a firma
              </Button>
              <Button variant="outline" onClick={() => setAccion("cambios")}>
                Pedir cambios al propietario
              </Button>
              <Button
                variant="destructive"
                onClick={() => setAccion("rechazar")}
              >
                Rechazar publicación
              </Button>
            </>
          ) : (
            <p className="text-muted-foreground">
              {p.estado === "En revisión"
                ? "Tu tipo de usuario no puede aprobar ni devolver esta publicación."
                : `Ya está en «${p.estado}».`}
              {p.mensaje && ` Mensaje enviado: ${p.mensaje}`}
            </p>
          )}
          <Link
            href="/publicaciones"
            className={buttonVariants({ variant: "ghost" })}
          >
            Volver a publicaciones
          </Link>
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
