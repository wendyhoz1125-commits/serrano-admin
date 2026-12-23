"use client"

/* Lo que la validación no pudo resolver: qué pasó y qué hace el equipo. */
import { useState } from "react"

import { MensajeError } from "@/components/panel/campo"
import { Confirmar } from "@/components/panel/confirmar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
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
import { reemplazar, type Publicacion, publicaciones } from "@/lib/casos"
import { contratoGeneral, llenarContrato } from "@/lib/contrato"
import { guardarInmueble, inmuebles, pesos } from "@/lib/inmuebles"
import { EXCEPCIONES } from "@/lib/publicaciones"
import { guardarPublicacion } from "@/lib/trazabilidad"

export function DetalleExcepcion({ p }: { p: Publicacion }) {
  const e = p.excepcion!
  const { titulo, explica } = EXCEPCIONES[e.tipo]
  return (
    <Card
      data-recorrido="excepcion"
      className="gap-4 border-l-[6px] border-primary p-5"
    >
      <h2 className="text-xl">{titulo}</h2>
      <p>{explica}</p>
      {e.detalle.length > 0 && (
        <ul className="flex flex-col divide-y">
          {e.detalle.map(([que, resultado]) => (
            <li key={que} className="flex flex-wrap items-center gap-3 py-2">
              <div className="min-w-0 flex-1 basis-56">
                <b className="block">{que}</b>
                <span className="text-muted-foreground">{resultado}</span>
              </div>
              <Badge variant="destructive">
                {e.tipo === "identidad" ? "Fallido" : "Rechazado"}
              </Badge>
            </li>
          ))}
        </ul>
      )}
      {e.otra && (
        <Table label="Las dos publicaciones">
          <TableHeader>
            <TableRow>
              <TableHead>Matrícula {e.matricula}</TableHead>
              <TableHead>En línea</TableHead>
              <TableHead>Nueva</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {[
              ["Usado", `${e.otra.titulo} · ${e.otra.codigo}`, p.titulo],
              ["Quién la envió", e.otra.cliente, p.cliente],
              ["Desde", e.otra.desde, p.cuando],
              ["Precio", pesos(e.otra.precio), pesos(p.precio)],
              ["Contrato", "Firmado", "Sin firmar"],
            ].map(([dato, enLinea, nueva]) => (
              <TableRow key={dato}>
                <TableCell className="text-muted-foreground">{dato}</TableCell>
                <TableCell className="font-semibold">{enLinea}</TableCell>
                <TableCell className="font-semibold">{nueva}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
      {e.mensaje && (
        <p>
          <b>{p.cliente}:</b> “{e.mensaje}”
        </p>
      )}
    </Card>
  )
}

export function ResolverExcepcion({
  p,
  quien,
  onListo,
}: {
  p: Publicacion
  quien: string
  onListo: (aviso: string) => void
}) {
  const { salidas, pie, titulo } = EXCEPCIONES[p.excepcion!.tipo]
  const [motivo, setMotivo] = useState("")
  const [error, setError] = useState("")
  const general = contratoGeneral.useValor()

  function resolver(n: number) {
    const s = salidas[n]
    if (!motivo.trim()) return setError("Escribe el motivo.")
    const pasaAFirma = s.cambio.estado === "Contrato"
    const guardado = guardarPublicacion(
      {
        ...p,
        ...s.cambio,
        excepcion: undefined,
        ...(s.avisa && { mensaje: motivo.trim() }),
        ...(pasaAFirma && { contrato: llenarContrato(general, p) }),
      },
      quien,
      {
        detalle: [
          `Resolvió la excepción «${titulo}»: ${s.boton}. Motivo: ${motivo.trim()}`,
        ],
      }
    )
    if (!guardado)
      return setError("No pudimos guardar: el navegador no tiene espacio.")
    const otra = p.excepcion?.otra
    if (s.retiraOtra && otra) {
      const ficha = inmuebles.leer().find((i) => i.id === otra.codigo)
      if (ficha)
        guardarInmueble(
          { ...ficha, disponibilidad: "Retirado" },
          `Se aceptó otra publicación con la misma matrícula. ${motivo.trim()}`
        )
      const anterior = publicaciones
        .leer()
        .find((x) => x.inmueble === otra.codigo)
      if (anterior)
        reemplazar(publicaciones, {
          ...anterior,
          estado: "Rechazado",
          mensaje: motivo.trim(),
        })
    }
    onListo(`${s.aviso} (Modo de prueba: no se envían correos.)`)
  }

  return (
    <>
      <Field>
        <Label htmlFor="motivo-excepcion">Motivo</Label>
        <Textarea
          id="motivo-excepcion"
          rows={3}
          aria-invalid={!!error}
          placeholder="Queda en la trazabilidad"
          value={motivo}
          onChange={(e) => {
            setMotivo(e.target.value)
            setError("")
          }}
        />
      </Field>
      <MensajeError id="motivo-excepcion-error">{error}</MensajeError>
      {salidas.map((s, n) =>
        s.retiraOtra ? (
          <Confirmar
            key={s.boton}
            boton={s.boton}
            variant="outline"
            titulo={s.boton}
            detalle={`${p.excepcion?.otra?.titulo} sale del sitio y ${p.excepcion?.otra?.cliente} recibe el motivo.`}
            onConfirmar={() => resolver(n)}
          />
        ) : (
          <Button
            key={s.boton}
            variant={n ? "outline" : "default"}
            onClick={() => resolver(n)}
          >
            {s.boton}
          </Button>
        )
      )}
      <Button
        variant="ghost"
        onClick={() =>
          onListo(
            `Le escribimos a ${p.cliente}${p.excepcion?.otra ? ` y a ${p.excepcion.otra.cliente}` : ""}. (Modo de prueba.)`
          )
        }
      >
        {p.excepcion?.otra ? "Escribir a los dos" : "Escribir al propietario"}
      </Button>
      <p className="text-sm text-muted-foreground">{pie}</p>
    </>
  )
}
