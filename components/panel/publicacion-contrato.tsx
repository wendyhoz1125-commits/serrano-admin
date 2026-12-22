"use client"

/* El contrato se llena solo con el general y lo firma el propietario desde su
   cuenta: aquí solo se consulta. */
import Link from "next/link"
import { useState } from "react"

import { HojaContrato } from "@/components/panel/editor-contrato"
import { Badge } from "@/components/ui/badge"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Dialog, DialogContent } from "@/components/ui/dialog"
import { type Publicacion } from "@/lib/casos"
import { comoHtml, contratoGeneral, llenarContrato } from "@/lib/contrato"

export function ContratoPublicacion({ p }: { p: Publicacion }) {
  const [ver, setVer] = useState(false)
  const general = contratoGeneral.useValor()
  const firmado = p.estado === "Publicado"
  const enviado = firmado || p.estado === "Contrato"

  return (
    <Card className="gap-4 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-[22px]">Contrato</h2>
        <Badge variant={firmado ? "success" : "secondary"}>
          {firmado ? "Firmado" : enviado ? "Enviado" : "Pendiente"}
        </Badge>
      </div>
      <p className="text-muted-foreground">
        {p.firma
          ? `${p.firma.nombre} el ${p.firma.fecha}. `
          : firmado
            ? `Lo firmó ${p.cliente} en la plataforma. `
            : enviado
              ? `${p.cliente} todavía no ha firmado. `
              : "Se envía solo cuando los documentos estén validados. "}
        Se llena con el contrato general y no se edita por publicación.
      </p>
      <div className="flex flex-wrap gap-2.5">
        <Button variant="outline" onClick={() => setVer(true)}>
          Ver contrato
        </Button>
        {p.inmueble && (
          <Link
            href={`/inmuebles/ficha?id=${p.inmueble}`}
            className={buttonVariants({ variant: "outline" })}
          >
            Ver en el inventario
          </Link>
        )}
      </div>

      <Dialog open={ver} onOpenChange={setVer}>
        {ver && (
          <DialogContent
            className="max-w-[900px]"
            ampliable
            title="Contrato de corretaje"
            description={`Contrato de ${p.titulo}.`}
          >
            <HojaContrato
              html={comoHtml(p.contrato ?? llenarContrato(general, p))}
            />
          </DialogContent>
        )}
      </Dialog>
    </Card>
  )
}
