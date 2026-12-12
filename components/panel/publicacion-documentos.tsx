"use client"

/* Los documentos que envió el propietario: se revisan uno por uno. */
import { useState } from "react"

import { CampoMotivo } from "@/components/panel/campo-motivo"
import { MensajeError } from "@/components/panel/campo"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
} from "@/components/ui/dialog"
import { Field, Label } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import {
  documentosDe,
  type Publicacion,
  type RevisionDocumento,
} from "@/lib/casos"
import { useSesion } from "@/lib/session"
import { guardarPublicacion } from "@/lib/trazabilidad"
import { nombreCompleto } from "@/lib/usuarios"

export function DocumentosPublicacion({
  p,
  puede,
}: {
  p: Publicacion
  puede: boolean
}) {
  const { usuario } = useSesion()
  const quien = usuario ? nombreCompleto(usuario) : "Equipo Serrano"
  const [ver, setVer] = useState("")
  const [rechazo, setRechazo] = useState("")
  const [motivo, setMotivo] = useState("")
  const [reaprobado, setReaprobado] = useState("")
  const [error, setError] = useState("")
  const lista = documentosDe(p)
  const revisa = puede && p.estado === "En revisión"
  const aprobados = lista.filter((d) => p.documentos?.[d]?.aprobado).length

  function marcar(
    documento: string,
    revision: RevisionDocumento,
    porque = revision.motivo
  ) {
    const guardado = guardarPublicacion(
      {
        ...p,
        documentos: { ...p.documentos, [documento]: revision },
      },
      quien,
      { motivo: porque }
    )
    setError(
      guardado ? "" : "No pudimos guardar: el navegador no tiene espacio."
    )
    setRechazo("")
    setReaprobado("")
  }

  return (
    <Card className="gap-3 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-[22px]">Documentos</h2>
        {revisa && (
          <span className="text-muted-foreground">
            {aprobados} de {lista.length} aprobados
          </span>
        )}
      </div>
      <ul className="flex flex-col divide-y">
        {lista.map((d) => {
          const r = p.documentos?.[d]
          return (
            <li key={d} className="flex flex-wrap items-center gap-2.5 py-3">
              <div className="min-w-0 flex-1 basis-56">
                <b className="block">{d}</b>
                {r && !r.aprobado && (
                  <span className="text-sm text-muted-foreground">
                    Motivo: {r.motivo}
                  </span>
                )}
              </div>
              <Badge
                variant={
                  !r ? "secondary" : r.aprobado ? "success" : "destructive"
                }
              >
                {!r ? "Por revisar" : r.aprobado ? "Aprobado" : "Rechazado"}
              </Badge>
              <Button size="sm" variant="ghost" onClick={() => setVer(d)}>
                Ver
              </Button>
              {revisa && (
                <>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={r?.aprobado === true}
                    onClick={() => {
                      if (!r) return marcar(d, { aprobado: true })
                      setMotivo("")
                      setError("")
                      setReaprobado(d)
                    }}
                  >
                    Aprobar
                  </Button>
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() => {
                      setMotivo(r?.motivo ?? "")
                      setError("")
                      setRechazo(d)
                    }}
                  >
                    Rechazar
                  </Button>
                </>
              )}
            </li>
          )
        })}
      </ul>

      <Dialog open={!!ver} onOpenChange={(abierto) => !abierto && setVer("")}>
        {ver && (
          <DialogContent title={ver} description={`Enviado por ${p.cliente}.`}>
            <p className="rounded-lg border border-dashed p-8 text-center text-muted-foreground">
              Vista de ejemplo: el archivo se verá aquí cuando el portal lo
              envíe al servidor.
            </p>
          </DialogContent>
        )}
      </Dialog>

      <Dialog
        open={!!reaprobado}
        onOpenChange={(abierto) => !abierto && setReaprobado("")}
      >
        {reaprobado && (
          <DialogContent
            title="Aprobar documento"
            description={`${reaprobado}. Antes lo habías rechazado.`}
          >
            <CampoMotivo
              id="motivo-aprobar"
              value={motivo}
              onChange={(v) => {
                setMotivo(v)
                setError("")
              }}
            />
            <MensajeError id="motivo-aprobar-error">{error}</MensajeError>
            <DialogFooter>
              <DialogClose render={<Button variant="outline" />}>
                Cancelar
              </DialogClose>
              <Button
                onClick={() =>
                  motivo.trim()
                    ? marcar(reaprobado, { aprobado: true }, motivo)
                    : setError("Escribe por qué haces el cambio.")
                }
              >
                Aprobar documento
              </Button>
            </DialogFooter>
          </DialogContent>
        )}
      </Dialog>

      <Dialog
        open={!!rechazo}
        onOpenChange={(abierto) => !abierto && setRechazo("")}
      >
        {rechazo && (
          <DialogContent
            title="Rechazar documento"
            description={`${rechazo}. ${p.cliente} verá el motivo cuando le pidas cambios.`}
          >
            <Field>
              <Label htmlFor="motivo">Motivo</Label>
              <Textarea
                id="motivo"
                rows={3}
                aria-invalid={!!error}
                placeholder="Ej. Tiene más de 30 días de expedido."
                value={motivo}
                onChange={(e) => {
                  setMotivo(e.target.value)
                  setError("")
                }}
              />
            </Field>
            <MensajeError id="motivo-error">{error}</MensajeError>
            <DialogFooter>
              <DialogClose render={<Button variant="outline" />}>
                Cancelar
              </DialogClose>
              <Button
                variant="destructive"
                onClick={() =>
                  motivo.trim()
                    ? marcar(rechazo, {
                        aprobado: false,
                        motivo: motivo.trim(),
                      })
                    : setError("Escribe por qué lo rechazas.")
                }
              >
                Rechazar documento
              </Button>
            </DialogFooter>
          </DialogContent>
        )}
      </Dialog>
    </Card>
  )
}
