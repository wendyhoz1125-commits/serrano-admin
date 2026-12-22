"use client"

/* La promesa la genera la plataforma y se firma en línea; la escritura y el
   soporte del desembolso los adjunta el asesor. */
import { useState } from "react"

import { CampoMotivo } from "@/components/panel/campo-motivo"
import { MensajeError } from "@/components/panel/campo"
import { HojaContrato } from "@/components/panel/editor-contrato"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Dialog, DialogContent } from "@/components/ui/dialog"
import { Field, Input, Label } from "@/components/ui/input"
import type { DocumentoOferta, Oferta } from "@/lib/casos"
import { completa, guardarOferta } from "@/lib/ofertas"
import { promesaDe } from "@/lib/promesa"

/* El archivo se guarda en el navegador, que tiene poco espacio. */
const MAXIMO = 1.5 * 1024 * 1024

async function abrir(datos: string) {
  const archivo = await (await fetch(datos)).blob()
  const url = URL.createObjectURL(archivo)
  const enlace = document.createElement("a")
  enlace.href = url
  enlace.target = "_blank"
  enlace.rel = "noopener"
  enlace.click()
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}

export function DocumentosOferta({
  o,
  quien,
  puede,
}: {
  o: Oferta
  quien: string
  puede: boolean
}) {
  const [error, setError] = useState<{ de: string; texto: string }>()
  const [motivo, setMotivo] = useState("")
  const [cambiando, setCambiando] = useState<DocumentoOferta>()
  const [ver, setVer] = useState(false)

  const promesa = o.proyecto
    ? "Contrato de la unidad"
    : "Promesa de compraventa"
  const firmada = o.etapa > 3 || (!!o.firmas?.comprador && !!o.firmas.vendedor)
  /* Cada uno aparece cuando llega su paso. */
  const adjuntos: [DocumentoOferta, string][] = []
  if (o.liquidacion?.estado === "Aceptada")
    adjuntos.push(["escritura", "Escritura firmada en la notaría"])
  if (o.registro === "Registrada" && completa(o).financia)
    adjuntos.push(["soporte", "Soporte del desembolso del crédito"])

  function subir(clave: DocumentoOferta, nombre: string, archivo?: File) {
    if (!archivo) return
    const fallo = (texto: string) => setError({ de: clave, texto })
    const antes = o.documentos?.[clave]
    if (antes && !motivo.trim())
      return fallo("Escribe por qué lo reemplazas y vuelve a elegirlo.")
    if (archivo.type !== "application/pdf")
      return fallo("Sube el documento en PDF.")
    if (archivo.size > MAXIMO) return fallo("El archivo pesa más de 1,5 MB.")

    const lector = new FileReader()
    lector.onload = () => {
      const guardado = guardarOferta(
        o,
        {
          documentos: {
            ...o.documentos,
            [clave]: {
              nombre: archivo.name,
              fecha: new Date().toLocaleDateString("es-CO"),
              datos: String(lector.result),
            },
          },
        },
        quien,
        {
          accion: antes ? "Reemplazó un documento" : "Adjuntó un documento",
          campo: nombre,
          antes: antes?.nombre,
          despues: archivo.name,
          motivo: antes ? motivo.trim() : undefined,
        }
      )
      if (!guardado)
        return fallo("No pudimos guardar: el navegador no tiene espacio.")
      setError(undefined)
      setMotivo("")
      setCambiando(undefined)
    }
    lector.readAsDataURL(archivo)
  }

  return (
    <Card className="gap-3 p-5">
      <h2 className="text-[22px]">Documentos</h2>
      <ul className="flex flex-col divide-y">
        <li className="flex flex-wrap items-center gap-2.5 py-3">
          <div className="min-w-0 flex-1 basis-56">
            <b className="block">{promesa}</b>
            <span className="text-sm text-muted-foreground">
              La generó la plataforma con lo acordado
            </span>
          </div>
          <Badge variant={firmada ? "success" : "secondary"}>
            {firmada ? "Firmada" : "Pendiente"}
          </Badge>
          <Button size="sm" variant="ghost" onClick={() => setVer(true)}>
            Ver
          </Button>
        </li>
        {adjuntos.map(([k, nombre]) => {
          const d = o.documentos?.[k]
          const elige = puede && !o.cierre && (!d || cambiando === k)
          return (
            <li key={k} className="flex flex-col gap-2 py-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <div className="min-w-0 flex-1 basis-56">
                  <b className="block">{nombre}</b>
                  <span className="text-sm text-muted-foreground">
                    {d
                      ? `${d.nombre} · adjuntado el ${d.fecha}`
                      : "Sin archivo"}
                  </span>
                </div>
                <Badge variant={d ? "success" : "secondary"}>
                  {d ? "Adjunto" : "Pendiente"}
                </Badge>
                {d?.datos && (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => abrir(d.datos!)}
                  >
                    Ver
                  </Button>
                )}
                {d && puede && !o.cierre && cambiando !== k && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setCambiando(k)
                      setMotivo("")
                      setError(undefined)
                    }}
                  >
                    Reemplazar
                  </Button>
                )}
              </div>
              {elige && (
                <>
                  {d && (
                    <CampoMotivo
                      id={`motivo-${k}`}
                      value={motivo}
                      onChange={(v) => {
                        setMotivo(v)
                        setError(undefined)
                      }}
                    />
                  )}
                  <Field>
                    <Label htmlFor={`doc-${k}`}>
                      {d ? "Nuevo archivo" : "Adjuntar archivo"}
                    </Label>
                    <Input
                      id={`doc-${k}`}
                      type="file"
                      accept="application/pdf"
                      onChange={(e) => subir(k, nombre, e.target.files?.[0])}
                    />
                    <p className="text-sm text-muted-foreground">
                      PDF de máximo 1,5 MB.
                    </p>
                  </Field>
                </>
              )}
              {error?.de === k && (
                <MensajeError id={`error-${k}`}>{error.texto}</MensajeError>
              )}
            </li>
          )
        })}
      </ul>

      <Dialog open={ver} onOpenChange={setVer}>
        {ver && (
          <DialogContent
            className="max-w-[900px]"
            ampliable
            title={promesa}
            description={`${o.inmueble} · ${o.comprador} y ${o.vendedor}.`}
          >
            <HojaContrato
              titulo={promesa}
              html={o.documentos?.promesa?.texto ?? promesaDe(o)}
            />
          </DialogContent>
        )}
      </Dialog>
    </Card>
  )
}
