"use client"

/* La promesa (adjunta o escrita aquí) y la escritura, con su trazabilidad. */
import { useState } from "react"

import { CampoMotivo } from "@/components/panel/campo-motivo"
import { MensajeError } from "@/components/panel/campo"
import {
  EditorContrato,
  HojaContrato,
  limpiar,
  sinTexto,
} from "@/components/panel/editor-contrato"
import { abrir } from "@/components/panel/publicacion-contrato"
import { Badge } from "@/components/ui/badge"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Dialog, DialogContent, DialogFooter } from "@/components/ui/dialog"
import { Field, Input, Label } from "@/components/ui/input"
import type { DocumentoOferta, Oferta } from "@/lib/casos"
import { DOCUMENTOS_OFERTA, guardarOferta } from "@/lib/ofertas"
import { promesaDe } from "@/lib/promesa"

/* El archivo se guarda en el navegador, que tiene poco espacio. */
const MAXIMO = 1.5 * 1024 * 1024

export function DocumentosOferta({
  o,
  quien,
  puede,
}: {
  o: Oferta
  quien: string
  puede: boolean
}) {
  /* La promesa se prepara desde el apartado; la firmada y la escritura
     aparecen en su etapa. */
  const desde = { promesa: 2, promesaFirmada: 3, escritura: 4 }
  const claves = (Object.keys(DOCUMENTOS_OFERTA) as DocumentoOferta[]).filter(
    (k) =>
      o.etapa >= desde[k] &&
      /* Con la promesa ya firmada solo queda la copia firmada. */
      !(k === "promesa" && o.etapa >= 4)
  )
  const [error, setError] = useState<{ de: string; texto: string }>()
  const [motivo, setMotivo] = useState("")
  const [cambiando, setCambiando] = useState<DocumentoOferta>()

  /* La promesa abierta en el editor o en la vista de lectura. */
  const [hoja, setHoja] = useState<"ver" | "editar">()
  const [borrador, setBorrador] = useState("")
  const promesa = o.documentos?.promesa
  /* Ya firmada, el texto no cambia. */
  const modifica = puede && !o.cierre && (o.etapa === 2 || o.etapa === 3)

  function editar() {
    setBorrador(promesa?.texto ?? promesaDe(o))
    setMotivo("")
    setError(undefined)
    setHoja("editar")
  }

  function guardarPromesa() {
    const fallo = (texto: string) => setError({ de: "hoja", texto })
    if (promesa && !motivo.trim())
      return fallo("Escribe por qué haces el cambio.")
    const guardado = guardarOferta(
      o,
      {
        documentos: {
          ...o.documentos,
          promesa: {
            nombre: "Creada en la plataforma",
            fecha: new Date().toLocaleDateString("es-CO"),
            texto: limpiar(borrador),
          },
        },
      },
      quien,
      {
        accion: promesa ? "Modificó la promesa" : "Creó la promesa",
        campo: DOCUMENTOS_OFERTA.promesa,
        antes: promesa?.nombre,
        despues: "Creada en la plataforma",
        motivo: promesa ? motivo.trim() : undefined,
      }
    )
    if (!guardado)
      return fallo("No pudimos guardar: el navegador no tiene espacio.")
    setError(undefined)
    setMotivo("")
    setCambiando(undefined)
    setHoja(undefined)
  }

  function subir(clave: DocumentoOferta, archivo?: File) {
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
      const nombre = DOCUMENTOS_OFERTA[clave]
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
        {claves.map((k) => {
          const d = o.documentos?.[k]
          const nombre = DOCUMENTOS_OFERTA[k]
          const soloDescarga = k === "promesaFirmada" && o.etapa >= 4
          const elige =
            !soloDescarga && puede && !o.cierre && (!d || cambiando === k)
          return (
            <li key={k} className="flex flex-col gap-2 py-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <div className="min-w-0 flex-1 basis-56">
                  <b className="block">{nombre}</b>
                  <span className="text-sm text-muted-foreground">
                    {d
                      ? `${d.nombre} · ${d.texto ? "el" : "adjuntado el"} ${d.fecha}`
                      : "Sin archivo"}
                  </span>
                </div>
                <Badge variant={d ? "success" : "secondary"}>
                  {d ? (d.texto ? "Creada" : "Adjunto") : "Pendiente"}
                </Badge>
                {soloDescarga && d?.datos && (
                  <a
                    href={d.datos}
                    download={d.nombre}
                    className={buttonVariants({ size: "sm" })}
                  >
                    Descargar
                  </a>
                )}
                {d && !soloDescarga && (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => (d.datos ? abrir(d.datos) : setHoja("ver"))}
                  >
                    Ver
                  </Button>
                )}
                {d &&
                  !soloDescarga &&
                  puede &&
                  !o.cierre &&
                  cambiando !== k && (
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
              {k === "promesa" && modifica && (
                <div>
                  <Button size="sm" onClick={editar}>
                    {promesa?.texto ? "Modificar promesa" : "Crear promesa"}
                  </Button>
                </div>
              )}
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
                      onChange={(e) => subir(k, e.target.files?.[0])}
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

      <Dialog
        open={!!hoja}
        onOpenChange={(abierto) => !abierto && setHoja(undefined)}
      >
        {hoja && (
          <DialogContent
            className="max-w-[900px]"
            ampliable
            title="Promesa de compraventa"
            description={`${o.inmueble} · ${o.comprador} y ${o.vendedor}.`}
          >
            {hoja === "ver" ? (
              <HojaContrato
                titulo="Promesa de compraventa"
                html={promesa?.texto ?? ""}
              />
            ) : (
              <>
                <EditorContrato
                  titulo="Promesa de compraventa"
                  inicial={borrador}
                  alto="max-h-[35vh]"
                  onChange={setBorrador}
                />
                {promesa && (
                  <CampoMotivo
                    id="motivo-promesa"
                    value={motivo}
                    onChange={(v) => {
                      setMotivo(v)
                      setError(undefined)
                    }}
                  />
                )}
                {error?.de === "hoja" && (
                  <MensajeError id="error-hoja">{error.texto}</MensajeError>
                )}
                <DialogFooter>
                  <Button
                    disabled={sinTexto(borrador)}
                    onClick={guardarPromesa}
                  >
                    Guardar promesa
                  </Button>
                </DialogFooter>
              </>
            )}
          </DialogContent>
        )}
      </Dialog>
    </Card>
  )
}
