"use client"

import { useSearchParams } from "next/navigation"
import { useState } from "react"

import { Confirmar } from "@/components/panel/confirmar"
import { PageHead } from "@/components/panel/page-head"
import { SinPermiso } from "@/components/panel/sin-permiso"
import { Alert } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  alcanza,
  ETAPAS_OFERTA,
  ofertas,
  reemplazar,
  type Oferta,
} from "@/lib/casos"
import { guardarInmueble, inmuebles, pesos } from "@/lib/inmuebles"
import { useResumen } from "@/lib/inicio"
import { useSesion } from "@/lib/session"
import { cn } from "@/lib/utils"

const ESPERA = [
  "Falta que el vendedor responda",
  "El vendedor decide la oferta",
  "Pago pendiente: el comprador",
  "Falta firmar la promesa",
  "Falta la notaría",
]

export function OfertasView() {
  const { ofertas: abiertas } = useResumen()
  const inicial = useSearchParams().get("id")
  const [id, setId] = useState(inicial)
  const [etapa, setEtapa] = useState<number | null>(null)
  const [aviso, setAviso] = useState("")

  if (!abiertas) return <SinPermiso seccion="Ofertas y cierres" />

  const visibles = abiertas.filter((o) => etapa === null || o.etapa === etapa)
  const elegida = visibles.find((o) => o.id === id) ?? visibles[0]

  return (
    <>
      <PageHead
        title="Ofertas y cierres"
        subtitle="Cada oferta pasa por 5 etapas. Aquí ves en cuál está y qué falta."
      />
      {aviso && <Alert variant="success">{aviso}</Alert>}
      <div className="grid grid-cols-[repeat(auto-fit,minmax(150px,1fr))] gap-3">
        {ETAPAS_OFERTA.map((nombre, i) => (
          <button
            key={nombre}
            type="button"
            aria-pressed={etapa === i}
            onClick={() => setEtapa(etapa === i ? null : i)}
            className={cn(
              "cursor-pointer rounded-xl bg-card p-4 text-left ring-1 ring-foreground/10 hover:ring-foreground/40",
              etapa === i && "ring-2 ring-primary hover:ring-primary"
            )}
          >
            <span className="block text-muted-foreground">
              {i + 1} · {nombre}
            </span>
            <b className="font-heading text-3xl">
              {abiertas.filter((o) => o.etapa === i).length}
            </b>
          </button>
        ))}
      </div>

      <Table label="Ofertas">
        <TableHeader>
          <TableRow>
            <TableHead>Inmueble</TableHead>
            <TableHead>Comprador</TableHead>
            <TableHead>Vendedor</TableHead>
            <TableHead>Oferta</TableHead>
            <TableHead>Etapa y quién espera</TableHead>
            <TableHead>
              <span className="sr-only">Acciones</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {visibles.map((o) => (
            <TableRow
              key={o.id}
              className={cn(o.id === elegida?.id && "bg-muted")}
            >
              <TableCell>
                <b className="block">{o.inmueble}</b>
                <span className="text-muted-foreground">
                  {o.ciudad} · {pesos(o.precio)}
                </span>
              </TableCell>
              <TableCell>{o.comprador}</TableCell>
              <TableCell>{o.vendedor}</TableCell>
              <TableCell className="font-semibold">{pesos(o.valor)}</TableCell>
              <TableCell>
                <b className="block">
                  {o.etapa + 1} · {ETAPAS_OFERTA[o.etapa]}
                </b>
                <span className="text-muted-foreground">{ESPERA[o.etapa]}</span>
              </TableCell>
              <TableCell className="text-right">
                <Button
                  size="sm"
                  variant="outline"
                  aria-pressed={o.id === elegida?.id}
                  onClick={() => setId(o.id)}
                >
                  Ver
                </Button>
              </TableCell>
            </TableRow>
          ))}
          {visibles.length === 0 && (
            <TableRow>
              <TableCell colSpan={6}>No hay ofertas en esta etapa.</TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>

      {elegida && <Detalle o={elegida} onListo={setAviso} />}
    </>
  )
}

function Detalle({ o, onListo }: { o: Oferta; onListo: (t: string) => void }) {
  const { usuario, puede } = useSesion()
  const mia = alcanza(usuario?.id, puede)
  const responde = mia(
    "responder-cualquier-oferta",
    "responder-solo-sus-ofertas"
  )(o)
  const actualiza = puede("actualizar-la-etapa-del-cierre")

  const guardar = (cambio: Partial<Oferta>, aviso: string) => {
    reemplazar(ofertas, { ...o, ...cambio })
    /* El inmueble se actualiza solo con lo que pasó en la oferta. */
    const inmueble = inmuebles.leer().find((i) => i.titulo === o.inmueble)
    if (inmueble) guardarInmueble(inmueble)
    onListo(aviso)
  }
  const avanzar = (boton: string, detalle: string, aviso: string) => (
    <Confirmar
      boton={boton}
      titulo={boton}
      detalle={detalle}
      onConfirmar={() =>
        guardar(
          o.etapa === 4 ? { cierre: "Entregada" } : { etapa: o.etapa + 1 },
          aviso
        )
      }
    />
  )

  return (
    <Card aria-label="Oferta seleccionada" className="gap-4 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-[22px]">
          {o.inmueble} · oferta de {pesos(o.valor)}
        </h2>
        <Badge variant="info">
          {o.etapa + 1} · {ETAPAS_OFERTA[o.etapa]}
        </Badge>
      </div>
      <p className="text-muted-foreground">
        Comprador: {o.comprador} · Vendedor: {o.vendedor}. {ESPERA[o.etapa]}.
      </p>
      <div className="flex flex-wrap gap-3">
        {o.etapa === 0 &&
          responde &&
          avanzar(
            "Pasar a revisión",
            `La oferta de ${o.comprador} queda para que ${o.vendedor} decida.`,
            "La oferta pasó a revisión."
          )}
        {o.etapa === 1 &&
          responde &&
          avanzar(
            "Registrar que aceptó",
            `${o.vendedor} aceptó. ${o.comprador} tendrá que pagar el apartado de ${pesos(o.valor / 100)}.`,
            "Oferta aceptada: falta el apartado."
          )}
        {o.etapa <= 1 && responde && (
          <Confirmar
            boton="Registrar que rechazó"
            variant="destructive"
            titulo="Rechazar la oferta"
            detalle={`Se cierra la oferta de ${o.comprador}. No se puede deshacer.`}
            onConfirmar={() =>
              guardar({ cierre: "Rechazada" }, "Oferta rechazada.")
            }
          />
        )}
        {o.etapa === 2 && responde && (
          <Button
            onClick={() =>
              onListo(
                `Le recordamos el pago a ${o.comprador}. (Modo de prueba: no se envía nada.)`
              )
            }
          >
            Recordar el pago al comprador
          </Button>
        )}
        {o.etapa === 3 &&
          actualiza &&
          avanzar(
            "Registrar firma de la promesa",
            "Confirma que comprador y vendedor firmaron la promesa de compra.",
            "Promesa firmada: faltan las escrituras."
          )}
        {o.etapa === 4 &&
          actualiza &&
          avanzar(
            "Registrar entrega de escrituras",
            "Se cierra la venta y sale de las ofertas en curso.",
            "Escrituras entregadas: venta cerrada."
          )}
      </div>
      {o.etapa === 2 && (
        <p className="text-muted-foreground">
          La pasarela confirma el apartado; no se marca a mano.
        </p>
      )}
    </Card>
  )
}
