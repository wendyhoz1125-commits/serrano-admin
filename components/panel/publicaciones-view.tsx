"use client"

import {
  Camera,
  FileSignature,
  FileText,
  Filter,
  Settings,
  X,
} from "lucide-react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { useRef, useState } from "react"

import { EmptyState } from "@/components/panel/empty-state"
import { FotoInmueble } from "@/components/panel/foto-inmueble"
import { PageHead } from "@/components/panel/page-head"
import { AccionesPublicacion } from "@/components/panel/publicacion-acciones"
import { AsignarAsesor } from "@/components/panel/publicacion-asesor"
import { Casilla } from "@/components/panel/campo"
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
import { Field, Input, Label, SelectVarios } from "@/components/ui/input"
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

const SIN_ASIGNAR = "sin-asignar"
const ESTADOS = Object.keys(insigniaPublicacion) as EstadoPublicacion[]
const CLASES = ["Usado", "Proyecto"]
const claseDe = (p: Publicacion) =>
  p.tipo === "Proyecto" ? "Proyecto" : "Usado"
type Grupo = "clase" | "estado" | "excepcion" | "asesor"
/** De cada grupo se pueden elegir varias; sin elegir, entran todas. */
type Filtros = Record<Grupo, string[]> & { buscar: string }
const SIN_ELEGIR: Record<Grupo, string[]> = {
  clase: [],
  estado: [],
  excepcion: [],
  asesor: [],
}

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
    const de = (clave: Grupo, validas?: string[]) =>
      parametros.getAll(clave).filter((v) => !validas || validas.includes(v))
    return {
      clase: de("clase", CLASES),
      estado: de("estado", ESTADOS),
      excepcion: de("excepcion", ["con", "sin"]),
      asesor: de("asesor"),
      buscar: parametros.get("buscar") ?? "",
    }
  })
  const botonFiltros = useRef<HTMLButtonElement>(null)

  function filtrar(cambio: Partial<Filtros>) {
    const nuevo = { ...f, ...cambio }
    setF(nuevo)
    const q = new URLSearchParams(
      Object.entries(nuevo).flatMap(([clave, v]) =>
        [v]
          .flat()
          .filter(Boolean)
          .map((x) => [clave, x])
      )
    )
    window.history.replaceState(null, "", q.size ? `?${q}` : location.pathname)
  }

  if (!lista) return <SinPermiso seccion="Publicaciones y ofertas" />

  const asesorDe = (id: string) => {
    const u = equipo.find((x) => x.id === id)
    return u ? nombreCompleto(u) : undefined
  }
  const buscado = f.buscar.trim().toLowerCase()
  const entra = (elegidas: string[], valor: string) =>
    !elegidas.length || elegidas.includes(valor)
  const cumple = (p: Publicacion, x: Filtros) =>
    entra(x.clase, claseDe(p)) &&
    entra(x.estado, p.estado) &&
    entra(x.excepcion, conExcepcion(p) ? "con" : "sin") &&
    entra(x.asesor, asesorDe(p.asesor) ? p.asesor : SIN_ASIGNAR) &&
    `${p.titulo} ${p.cliente} ${p.ciudad}`.toLowerCase().includes(buscado)
  /* Cuántas hay de esa opción con los demás filtros puestos. */
  const cuantas = (cambio: Partial<Filtros>) =>
    lista.filter((p) => cumple(p, { ...f, ...cambio })).length
  const asesores = [...new Set(lista.map((p) => p.asesor))].filter(asesorDe)
  const grupos: [Grupo, string, [string, string][]][] = [
    [
      "clase",
      "Usado o proyecto",
      [
        ["Usado", "Usados"],
        ["Proyecto", "Proyectos"],
      ],
    ],
    ["estado", "Estado", [...ESTADOS.map((e): [string, string] => [e, e])]],
    [
      "excepcion",
      "Excepción",
      [
        ["con", "Con excepción"],
        ["sin", "Sin excepción"],
      ],
    ],
    [
      "asesor",
      "Asesor",
      [
        [SIN_ASIGNAR, "Sin asignar"],
        ...asesores.map((id): [string, string] => [id, asesorDe(id)!]),
      ],
    ],
  ]
  const puestos = grupos.reduce((n, [clave]) => n + f[clave].length, 0)
  function restablecer() {
    filtrar(SIN_ELEGIR)
    botonFiltros.current?.focus()
  }
  /* Primero las que esperan al equipo. */
  const visibles = lista
    .filter((p) => cumple(p, f))
    .sort((a, b) => Number(conExcepcion(b)) - Number(conExcepcion(a)))

  return (
    <>
      <PageHead
        title="Publicaciones y ofertas"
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
      <div className="flex flex-wrap items-center gap-3">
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
            ref={botonFiltros}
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
        {puestos > 0 && (
          <div className="max-sm:w-full">
            <button
              type="button"
              onClick={restablecer}
              className="inline-flex min-h-7 cursor-pointer items-center gap-1.5 rounded-4xl bg-accent px-3 text-xs font-semibold text-foreground hover:bg-muted"
            >
              Restablecer filtros
              <X aria-hidden className="size-3.5" />
            </button>
          </div>
        )}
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
            {grupos
              .filter(
                ([clave]) =>
                  clave !== "asesor" || puede("ver-cualquier-publicacion")
              )
              .map(([clave, nombre, opciones]) =>
                clave === "asesor" ? (
                  <Field key={clave}>
                    <Label htmlFor="filtro-asesor" className="font-semibold">
                      {nombre}
                    </Label>
                    <SelectVarios
                      id="filtro-asesor"
                      vacio="Todos los asesores"
                      valores={f.asesor}
                      opciones={opciones.map(([valor, texto]) => [
                        valor,
                        texto,
                        cuantas({ asesor: [valor] }),
                      ])}
                      onChange={(asesor) => filtrar({ asesor })}
                    />
                  </Field>
                ) : (
                  <fieldset key={clave} className="flex flex-col gap-1">
                    <legend className="mb-1 text-sm font-semibold">
                      {nombre}
                    </legend>
                    {opciones.map(([valor, texto]) => (
                      <Casilla
                        key={valor}
                        label={`${texto} (${cuantas({ [clave]: [valor] })})`}
                        checked={f[clave].includes(valor)}
                        onChange={(si) =>
                          filtrar({
                            [clave]: si
                              ? [...f[clave], valor]
                              : f[clave].filter((x) => x !== valor),
                          })
                        }
                      />
                    ))}
                  </fieldset>
                )
              )}
          </SheetBody>
          <SheetFooter>
            <Button
              variant="outline"
              className="flex-1"
              disabled={!puestos}
              onClick={() => filtrar(SIN_ELEGIR)}
            >
              Restablecer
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
