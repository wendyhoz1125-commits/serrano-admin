"use client"

import { Camera, FileSignature, FileText, Filter, Settings } from "lucide-react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { useState } from "react"

import { EmptyState } from "@/components/panel/empty-state"
import { FotoInmueble } from "@/components/panel/foto-inmueble"
import { PageHead } from "@/components/panel/page-head"
import { AccionesPublicacion } from "@/components/panel/publicacion-acciones"
import { AsignarAsesor } from "@/components/panel/publicacion-asesor"
import { SinPermiso } from "@/components/panel/sin-permiso"
import { Alert } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Dialog } from "@/components/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Field, Input, Label, Select } from "@/components/ui/input"
import {
  Sheet,
  SheetBody,
  SheetClose,
  SheetContent,
  SheetFooter,
} from "@/components/ui/sheet"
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
import {
  publicaciones,
  type EstadoPublicacion,
  type Publicacion,
} from "@/lib/casos"
import { pesos } from "@/lib/inmuebles"
import { useResumen } from "@/lib/inicio"
import { conExcepcion, insigniaPublicacion } from "@/lib/publicaciones"
import { useSesion } from "@/lib/session"
import { nombreCompleto, usuarios } from "@/lib/usuarios"

/* Un valor vacío no lo admite el selector. */
const TODOS = "todos"
const SIN_ASIGNAR = "sin-asignar"
const ESTADOS = Object.keys(insigniaPublicacion) as EstadoPublicacion[]
const CLASES = ["Usado", "Proyecto"]
const claseDe = (p: Publicacion) =>
  p.tipo === "Proyecto" ? "Proyecto" : "Usado"
const INICIAL = {
  clase: TODOS,
  estado: TODOS,
  excepcion: TODOS,
  asesor: TODOS,
  buscar: "",
}
type Filtros = typeof INICIAL

export function PublicacionesView() {
  publicaciones.useValor()
  const { publicaciones: lista } = useResumen()
  const equipo = usuarios.useValor()
  const { puede } = useSesion()
  const [aviso, setAviso] = useAviso()
  const [filtrando, setFiltrando] = useState(false)
  const [asignar, setAsignar] = useState("")
  /* Desde Inicio se llega con el filtro ya puesto. */
  const parametros = useSearchParams()
  const [f, setF] = useState<Filtros>(() => {
    const de = (clave: keyof Filtros) => parametros.get(clave) || INICIAL[clave]
    return {
      clase: CLASES.find((c) => c === de("clase")) ?? TODOS,
      estado: ESTADOS.find((e) => e === de("estado")) ?? TODOS,
      excepcion: ["con", "sin"].find((e) => e === de("excepcion")) ?? TODOS,
      asesor: de("asesor"),
      buscar: de("buscar"),
    }
  })

  function filtrar(cambio: Partial<Filtros>) {
    const nuevo = { ...f, ...cambio }
    setF(nuevo)
    const q = new URLSearchParams(
      Object.entries(nuevo).filter(([, v]) => v && v !== TODOS)
    )
    window.history.replaceState(null, "", q.size ? `?${q}` : location.pathname)
  }

  if (!lista) return <SinPermiso seccion="Publicaciones" />

  const asesorDe = (id: string) => {
    const u = equipo.find((x) => x.id === id)
    return u ? nombreCompleto(u) : undefined
  }
  const buscado = f.buscar.trim().toLowerCase()
  const cumple = (p: Publicacion, x: Filtros) =>
    (x.clase === TODOS || claseDe(p) === x.clase) &&
    (x.estado === TODOS || p.estado === x.estado) &&
    (x.excepcion === TODOS || conExcepcion(p) === (x.excepcion === "con")) &&
    (x.asesor === TODOS ||
      (x.asesor === SIN_ASIGNAR
        ? !asesorDe(p.asesor)
        : p.asesor === x.asesor)) &&
    `${p.titulo} ${p.cliente} ${p.ciudad}`.toLowerCase().includes(buscado)
  /* Cuántas quedarían al elegir esa opción. */
  const cuantas = (cambio: Partial<Filtros>) =>
    lista.filter((p) => cumple(p, { ...f, ...cambio })).length
  const asesores = [...new Set(lista.map((p) => p.asesor))].filter(asesorDe)
  const selectores: [keyof Filtros, string, [string, string][]][] = [
    [
      "clase",
      "Usado o proyecto",
      [
        [TODOS, "Usados y proyectos"],
        ["Usado", "Usados"],
        ["Proyecto", "Proyectos"],
      ],
    ],
    [
      "estado",
      "Estado",
      [
        [TODOS, "Todos los estados"],
        ...ESTADOS.map((e): [string, string] => [e, e]),
      ],
    ],
    [
      "excepcion",
      "Excepción",
      [
        [TODOS, "Con y sin excepción"],
        ["con", "Con excepción"],
        ["sin", "Sin excepción"],
      ],
    ],
    [
      "asesor",
      "Asesor",
      [
        [TODOS, "Todos los asesores"],
        [SIN_ASIGNAR, "Sin asignar"],
        ...asesores.map((id): [string, string] => [id, asesorDe(id)!]),
      ],
    ],
  ]
  const puestos = selectores.filter(([clave]) => f[clave] !== TODOS).length
  /* Primero las que esperan al equipo. */
  const visibles = lista
    .filter((p) => cumple(p, f))
    .sort((a, b) => Number(conExcepcion(b)) - Number(conExcepcion(a)))

  return (
    <>
      <PageHead
        title="Publicaciones"
        subtitle="Se validan y se publican solas. Atiendes solo las que tienen una excepción."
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
      <div className="flex items-center gap-3">
        <Input
          type="search"
          aria-label="Buscar publicaciones"
          placeholder="Buscar por nombre, propietario o ciudad"
          className="h-9 min-w-0 flex-1 sm:max-w-[420px]"
          value={f.buscar}
          onChange={(e) => filtrar({ buscar: e.target.value })}
        />
        <Tip label="Filtros">
          <Button
            variant="outline"
            size="icon-lg"
            className="relative"
            aria-label={puestos ? `Filtros, ${puestos} puestos` : "Filtros"}
            onClick={() => setFiltrando(true)}
          >
            <Filter aria-hidden />
            {puestos > 0 && (
              <span
                aria-hidden
                className="absolute -top-1.5 -right-1.5 inline-flex size-5 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground"
              >
                {puestos}
              </span>
            )}
          </Button>
        </Tip>
      </div>
      {visibles.length === 0 ? (
        <EmptyState icon={FileText} title="No hay publicaciones aquí">
          Cambia los filtros o la búsqueda.
        </EmptyState>
      ) : (
        <Table label="Publicaciones">
          <TableHeader>
            <TableRow>
              <TableHead>Usado o proyecto</TableHead>
              <TableHead>Propietario</TableHead>
              <TableHead>Tipo</TableHead>
              <TableHead>Asesor</TableHead>
              <TableHead>Enviada</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead>Excepción</TableHead>
              <TableHead fija>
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
                      <Link
                        href={`/publicaciones/revisar?id=${p.id}`}
                        className="block font-bold underline-offset-4 hover:underline"
                      >
                        {p.titulo}
                      </Link>
                      <span className="text-muted-foreground">
                        {p.ciudad} · {pesos(p.precio)}
                      </span>
                    </div>
                  </div>
                </TableCell>
                <TableCell>{p.cliente}</TableCell>
                <TableCell>
                  <span className="block font-semibold">{claseDe(p)}</span>
                  {claseDe(p) === "Usado" && (
                    <span className="text-muted-foreground">{p.tipo}</span>
                  )}
                </TableCell>
                <TableCell>
                  {asesorDe(p.asesor) ?? (
                    <b className="font-semibold">Sin asignar</b>
                  )}
                </TableCell>
                <TableCell className="first-letter:uppercase">
                  {p.cuando}
                </TableCell>
                <TableCell>
                  <Badge variant={insigniaPublicacion[p.estado]}>
                    {p.estado}
                  </Badge>
                </TableCell>
                <TableCell>
                  {conExcepcion(p) ? (
                    <b className="font-semibold">Con excepción</b>
                  ) : (
                    <span className="text-muted-foreground">Sin excepción</span>
                  )}
                </TableCell>
                <TableCell fija className="text-right">
                  <AccionesPublicacion
                    p={p}
                    onAsignar={() => setAsignar(p.id)}
                  />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
      <Sheet open={filtrando} onOpenChange={setFiltrando}>
        <SheetContent title="Filtros">
          <SheetBody>
            {selectores
              .filter(
                ([clave]) =>
                  clave !== "asesor" || puede("ver-cualquier-publicacion")
              )
              .map(([clave, nombre, opciones]) => (
                <Field key={clave}>
                  <Label htmlFor={`filtro-${clave}`}>{nombre}</Label>
                  <Select
                    id={`filtro-${clave}`}
                    value={f[clave]}
                    onChange={(e) => filtrar({ [clave]: e.target.value })}
                  >
                    {opciones.map(([valor, texto]) => (
                      <option key={valor} value={valor}>
                        {texto} ({cuantas({ [clave]: valor })})
                      </option>
                    ))}
                  </Select>
                </Field>
              ))}
          </SheetBody>
          <SheetFooter>
            <Button
              variant="outline"
              className="flex-1"
              disabled={!puestos}
              onClick={() => filtrar({ ...INICIAL, buscar: f.buscar })}
            >
              Limpiar
            </Button>
            <SheetClose render={<Button className="flex-1" />}>
              Ver {visibles.length}
            </SheetClose>
          </SheetFooter>
        </SheetContent>
      </Sheet>
      <Dialog
        open={!!asignar}
        onOpenChange={(abierto) => !abierto && setAsignar("")}
      >
        {lista
          .filter((p) => p.id === asignar)
          .map((p) => (
            <AsignarAsesor
              key={p.id}
              p={p}
              onListo={(texto) => {
                setAsignar("")
                setAviso(texto)
              }}
            />
          ))}
      </Dialog>
    </>
  )
}
