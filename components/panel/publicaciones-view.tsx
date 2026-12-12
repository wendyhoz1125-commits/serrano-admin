"use client"

import { FileText } from "lucide-react"
import Link from "next/link"
import { useState } from "react"

import { EmptyState } from "@/components/panel/empty-state"
import { FotoInmueble } from "@/components/panel/foto-inmueble"
import { PageHead } from "@/components/panel/page-head"
import { SinPermiso } from "@/components/panel/sin-permiso"
import { Alert } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { buttonVariants } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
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
  Publicada: "success",
  Rechazada: "destructive",
}

const PESTANAS: [valor: string, texto: string][] = [
  ["En revisión", "Por revisar"],
  ["Cambios solicitados", "Cambios solicitados"],
  ["Firma de contrato", "Firma de contrato"],
  ["Publicada", "Publicadas"],
  ["", "Todas"],
]

export function PublicacionesView() {
  publicaciones.useValor()
  const { publicaciones: lista } = useResumen()
  const [aviso] = useAviso()
  const [estado, setEstado] = useState("En revisión")
  const [texto, setTexto] = useState("")

  if (!lista) return <SinPermiso seccion="Publicaciones" />

  const buscado = texto.trim().toLowerCase()
  const visibles = lista.filter(
    (p) =>
      (!estado || p.estado === estado) &&
      `${p.titulo} ${p.cliente} ${p.ciudad}`.toLowerCase().includes(buscado)
  )

  return (
    <>
      <PageHead
        title="Publicaciones"
        subtitle="Revisa lo que envían los clientes antes de que salga publicado."
      />
      {aviso && <Alert variant="success">{aviso}</Alert>}
      <Tabs value={estado} onValueChange={(v) => setEstado(v as string)}>
        <TabsList aria-label="Estado de las publicaciones">
          {PESTANAS.map(([valor, nombre]) => (
            <TabsTrigger key={nombre} value={valor}>
              {nombre} ·{" "}
              {lista.filter((p) => !valor || p.estado === valor).length}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
      <Input
        type="search"
        aria-label="Buscar publicaciones"
        placeholder="Buscar por inmueble, propietario o ciudad"
        className="max-w-[420px]"
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
      />
      {visibles.length === 0 ? (
        <EmptyState icon={FileText} title="No hay publicaciones aquí">
          Cambia de pestaña o de búsqueda.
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
                  <Link
                    href={`/publicaciones/revisar?id=${p.id}`}
                    className={buttonVariants({
                      size: "sm",
                      variant:
                        p.estado === "En revisión" ? "default" : "outline",
                    })}
                  >
                    {p.estado === "En revisión" ? "Revisar" : "Ver"}
                  </Link>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </>
  )
}
