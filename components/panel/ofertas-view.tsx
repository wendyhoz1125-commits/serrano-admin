"use client"

/* Todo lo que tiene ofertas, con lo pendiente del equipo primero. Las de cada
   uno se ven en el detalle de su publicación. */
import {
  ClipboardCheck,
  EllipsisVertical,
  Eye,
  History,
  Tag,
} from "lucide-react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { useEffect, useState } from "react"

import { EmptyState } from "@/components/panel/empty-state"
import { FotoInmueble } from "@/components/panel/foto-inmueble"
import { OfertaDetalle } from "@/components/panel/oferta-detalle"
import { PageHead } from "@/components/panel/page-head"
import { SinPermiso } from "@/components/panel/sin-permiso"
import { Volver } from "@/components/panel/volver"
import { Badge } from "@/components/ui/badge"
import { Button, buttonVariants } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Input, Select } from "@/components/ui/input"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Tip } from "@/components/ui/tooltip"
import { alcanza, ofertas, type Oferta } from "@/lib/casos"
import { useResumen } from "@/lib/inicio"
import { inmuebles, pesos } from "@/lib/inmuebles"
import {
  acordado,
  completa,
  diferencia,
  enVenta,
  esDe,
  estadoDe,
  etapasDe,
  ESTADOS_OFERTA,
  FORMAS_PAGO,
  turno,
} from "@/lib/ofertas"
import { useSesion } from "@/lib/session"

/** Las ofertas de lo publicado se ven en su publicación; el resto, aquí. */
function useEnlace() {
  const { publicaciones } = useResumen()
  return (o: Oferta) => {
    const p = publicaciones?.find((x) => x.estado === "Publicado" && esDe(o, x))
    return p
      ? `/publicaciones/revisar?id=${p.id}&ver=ofertas`
      : `/ofertas?inmueble=${encodeURIComponent(enVenta(o))}`
  }
}

/** Las que puede ver esta persona; sin permiso, nada. */
export function useOfertas() {
  const { ofertas: abiertas } = useResumen()
  const todas = ofertas.useValor()
  if (!abiertas) return null
  /* Las cerradas salen del resumen, pero siguen a la mano de quien las lleva. */
  const lleva = new Set(abiertas.map((o) => o.asesor))
  return [...abiertas, ...todas.filter((o) => o.cierre && lleva.has(o.asesor))]
}

export function OfertasView() {
  const lista = useOfertas()
  const parametros = useSearchParams()

  if (!lista) return <SinPermiso seccion="Ofertas y cierres" />

  const id = parametros.get("id")
  const elegida = lista.find((o) => o.id === id)
  if (elegida) return <OfertaDetalle key={elegida.id} o={elegida} />

  const inmueble = parametros.get("inmueble")
  const suyas = lista.filter((o) => enVenta(o) === inmueble)
  if (suyas.length) return <DelInmueble lista={suyas} />

  return <PorInmueble lista={lista} />
}

function Foto({ titulo }: { titulo: string }) {
  const ficha = inmuebles.useValor().find((i) => i.titulo === titulo)
  return (
    <FotoInmueble
      foto={ficha?.fotos?.[0]}
      className="h-12 w-16 shrink-0 rounded-md object-cover"
    />
  )
}

function FiltroEstado({
  valor,
  onChange,
  total,
  cuantos,
}: {
  valor: string
  onChange: (v: string) => void
  total: number
  cuantos: (estado: string) => number
}) {
  return (
    <Select
      aria-label="Estado"
      className="h-9 w-full sm:w-64"
      value={valor}
      onChange={(e) => onChange(e.target.value)}
    >
      <option value="">Todos los estados ({total})</option>
      {Object.keys(ESTADOS_OFERTA).map((e) => (
        <option key={e} value={e}>
          {e} ({cuantos(e)})
        </option>
      ))}
    </Select>
  )
}

function PorInmueble({ lista }: { lista: Oferta[] }) {
  const enlace = useEnlace()
  const [buscar, setBuscar] = useState("")
  const [estado, setEstado] = useState("")

  const grupos = [...new Set(lista.map(enVenta))].map((nombre) => {
    const suyas = lista.filter((o) => enVenta(o) === nombre)
    return {
      nombre,
      suyas,
      porRevisar: suyas.filter((o) => turno(o).serrano).length,
    }
  })
  const enEstado = (e: string) =>
    grupos.filter((g) => g.suyas.some((o) => estadoDe(o).texto === e))

  const buscado = buscar.trim().toLowerCase()
  /* Primero los que tienen algo pendiente del equipo. */
  const visibles = (estado ? enEstado(estado) : grupos)
    .filter((g) =>
      g.suyas
        .map((o) => `${o.inmueble} ${o.ciudad} ${o.vendedor} ${o.comprador}`)
        .join(" ")
        .toLowerCase()
        .includes(buscado)
    )
    .sort((a, b) => b.porRevisar - a.porRevisar)

  return (
    <>
      <PageHead
        title="Ofertas y cierres"
        subtitle="Comprador y vendedor deciden desde su cuenta. Tú das soporte y validas el cierre."
      />

      <div className="flex flex-wrap items-center gap-3">
        <Input
          type="search"
          aria-label="Buscar usados y proyectos con ofertas"
          placeholder="Buscar por nombre, ciudad, vendedor o comprador"
          className="h-9 w-full sm:w-[420px]"
          value={buscar}
          onChange={(e) => setBuscar(e.target.value)}
        />
        <FiltroEstado
          valor={estado}
          onChange={setEstado}
          total={grupos.length}
          cuantos={(e) => enEstado(e).length}
        />
      </div>

      {visibles.length === 0 ? (
        <EmptyState icon={Tag} title="No hay ofertas aquí">
          Cambia el estado o la búsqueda.
        </EmptyState>
      ) : (
        <Table label="Usados y proyectos con ofertas">
          <TableHeader>
            <TableRow>
              <TableHead>Usado o proyecto</TableHead>
              <TableHead>Vendedor</TableHead>
              <TableHead>Ofertas</TableHead>
              <TableHead>Mejor oferta</TableHead>
              <TableHead>Pendiente</TableHead>
              <TableHead fija>
                <span className="sr-only">Acciones</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {visibles.map(({ nombre, suyas, porRevisar }) => {
              const vivas = suyas.filter((o) => !o.cierre)
              const [primera] = suyas
              return (
                <TableRow key={nombre}>
                  <TableCell>
                    <Link
                      href={enlace(primera)}
                      className="flex items-center gap-3"
                    >
                      <Foto titulo={nombre} />
                      <span>
                        <b className="block underline-offset-4 hover:underline">
                          {nombre}
                        </b>
                        <span className="text-muted-foreground">
                          {primera.ciudad}
                          {!primera.proyecto && ` · ${pesos(primera.precio)}`}
                        </span>
                      </span>
                    </Link>
                  </TableCell>
                  <TableCell>{primera.vendedor}</TableCell>
                  <TableCell className="font-semibold">
                    {suyas.length}
                  </TableCell>
                  <TableCell className="font-semibold whitespace-nowrap">
                    {vivas.length
                      ? pesos(Math.max(...vivas.map(acordado)))
                      : "—"}
                  </TableCell>
                  <TableCell>
                    {porRevisar ? (
                      <Badge variant="info">{porRevisar} por atender</Badge>
                    ) : (
                      <span className="text-muted-foreground">
                        Nada del equipo
                      </span>
                    )}
                  </TableCell>
                  <TableCell fija className="text-right">
                    <Link
                      href={enlace(primera)}
                      className={buttonVariants({
                        variant: porRevisar ? "default" : "outline",
                        size: "sm",
                      })}
                    >
                      Ver ofertas
                    </Link>
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      )}
    </>
  )
}

function DelInmueble({ lista }: { lista: Oferta[] }) {
  const [estado, setEstado] = useState("")
  const [primera] = lista
  const nombre = enVenta(primera)
  /* Una dirección guardada también lleva a la publicación. */
  const destino = useEnlace()(primera)
  const router = useRouter()
  const seMuda = !destino.startsWith("/ofertas")
  useEffect(() => {
    if (seMuda) router.replace(destino)
  }, [seMuda, destino, router])
  const ficha = inmuebles.useValor().find((i) => i.titulo === nombre)
  const visibles = lista.filter((o) => !estado || estadoDe(o).texto === estado)
  if (seMuda) return null

  return (
    <>
      <Volver href="/ofertas" />
      <PageHead
        title={nombre}
        subtitle={`${primera.ciudad} · ${pesos(primera.precio)} · vende ${primera.vendedor} · ${lista.length} ${lista.length === 1 ? "oferta" : "ofertas"}`}
        actions={
          ficha && (
            <Link
              href={`/inmuebles/ficha?id=${ficha.id}`}
              className={buttonVariants({ variant: "outline" })}
            >
              Ver el inmueble
            </Link>
          )
        }
      />

      <div className="flex">
        <FiltroEstado
          valor={estado}
          onChange={setEstado}
          total={lista.length}
          cuantos={(e) => lista.filter((o) => estadoDe(o).texto === e).length}
        />
      </div>

      {visibles.length === 0 ? (
        <EmptyState icon={Tag} title="No hay ofertas en este estado">
          Elige otro estado.
        </EmptyState>
      ) : (
        <TablaOfertas lista={visibles} unidades={primera.proyecto} />
      )}
    </>
  )
}

/** Las abiertas van primero y, entre ellas, la más alta. */
export function TablaOfertas({
  lista,
  unidades,
}: {
  lista: Oferta[]
  /** En un proyecto, dice por qué unidad es cada una. */
  unidades?: boolean
}) {
  const ordenadas = [...lista].sort(
    (a, b) =>
      Number(!!a.cierre) - Number(!!b.cierre) || acordado(b) - acordado(a)
  )
  return (
    <Table label="Ofertas recibidas">
      <TableHeader>
        <TableRow>
          <TableHead>Quién ofertó</TableHead>
          <TableHead>Oferta</TableHead>
          <TableHead>Forma de pago</TableHead>
          <TableHead>Escrituras</TableHead>
          <TableHead>Etapa</TableHead>
          <TableHead>Estado</TableHead>
          <TableHead fija>
            <span className="sr-only">Acciones</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {ordenadas.map((base) => {
          const o = completa(base)
          const est = estadoDe(o)
          return (
            <TableRow key={o.id}>
              <TableCell>
                <b className="block">{o.comprador}</b>
                {unidades && (
                  <span className="block text-muted-foreground">
                    {o.inmueble.split(" · ").slice(1).join(" · ")}
                  </span>
                )}
                {o.mensaje && (
                  <span className="block max-w-[220px] text-sm whitespace-normal text-muted-foreground">
                    “{o.mensaje}”
                  </span>
                )}
              </TableCell>
              <TableCell>
                <b className="block whitespace-nowrap">{pesos(acordado(o))}</b>
                <span className="text-muted-foreground">
                  {diferencia(acordado(o), o.precio)}
                </span>
              </TableCell>
              <TableCell>
                <span className="block">{FORMAS_PAGO[o.pago]}</span>
                {o.financia && (
                  <span className="text-muted-foreground">
                    financia {pesos(o.financia)}
                  </span>
                )}
              </TableCell>
              <TableCell>{o.escrituras}</TableCell>
              <TableCell>
                <b className="block">
                  {o.cierre ? "—" : `${o.etapa + 1} · ${etapasDe(o)[o.etapa]}`}
                </b>
                <span className="text-muted-foreground">{turno(o).texto}</span>
              </TableCell>
              <TableCell>
                <Badge variant={est.variante}>{est.texto}</Badge>
              </TableCell>
              <TableCell fija className="text-right">
                <Acciones o={base} />
              </TableCell>
            </TableRow>
          )
        })}
      </TableBody>
    </Table>
  )
}

const opcion = "cursor-pointer gap-2 px-2 py-2"

function Acciones({ o }: { o: Oferta }) {
  const { usuario, puede } = useSesion()
  /* «Atender» solo cuando hay un paso del equipo que esta persona puede dar. */
  const revisa =
    turno(o).serrano &&
    (o.etapa < 2
      ? alcanza(usuario?.id, puede)(
          "responder-cualquier-oferta",
          "responder-solo-sus-ofertas"
        )(o)
      : puede("actualizar-la-etapa-del-cierre"))
  const detalle = `/ofertas?id=${o.id}`

  return (
    <DropdownMenu>
      <Tip label="Acciones">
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
      </Tip>
      <DropdownMenuContent align="end" className="w-52">
        <DropdownMenuItem className={opcion} render={<Link href={detalle} />}>
          <Eye aria-hidden />
          Ver
        </DropdownMenuItem>
        {revisa && (
          <DropdownMenuItem className={opcion} render={<Link href={detalle} />}>
            <ClipboardCheck aria-hidden />
            Atender
          </DropdownMenuItem>
        )}
        <DropdownMenuItem
          className={opcion}
          render={<Link href={`/ofertas/trazabilidad?id=${o.id}`} />}
        >
          <History aria-hidden />
          Trazabilidad
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
