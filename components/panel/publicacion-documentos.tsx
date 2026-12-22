"use client"

/* Los documentos los valida la IA; el equipo solo los consulta. */
import { useState } from "react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Dialog, DialogContent } from "@/components/ui/dialog"
import { documentosDe, type Publicacion } from "@/lib/casos"

export function DocumentosPublicacion({ p }: { p: Publicacion }) {
  const [ver, setVer] = useState("")
  const revisando = p.estado === "Validación" && !p.excepcion
  /* El mensaje de una corrección empieza por el nombre del documento. */
  const falla = (d: string) =>
    p.excepcion?.documento === d ||
    ((p.estado === "Ajustes" || p.estado === "Rechazado") &&
      !!p.mensaje?.startsWith(d))

  return (
    <Card className="gap-3 p-5">
      <h2 className="text-[22px]">Documentos</h2>
      <p className="text-muted-foreground">
        {revisando
          ? "La IA los está validando. Tarda unos minutos."
          : "Los validó la IA. Nadie los aprueba a mano."}
      </p>
      <ul className="flex flex-col divide-y">
        {documentosDe(p).map((d) => (
          <li key={d} className="flex flex-wrap items-center gap-2.5 py-3">
            <b className="min-w-0 flex-1 basis-56">{d}</b>
            <Badge
              variant={
                revisando ? "secondary" : falla(d) ? "destructive" : "success"
              }
            >
              {revisando ? "Validando" : falla(d) ? "Rechazado" : "Validado"}
            </Badge>
            <Button
              size="sm"
              variant="ghost"
              aria-label={`Ver ${d}`}
              onClick={() => setVer(d)}
            >
              Ver
            </Button>
          </li>
        ))}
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
    </Card>
  )
}
