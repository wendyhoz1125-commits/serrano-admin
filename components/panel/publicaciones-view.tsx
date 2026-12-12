"use client"

import { Camera, FileSignature, FileText, Settings } from "lucide-react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { useState } from "react"

import { EmptyState } from "@/components/panel/empty-state"
import { FotoInmueble } from "@/components/panel/foto-inmueble"
import { PageHead } from "@/components/panel/page-head"
import { AccionesPublicacion } from "@/components/panel/publicacion-acciones"
import { SinPermiso } from "@/components/panel/sin-permiso"
import { Alert } from "@/components/ui/alert"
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
import { Tip } from "@/components/ui/tooltip"
import { useAviso } from "@/lib/aviso"
import { publicaciones, type EstadoPublicacion } from "@/lib/casos"
import { pesos } from "@/lib/inmuebles"
import { useResumen } from "@/lib/inicio"

export const insigniaPublicacion: Record<
  EstadoPublicacion,
  "secondary" | "info" | "brand" | "success" | "destructive"
> = {
  "En revisión": "secondary",
  "Cambios solicitados": "info",
  "Firma de contrato": "brand",
  "Agenda fotos": "info",
  Publicada: "success",
  Rechazada: "destructive",
}

/* Un valor vacío no lo admite el selector. */
const TODOS = "todos"
const ESTADOS = Object.keys(insigniaPublicacion) as EstadoPublicacion[]

export function PublicacionesView() {
  publicaciones.useValor()
  const { publicaciones: lista } = useResumen()
  const [aviso] = useAviso()
  /* Desde Inicio se llega con el estado ya filtrado. */
  const parametros = useSearchParams()
  const pedido = parametros.get("estado")
  const [estado, setEstado] = useState<string>(
    ESTADOS.find((e) => e === pedido) ?? TODOS
  )
  const [texto, setTexto] = useState(parametros.get("buscar") ?? "")

  function recordar(nuevoEstado: string, nuevoTexto: string) {
    setEstado(nuevoEstado)
    setTexto(nuevoTexto)
    const q = new URLSearchParams()
    if (nuevoEstado !== TODOS) q.set("estado", nuevoEstado)
    if (nuevoTexto) q.set("buscar", nuevoTexto)
    window.history.replaceState(null, "", q.size ? `?${q}` : location.pathname)
  }

  if (!lista) return <SinPermiso seccion="Publicaciones" />

  const buscado = texto.trim().toLowerCase()
  const visibles = lista.filter(
    (p) =>
      (estado === TODOS || p.estado === estado) &&
      `${p.titulo} ${p.cliente} ${p.ciudad}`.toLowerCase().includes(buscado)
  )

  return (
    <>
      <PageHead
        title="Publicaciones"
        subtitle="Revisa lo que envían los clientes antes de que salga publicado."
        actions={
          <DropdownMenu>
            <Tip label="Configuración">
              <DropdownMenuTrigger
                render={
                  <Button
                    variant="outline"
                    size="icon"
                    className="max-sm:ml-auto"
                    aria-label="Configuración de publicaciones"
                  />
                }
              >
                <Settings aria-hidden />
              </DropdownMenuTrigger>
            </Tip>
            <DropdownMenuContent align="end" className="w-60">
              {[
                ["/publicaciones/sesiones", "Sesiones de fotos", Camera],
                ["/publicaciones/contrato", "Contrato general", FileSignature],
              ].map(([href, nombre, Icono]) => {
                const Dibujo = Icono as typeof Camera
                return (
                  <DropdownMenuItem
                    key={href as string}
                    className="cursor-pointer gap-2 px-2 py-2"
                    render={<Link href={href as string} />}
                  >
                    <Dibujo aria-hidden />
                    {nombre as string}
                  </DropdownMenuItem>
                )
              })}
            </DropdownMenuContent>
          </DropdownMenu>
        }
      />
      {aviso && <Alert variant="success">{aviso}</Alert>}
      <div className="flex flex-wrap items-center gap-3">
        <Input
          type="search"
          aria-label="Buscar publicaciones"
          placeholder="Buscar por inmueble, propietario o ciudad"
          className="h-9 w-full sm:w-[420px]"
          value={texto}
          onChange={(e) => recordar(estado, e.target.value)}
        />
        <Select
          aria-label="Estado"
          className="h-9 w-full sm:w-64"
          value={estado}
          onChange={(e) => recordar(e.target.value, texto)}
        >
          {[TODOS, ...ESTADOS].map((o) => (
            <option key={o} value={o}>
              {o === TODOS ? "Todos los estados" : o} (
              {lista.filter((p) => o === TODOS || p.estado === o).length})
            </option>
          ))}
        </Select>
      </div>
      {visibles.length === 0 ? (
        <EmptyState icon={FileText} title="No hay publicaciones aquí">
          Cambia el estado o la búsqueda.
        </EmptyState>
      ) : (
        <Table label="Publicaciones">
          <TableHeader>
            <TableRow>
              <TableHead>Inmueble o proyecto</TableHead>
              <TableHead>Propietario</TableHead>
              <TableHead>Tipo</TableHead>
              <TableHead>Enviada</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead>
                <span className="sr-only">Acciones</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {visibles.map((p) => (
              <TableRow key={p.id}>
                <TableCell>
                  <div className="flex items-center gap-3">
                    <FotoInmueble
                      foto={{ id: p.id, src: `/fotos/muestra-${p.foto}.jpg` }}
                      className="h-12 w-16 shrink-0 rounded-md object-cover"
                    />
                    <div>
                      <b className="block">{p.titulo}</b>
                      <span className="text-muted-foreground">
                        {p.ciudad} · {pesos(p.precio)}
                      </span>
                    </div>
                  </div>
                </TableCell>
                <TableCell>{p.cliente}</TableCell>
                <TableCell>{p.tipo}</TableCell>
                <TableCell className="first-letter:uppercase">
                  {p.cuando}
                </TableCell>
                <TableCell>
                  <Badge variant={insigniaPublicacion[p.estado]}>
                    {p.estado}
                  </Badge>
                </TableCell>
                <TableCell className="text-right">
                  <AccionesPublicacion p={p} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </>
  )
}
