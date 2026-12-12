"use client"

/* El contrato de una publicación aprobada: verlo y modificarlo. El propietario
   lo firma desde la plataforma de clientes. */
import Link from "next/link"
import { useState } from "react"

import { CampoMotivo } from "@/components/panel/campo-motivo"
import { MensajeError } from "@/components/panel/campo"
import {
  EditorContrato,
  HojaContrato,
  limpiar,
  sinTexto,
} from "@/components/panel/editor-contrato"
import { Badge } from "@/components/ui/badge"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Dialog, DialogContent, DialogFooter } from "@/components/ui/dialog"
import { type Publicacion } from "@/lib/casos"
import { comoHtml, contratoGeneral, llenarContrato } from "@/lib/contrato"
import { useSesion } from "@/lib/session"
import { guardarPublicacion } from "@/lib/trazabilidad"
import { nombreCompleto } from "@/lib/usuarios"

const LLENO = "No pudimos guardar: el navegador no tiene espacio."

export async function abrir(datos: string) {
  const archivo = await (await fetch(datos)).blob()
  const url = URL.createObjectURL(archivo)
  const enlace = document.createElement("a")
  enlace.href = url
  enlace.target = "_blank"
  enlace.rel = "noopener"
  enlace.click()
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}

export function ContratoPublicacion({
  p,
  puede: decide,
}: {
  p: Publicacion
  puede: boolean
}) {
  const { usuario } = useSesion()
  const quien = usuario ? nombreCompleto(usuario) : "Equipo Serrano"
  const [ver, setVer] = useState(false)
  const [error, setError] = useState("")

  const firmado =
    !!p.firma || p.estado === "Agenda fotos" || p.estado === "Publicada"
  const general = contratoGeneral.useValor()
  const texto = comoHtml(p.contrato ?? llenarContrato(general, p))
  const enviado = p.estado !== "En revisión"
  const modifica =
    decide &&
    !firmado &&
    (p.estado === "En revisión" || p.estado === "Firma de contrato")
  const [borrador, setBorrador] = useState<string | null>(null)
  const [motivo, setMotivo] = useState("")

  function guardarTexto(nuevo?: string) {
    /* Ya enviado, el texto no vuelve a depender del general. */
    const contrato = nuevo ?? (enviado ? llenarContrato(general, p) : undefined)
    const cambia = comoHtml(contrato ?? llenarContrato(general, p)) !== texto
    if (cambia && !motivo.trim())
      return setError("Escribe por qué haces el cambio.")
    if (!guardarPublicacion({ ...p, contrato }, quien, { motivo }))
      return setError(LLENO)
    setMotivo("")
    setError("")
    setBorrador(null)
  }

  /* Sin servidor, la firma del propietario se simula. */
  function simularFirma() {
    const guardado = guardarPublicacion(
      {
        ...p,
        /* Lo firmado ya no cambia. */
        contrato: texto,
        firma: {
          nombre: `Firmado por ${p.cliente} en la plataforma`,
          fecha: new Date().toLocaleDateString("es-CO"),
        },
      },
      quien
    )
    setError(guardado ? "" : LLENO)
  }

  return (
    <Card className="gap-4 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-[22px]">Contrato</h2>
        <Badge variant={firmado ? "success" : "secondary"}>
          {firmado ? "Firmado" : enviado ? "Enviado, sin firma" : "Sin enviar"}
        </Badge>
      </div>
      <p className="text-muted-foreground">
        {p.firma
          ? `${p.firma.nombre} · registrado el ${p.firma.fecha}`
          : firmado
            ? "No hay un archivo firmado guardado para esta publicación."
            : enviado
              ? `${p.cliente} todavía no ha firmado.`
              : "Verifícalo antes de aprobar: es el que se le enviará para firmar."}
      </p>
      <div className="flex flex-wrap gap-2.5">
        {p.firma?.datos && (
          <Button onClick={() => abrir(p.firma!.datos!)}>
            Ver contrato firmado
          </Button>
        )}
        <Button
          variant="outline"
          onClick={() => {
            setBorrador(null)
            setVer(true)
          }}
        >
          {modifica ? "Ver o modificar contrato" : "Ver contrato"}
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

      {p.estado === "Firma de contrato" && !p.firma && decide && (
        <Button variant="outline" className="self-start" onClick={simularFirma}>
          Modo de prueba: el propietario firmó
        </Button>
      )}
      <MensajeError id="contrato-error">{error}</MensajeError>

      <Dialog open={ver} onOpenChange={setVer}>
        {ver && (
          <DialogContent
            className="max-w-[900px]"
            ampliable
            title="Contrato de corretaje"
            description={
              borrador === null
                ? p.contrato && !firmado && p.estado === "En revisión"
                  ? "Tiene cambios propios de esta publicación."
                  : `Contrato de ${p.titulo}.`
                : "Los cambios valen solo para esta publicación."
            }
          >
            {borrador === null ? (
              <HojaContrato html={texto} />
            ) : (
              <>
                <EditorContrato
                  inicial={texto}
                  alto="max-h-[35vh]"
                  onChange={setBorrador}
                />
                <CampoMotivo
                  id="motivo-contrato"
                  value={motivo}
                  onChange={(v) => {
                    setMotivo(v)
                    setError("")
                  }}
                />
                <MensajeError id="motivo-contrato-error">{error}</MensajeError>
              </>
            )}
            {modifica && (
              <DialogFooter>
                {borrador === null ? (
                  <Button onClick={() => setBorrador(texto)}>
                    Modificar contrato
                  </Button>
                ) : (
                  <>
                    <Button variant="outline" onClick={() => guardarTexto()}>
                      Usar el general
                    </Button>
                    <Button
                      disabled={sinTexto(borrador)}
                      onClick={() => guardarTexto(limpiar(borrador))}
                    >
                      Guardar contrato
                    </Button>
                  </>
                )}
              </DialogFooter>
            )}
          </DialogContent>
        )}
      </Dialog>
    </Card>
  )
}
