"use client"

/* Las ofertas como las ve el cliente en su plataforma: tarjetas con estado,
   etapa y el botón al frente. */
import { EllipsisVertical, Eye, History } from "lucide-react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { useState } from "react"

import { FotoInmueble } from "@/components/panel/foto-inmueble"
import { OfertaDetalle } from "@/components/panel/oferta-detalle"
import { PageHead } from "@/components/panel/page-head"
import { SinPermiso } from "@/components/panel/sin-permiso"
import { Badge } from "@/components/ui/badge"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Input, Select } from "@/components/ui/input"
import { ETAPAS_OFERTA, ofertas, type Oferta } from "@/lib/casos"
import { useResumen } from "@/lib/inicio"
import { inmuebles, pesos } from "@/lib/inmuebles"
import { acordado, estadoDe, textoEtapa, turno } from "@/lib/ofertas"

export function OfertasView() {
  const { ofertas: abiertas } = useResumen()
  const todas = ofertas.useValor()
  const id = useSearchParams().get("id")
  const [buscar, setBuscar] = useState("")
  const [etapa, setEtapa] = useState("")

  if (!abiertas) return <SinPermiso seccion="Ofertas y cierres" />

  /* Las cerradas salen del resumen, pero siguen a la mano de quien las lleva. */
  const lleva = new Set(abiertas.map((o) => o.asesor))
  const cerradas = todas.filter((o) => o.cierre && lleva.has(o.asesor))

  const elegida = [...abiertas, ...cerradas].find((o) => o.id === id)
  if (elegida) return <OfertaDetalle key={elegida.id} o={elegida} />

  const coincide = (o: Oferta) =>
    `${o.inmueble} ${o.comprador} ${o.vendedor}`
      .toLowerCase()
      .includes(buscar.trim().toLowerCase())
  const deLaEtapa = (o: Oferta) => etapa === "" || o.etapa === Number(etapa)
  /* Primero las que piden algo al equipo. */
  const visibles = abiertas
    .filter((o) => coincide(o) && deLaEtapa(o))
    .sort((a, b) => Number(turno(b).serrano) - Number(turno(a).serrano))

  const resumen: [string, number][] = [
    ["Ofertas en curso", abiertas.length],
    ["Te toca actuar", abiertas.filter((o) => turno(o).serrano).length],
    ["Contraofertas", abiertas.filter((o) => o.contra).length],
    ["Cerradas", cerradas.length],
  ]

  return (
    <>
      <PageHead
        title="Ofertas y cierres"
        subtitle="En qué va cada oferta y lo que le toca hacer a Serrano."
      />

      <Card className="grid grid-cols-2 gap-4 p-5 md:grid-cols-4">
        {resumen.map(([texto, n]) => (
          <div key={texto}>
            <b className="block font-heading text-3xl">{n}</b>
            <span className="text-muted-foreground">{texto}</span>
          </div>
        ))}
      </Card>

      <div className="flex flex-wrap gap-3">
        <Input
          type="search"
          aria-label="Buscar ofertas"
          placeholder="Buscar por inmueble, comprador o vendedor"
          className="h-9 w-full sm:w-[420px]"
          value={buscar}
          onChange={(e) => setBuscar(e.target.value)}
        />
        <Select
          aria-label="Etapa"
          className="h-9 w-full sm:w-[300px]"
          value={etapa}
          onChange={(e) => setEtapa(e.target.value)}
        >
          <option value="">Todas las etapas</option>
          {ETAPAS_OFERTA.map((nombre, i) => (
            <option key={nombre} value={i}>
              {i + 1} · {nombre} ({abiertas.filter((o) => o.etapa === i).length}
              )
            </option>
          ))}
        </Select>
      </div>

      <div className="flex flex-col gap-4">
        {visibles.map((o) => (
          <Tarjeta key={o.id} o={o} />
        ))}
        {visibles.length === 0 && (
          <p className="text-muted-foreground">
            No hay ofertas con ese filtro.
          </p>
        )}
      </div>

      {cerradas.length > 0 && (
        <section aria-labelledby="cerradas" className="flex flex-col gap-4">
          <h2 id="cerradas" className="text-2xl">
            Ofertas cerradas
          </h2>
          {cerradas.filter(coincide).map((o) => (
            <Tarjeta key={o.id} o={o} />
          ))}
        </section>
      )}
    </>
  )
}

const opcion = "cursor-pointer gap-2 px-2 py-2"

function Tarjeta({ o }: { o: Oferta }) {
  const inmueble = inmuebles.useValor().find((i) => i.titulo === o.inmueble)
  const estado = estadoDe(o)
  const { serrano, texto } = turno(o)
  const detalle = `/ofertas?id=${o.id}`

  return (
    <Card className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-5 px-6 py-5 max-sm:grid-cols-1 max-sm:px-5">
      <FotoInmueble
        foto={inmueble?.fotos?.[0]}
        className="size-24 rounded-xl max-sm:h-40 max-sm:w-full"
      />
      <div className="flex min-w-0 flex-col items-start gap-2">
        <Badge variant={estado.variante}>{estado.texto}</Badge>
        <div className="flex flex-wrap items-center gap-x-8 gap-y-1">
          <div className="min-w-0 sm:w-[320px]">
            <h2 className="text-[22px]">{o.inmueble}</h2>
            <span className="text-muted-foreground">
              {o.comprador} → {o.vendedor}
            </span>
          </div>
          <b className="font-heading text-[22px] whitespace-nowrap">
            {pesos(acordado(o))}
          </b>
        </div>
        <p>{o.cierre ? texto : `${textoEtapa(o.etapa)} · ${texto}`}</p>
      </div>
      <div className="flex items-center gap-2 max-sm:w-full">
        <Link
          href={detalle}
          className={buttonVariants({
            variant: serrano ? "default" : "outline",
            className: "min-w-32 max-sm:flex-1",
          })}
        >
          {serrano ? "Continuar" : "Ver"}
        </Link>
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button
                variant="outline"
                size="icon-sm"
                aria-label={`Acciones de la oferta de ${o.comprador}`}
              />
            }
          >
            <EllipsisVertical aria-hidden />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-52">
            <DropdownMenuItem
              className={opcion}
              render={<Link href={detalle} />}
            >
              <Eye aria-hidden />
              Ver
            </DropdownMenuItem>
            <DropdownMenuItem
              className={opcion}
              render={<Link href={`/ofertas/trazabilidad?id=${o.id}`} />}
            >
              <History aria-hidden />
              Trazabilidad
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </Card>
  )
}
