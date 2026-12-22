"use client"

/* Créditos y seguros en lista; al entrar a una se ve el paso que toca. */
import { ClipboardCheck, EllipsisVertical, Eye, History } from "lucide-react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { useState } from "react"

import { PageHead } from "@/components/panel/page-head"
import { SinPermiso } from "@/components/panel/sin-permiso"
import { SolicitudDetalle } from "@/components/panel/solicitud-detalle"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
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
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Tip } from "@/components/ui/tooltip"
import {
  abierta,
  alcanza,
  ETAPAS_SOLICITUD,
  solicitudes,
  type Solicitud,
} from "@/lib/casos"
import { pesos } from "@/lib/inmuebles"
import { useSesion } from "@/lib/session"
import {
  ESTADOS_SOLICITUD,
  estadoSolicitud,
  turnoSolicitud,
} from "@/lib/solicitudes"

export function SolicitudesView() {
  const { usuario, puede } = useSesion()
  const todas = solicitudes.useValor()
  const parametros = useSearchParams()
  const id = parametros.get("id")
  const [clase, setClase] = useState<Solicitud["clase"]>(
    parametros.get("tipo") === "credito" ? "credito" : "seguro"
  )
  const [buscar, setBuscar] = useState("")
  const [estado, setEstado] = useState("")

  if (!puede("ver-cualquier-solicitud") && !puede("ver-solo-sus-solicitudes"))
    return <SinPermiso seccion="Créditos y seguros" />

  const mias = todas.filter(
    alcanza(usuario?.id, puede)(
      "ver-cualquier-solicitud",
      "ver-solo-sus-solicitudes"
    )
  )
  const elegida = mias.find((s) => s.id === id)
  if (elegida) return <SolicitudDetalle key={elegida.id} s={elegida} />

  const deClase = mias.filter((s) => s.clase === clase)
  const buscado = buscar.trim().toLowerCase()
  /* Primero las que tienen algo pendiente del equipo. */
  const visibles = deClase
    .filter(
      (s) =>
        (!estado || estadoSolicitud(s).texto === estado) &&
        `${s.id} ${s.cliente} ${s.producto} ${s.inmueble}`
          .toLowerCase()
          .includes(buscado)
    )
    .sort(
      (a, b) =>
        Number(turnoSolicitud(b).serrano) - Number(turnoSolicitud(a).serrano)
    )

  return (
    <>
      <PageHead
        title="Créditos y seguros"
        subtitle="Solicitudes que los clientes envían desde su cuenta."
      />
      <Tabs
        value={clase}
        onValueChange={(v) => {
          setClase(v as Solicitud["clase"])
          setEstado("")
        }}
      >
        <TabsList aria-label="Tipo de solicitud">
          {(
            [
              ["seguro", "Seguros"],
              ["credito", "Créditos"],
            ] as const
          ).map(([valor, nombre]) => (
            <TabsTrigger key={valor} value={valor}>
              {nombre} abiertos ·{" "}
              {mias.filter((s) => s.clase === valor && abierta(s)).length}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
      <div className="flex flex-wrap items-center gap-3">
        <Input
          type="search"
          aria-label="Buscar solicitudes"
          placeholder="Buscar por código, cliente o inmueble"
          className="h-9 w-full sm:w-[420px]"
          value={buscar}
          onChange={(e) => setBuscar(e.target.value)}
        />
        <Select
          aria-label="Estado"
          className="h-9 w-full sm:w-64"
          value={estado}
          onChange={(e) => setEstado(e.target.value)}
        >
          <option value="">Todos los estados ({deClase.length})</option>
          {Object.keys(ESTADOS_SOLICITUD[clase]).map((e) => (
            <option key={e} value={e}>
              {e} (
              {deClase.filter((s) => estadoSolicitud(s).texto === e).length})
            </option>
          ))}
        </Select>
      </div>
      <Table label="Solicitudes">
        <TableHeader>
          <TableRow>
            <TableHead>Solicitud</TableHead>
            <TableHead>{clase === "seguro" ? "Seguro" : "Crédito"}</TableHead>
            <TableHead>Valor</TableHead>
            <TableHead>Etapa</TableHead>
            <TableHead>Estado</TableHead>
            <TableHead>
              <span className="sr-only">Acciones</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {visibles.map((s) => {
            const est = estadoSolicitud(s)
            return (
              <TableRow key={s.id}>
                <TableCell>
                  <Link href={`/creditos-seguros?id=${s.id}`}>
                    <b className="block underline-offset-4 hover:underline">
                      {s.cliente}
                    </b>
                    <span className="text-muted-foreground">
                      {s.id} · {s.inmueble}
                    </span>
                  </Link>
                </TableCell>
                <TableCell>{s.producto}</TableCell>
                <TableCell className="whitespace-nowrap">
                  {pesos(s.valor)}
                </TableCell>
                <TableCell>
                  <b className="block">
                    {s.etapa + 1} · {ETAPAS_SOLICITUD[s.clase][s.etapa]}
                  </b>
                  <span className="text-muted-foreground">
                    {turnoSolicitud(s).texto}
                  </span>
                </TableCell>
                <TableCell>
                  <Badge variant={est.variante}>{est.texto}</Badge>
                </TableCell>
                <TableCell className="text-right">
                  <Acciones s={s} />
                </TableCell>
              </TableRow>
            )
          })}
          {visibles.length === 0 && (
            <TableRow>
              <TableCell colSpan={6}>No hay solicitudes aquí.</TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </>
  )
}

const opcion = "cursor-pointer gap-2 px-2 py-2"

function Acciones({ s }: { s: Solicitud }) {
  const { usuario, puede } = useSesion()
  /* «Revisar» solo cuando hay un paso que esta persona puede dar. */
  const revisa =
    turnoSolicitud(s).serrano &&
    alcanza(usuario?.id, puede)(
      "gestionar-cualquier-solicitud",
      "gestionar-solo-sus-solicitudes"
    )(s)
  const detalle = `/creditos-seguros?id=${s.id}`

  return (
    <DropdownMenu>
      <Tip label="Acciones">
        <DropdownMenuTrigger
          render={
            <Button
              variant="outline"
              size="icon-sm"
              aria-label={`Acciones de la solicitud ${s.id}`}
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
            Revisar
          </DropdownMenuItem>
        )}
        <DropdownMenuItem
          className={opcion}
          render={<Link href={`/creditos-seguros/trazabilidad?id=${s.id}`} />}
        >
          <History aria-hidden />
          Trazabilidad
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
