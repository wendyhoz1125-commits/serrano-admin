"use client"

import {
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  Map as MapIcon,
  Plus,
  Search,
  SearchX,
  SlidersHorizontal,
} from "lucide-react"
import Link from "next/link"
import { useEffect, useState } from "react"

import { EmptyState } from "@/components/panel/empty-state"
import { FotoInmueble } from "@/components/panel/foto-inmueble"
import {
  cualquiera,
  Desplegable,
  Opciones,
  Ordenar,
} from "@/components/panel/inmuebles-filtros"
import { MapaListado } from "@/components/panel/inmuebles-mapa"
import { PageHead } from "@/components/panel/page-head"
import {
  AccionesProyecto,
  ReasignarProyecto,
} from "@/components/panel/proyecto-acciones"
import { SinPermiso } from "@/components/panel/sin-permiso"
import { Alert } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Dialog } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { useAviso } from "@/lib/aviso"
import { pesos } from "@/lib/inmuebles"
import {
  desdePrecio,
  ETAPAS_PROYECTO,
  insigniaEtapa,
  medidasProyecto,
  permisosProyectos,
  proyectos,
  unidades,
  type Proyecto,
} from "@/lib/proyectos"
import { ciudadesActivas, configuracion } from "@/lib/configuracion"
import { useSesion } from "@/lib/session"
import { cn } from "@/lib/utils"

const ORDENES: Record<string, (a: Proyecto, b: Proyecto) => number> = {
  "Más recientes": (a, b) => b.orden - a.orden,
  "Mayor precio": (a, b) => desdePrecio(b) - desdePrecio(a),
  "Menor precio": (a, b) => desdePrecio(a) - desdePrecio(b),
  "Más visitados": (a, b) => b.visitas - a.visitas,
}

const SIN = { ciudad: "", etapa: "", constructora: "" }

const normal = (s: string) =>
  s
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()

const millones = (p: Proyecto) =>
  `$ ${(desdePrecio(p) / 1_000_000).toLocaleString("es-CO")} M`

/* Al volver de una ficha se conserva la vista y lo que se estaba filtrando. */
let recordado = {
  texto: "",
  filtros: SIN,
  vista: "fichas" as "fichas" | "tabla",
  orden: "Más recientes",
  pagina: 0,
  sinMapa: false,
}

export function ProyectosLista() {
  const { usuario: yo, puede } = useSesion()
  const lista = proyectos.useValor()
  const ciudades = ciudadesActivas(configuracion.useValor())
  const [texto, setTexto] = useState(recordado.texto)
  const [filtros, setFiltros] = useState(recordado.filtros)
  const [borrador, setBorrador] = useState(recordado.filtros)
  const [abierto, setAbierto] = useState(false)
  const [vista, setVista] = useState(recordado.vista)
  const [orden, setOrden] = useState(recordado.orden)
  const [pagina, setPagina] = useState(recordado.pagina)
  const [conMapa, setConMapa] = useState(false)
  const [sinMapa, setSinMapa] = useState(recordado.sinMapa)

  const [aviso, setAviso] = useAviso()
  const [reasignando, setReasignando] = useState("")

  useEffect(() => {
    recordado = { texto, filtros, vista, orden, pagina, sinMapa }
  }, [texto, filtros, vista, orden, pagina, sinMapa])

  const permisos = permisosProyectos(yo, puede)
  if (!permisos.seccion) return <SinPermiso seccion="Proyectos" />

  const cumple = (p: Proyecto, f: typeof SIN) =>
    normal(`${p.nombre} ${p.constructora} ${p.direccion}`).includes(
      normal(texto.trim())
    ) &&
    (!f.ciudad || p.ciudad === f.ciudad) &&
    (!f.etapa || p.etapa === f.etapa) &&
    (!f.constructora || p.constructora === f.constructora)

  const filtrados = lista.filter((p) => cumple(p, filtros)).sort(ORDENES[orden])
  const constructoras = [...new Set(lista.map((p) => p.constructora))]
  const puestos = Object.values(filtros).filter(Boolean).length
  const porPagina = vista === "fichas" && sinMapa ? 6 : 4
  const paginas = Math.max(1, Math.ceil(filtrados.length / porPagina))
  const actual = Math.min(pagina, paginas - 1)
  const enPagina = filtrados.slice(actual * porPagina, (actual + 1) * porPagina)
  const libres = lista.reduce((s, p) => s + unidades(p).libres, 0)

  const elegido = lista.find((p) => p.id === reasignando)

  function aplicar(f: typeof SIN) {
    setFiltros(f)
    setBorrador(f)
    setPagina(0)
    setAbierto(false)
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHead
        title="Proyectos"
        subtitle={`${lista.length} proyectos · ${libres} unidades disponibles`}
        actions={
          permisos.crear && (
            <Link href="/proyectos/nuevo" className={buttonVariants()}>
              <Plus aria-hidden />
              Nuevo proyecto
            </Link>
          )
        }
      />

      {aviso && <Alert variant="success">{aviso}</Alert>}

      <div className="flex flex-col gap-3">
        <form
          role="search"
          aria-label="Filtrar proyectos"
          onSubmit={(e) => {
            e.preventDefault()
            e.currentTarget
              .querySelectorAll("details[open]")
              .forEach((d) => d.removeAttribute("open"))
            aplicar(borrador)
          }}
          className="relative flex flex-wrap items-center gap-2"
        >
          <div className="relative min-w-0 flex-1 sm:w-72 sm:flex-none">
            <Search
              aria-hidden
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              type="search"
              aria-label="Buscar por nombre, constructora o dirección"
              placeholder="Nombre o constructora"
              className="h-9 pl-9"
              value={texto}
              onChange={(e) => {
                setTexto(e.target.value)
                setPagina(0)
              }}
            />
          </div>
          <Button
            type="button"
            variant="outline"
            size="lg"
            className="sm:hidden"
            aria-expanded={abierto}
            onClick={() => setAbierto((v) => !v)}
          >
            <SlidersHorizontal aria-hidden />
            Filtros{puestos > 0 && ` (${puestos})`}
          </Button>
          <div
            className={cn(
              "flex w-full flex-wrap items-center gap-2 sm:contents",
              !abierto && "max-sm:hidden"
            )}
          >
            {(
              [
                ["ciudad", "Ciudad", "Cualquiera", ciudades],
                ["etapa", "Etapa", "Cualquiera", ETAPAS_PROYECTO],
                ["constructora", "Constructora", "Todas", constructoras],
              ] as const
            ).map(([campo, nombre, todos, opciones]) => (
              <Desplegable
                key={campo}
                label={nombre}
                activos={!!borrador[campo]}
              >
                <Opciones
                  name={campo}
                  enColumna
                  valor={borrador[campo]}
                  onChange={(v) => setBorrador((b) => ({ ...b, [campo]: v }))}
                  opciones={cualquiera(todos, opciones)}
                />
              </Desplegable>
            ))}
            <Button type="submit" size="lg">
              Ver {lista.filter((p) => cumple(p, borrador)).length}
            </Button>
            {puestos > 0 && (
              <Button
                type="button"
                variant="ghost"
                size="lg"
                onClick={() => aplicar(SIN)}
              >
                Limpiar filtros
              </Button>
            )}
          </div>
        </form>

        <div className="@container relative z-20">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-muted-foreground">
              <b className="text-foreground">{filtrados.length}</b>{" "}
              {filtrados.length === 1 ? "resultado" : "resultados"}
            </p>
            <div className="ml-auto flex flex-wrap items-center justify-end gap-2 @max-[520px]:w-full">
              <div
                role="group"
                aria-label="Forma de ver la lista"
                className="flex rounded-lg border border-border bg-card p-0.5 @max-[520px]:flex-1"
              >
                {(
                  [
                    ["fichas", "Fichas"],
                    ["tabla", "Tabla"],
                  ] as const
                ).map(([valor, nombre]) => (
                  <Button
                    key={valor}
                    size="xs"
                    className="@max-[520px]:flex-1"
                    variant={vista === valor ? "default" : "ghost"}
                    aria-pressed={vista === valor}
                    onClick={() => {
                      setVista(valor)
                      setPagina(0)
                    }}
                  >
                    {nombre}
                  </Button>
                ))}
              </div>
              <Button
                variant="outline"
                size="sm"
                className="hidden @[880px]:inline-flex"
                aria-pressed={!sinMapa}
                onClick={() => {
                  setSinMapa((v) => !v)
                  setPagina(0)
                }}
              >
                <MapIcon aria-hidden />
                {sinMapa ? "Mostrar mapa" : "Ocultar mapa"}
              </Button>
              <div
                role="group"
                aria-label="Cambiar vista"
                className="flex gap-2 @[880px]:hidden"
              >
                {(
                  [
                    [false, "Ver proyectos", LayoutGrid],
                    [true, "Ver mapa", MapIcon],
                  ] as const
                ).map(([mapa, nombre, Icono]) => (
                  <Button
                    key={nombre}
                    size="icon-sm"
                    variant={conMapa === mapa ? "default" : "outline"}
                    aria-label={nombre}
                    aria-pressed={conMapa === mapa}
                    onClick={() => setConMapa(mapa)}
                  >
                    <Icono aria-hidden />
                  </Button>
                ))}
              </div>
              <Ordenar
                valor={orden}
                opciones={Object.keys(ORDENES)}
                onChange={(o) => {
                  setOrden(o)
                  setPagina(0)
                }}
              />
            </div>
          </div>
        </div>
      </div>

      {!filtrados.length ? (
        <EmptyState
          icon={SearchX}
          title="No hay proyectos con esa búsqueda"
          actions={
            <Button
              onClick={() => {
                setTexto("")
                aplicar(SIN)
              }}
            >
              Borrar búsqueda
            </Button>
          }
        >
          Prueba con otro nombre o quita los filtros.
        </EmptyState>
      ) : (
        <>
          <div className="@container">
            <div
              className={cn(
                "grid grid-cols-1 items-start gap-5",
                vista === "fichas" && !sinMapa && "@[880px]:grid-cols-2"
              )}
            >
              {vista === "fichas" ? (
                <ul
                  className={cn(
                    "grid gap-4 @[520px]:grid-cols-2",
                    sinMapa && "@[880px]:grid-cols-3",
                    conMapa && "@max-[880px]:hidden"
                  )}
                >
                  {enPagina.map((p) => (
                    <li key={p.id}>
                      <Card className="h-full gap-0 overflow-hidden p-0">
                        <div className="relative">
                          <FotoInmueble
                            foto={p.foto}
                            className="h-[180px] w-full"
                          />
                          <div className="absolute top-3 left-3 flex gap-2">
                            <Badge variant={insigniaEtapa[p.etapa]}>
                              {p.etapa}
                            </Badge>
                            {p.porFirmar && (
                              <Badge variant="secondary">Borrador</Badge>
                            )}
                          </div>
                        </div>
                        <div className="flex flex-1 flex-col gap-3 p-4">
                          <div className="flex flex-col gap-1">
                            <h2 className="text-[19px]">{p.nombre}</h2>
                            <p className="text-sm text-muted-foreground">
                              {p.constructora} · {p.ciudad}
                            </p>
                          </div>
                          <p className="font-heading text-[22px] font-semibold">
                            Desde {millones(p)}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            {medidasProyecto(p).join(" · ")} ·{" "}
                            {unidades(p).libres} disponibles
                          </p>
                          <div className="mt-auto flex gap-2">
                            <AccionesProyecto
                              proyecto={p}
                              onReasignar={() => setReasignando(p.id)}
                            />
                            <Link
                              href={`/proyectos/ficha?id=${p.id}`}
                              aria-label={`Ver ficha de ${p.nombre}`}
                              className={buttonVariants({
                                size: "sm",
                                className: "flex-1",
                              })}
                            >
                              Ver ficha
                            </Link>
                          </div>
                        </div>
                      </Card>
                    </li>
                  ))}
                </ul>
              ) : (
                <div
                  className={cn("min-w-0", conMapa && "@max-[880px]:hidden")}
                >
                  <Table label="Lista de proyectos">
                    <TableHeader>
                      <TableRow>
                        <TableHead className="pl-4">Proyecto</TableHead>
                        <TableHead>Etapa</TableHead>
                        <TableHead>Entrega</TableHead>
                        <TableHead>Desde</TableHead>
                        <TableHead>Disponibles</TableHead>
                        <TableHead className="pr-4">
                          <span className="sr-only">Acciones</span>
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {enPagina.map((p) => (
                        <TableRow key={p.id}>
                          <TableCell className="pl-4">
                            <div className="flex items-center gap-3">
                              <FotoInmueble
                                foto={p.foto}
                                className="size-11 rounded-lg"
                              />
                              <div className="flex flex-col whitespace-normal">
                                <span className="font-semibold">
                                  {p.nombre}
                                </span>
                                <span className="text-muted-foreground">
                                  {p.constructora} · {p.ciudad}
                                </span>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge variant={insigniaEtapa[p.etapa]}>
                              {p.etapa}
                            </Badge>
                            {p.porFirmar && (
                              <Badge variant="secondary">Borrador</Badge>
                            )}
                          </TableCell>
                          <TableCell>{p.entrega}</TableCell>
                          <TableCell>{pesos(desdePrecio(p))}</TableCell>
                          <TableCell>
                            {unidades(p).libres} de {unidades(p).total}
                          </TableCell>
                          <TableCell className="pr-4 text-right">
                            <AccionesProyecto
                              proyecto={p}
                              conFicha
                              onReasignar={() => setReasignando(p.id)}
                            />
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
              <MapaListado
                uno="proyecto"
                varios="proyectos"
                lista={filtrados.map((p) => ({
                  id: p.id,
                  punto: p.punto,
                  pin: millones(p),
                  href: `/proyectos/ficha?id=${p.id}`,
                  foto: p.foto,
                  lugar: `${p.ciudad} · ${p.etapa}`,
                  titulo: p.nombre,
                  datos: medidasProyecto(p).join(" · "),
                  precio: `Desde ${pesos(desdePrecio(p))}`,
                }))}
                className={cn(
                  vista === "fichas"
                    ? "@[880px]:sticky @[880px]:top-20 @[880px]:h-[min(calc(100dvh-6.5rem),720px)]"
                    : "@[880px]:order-first @[880px]:h-[440px]",
                  !conMapa && "@max-[880px]:hidden",
                  sinMapa && "@[880px]:hidden"
                )}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <p role="status" className="text-sm text-muted-foreground">
              Mostrando {actual * porPagina + 1}–
              {actual * porPagina + enPagina.length} de {filtrados.length}{" "}
              {filtrados.length === 1 ? "proyecto" : "proyectos"}
            </p>
            <nav aria-label="Páginas" className="flex gap-1">
              <Button
                variant="outline"
                size="icon-sm"
                aria-label="Página anterior"
                disabled={actual === 0}
                onClick={() => setPagina(actual - 1)}
              >
                <ChevronLeft aria-hidden />
              </Button>
              {Array.from({ length: paginas }, (_, n) => (
                <Button
                  key={n}
                  size="icon-sm"
                  variant={n === actual ? "default" : "outline"}
                  aria-label={`Página ${n + 1}`}
                  aria-current={n === actual ? "page" : undefined}
                  onClick={() => setPagina(n)}
                >
                  {n + 1}
                </Button>
              ))}
              <Button
                variant="outline"
                size="icon-sm"
                aria-label="Página siguiente"
                disabled={actual >= paginas - 1}
                onClick={() => setPagina(actual + 1)}
              >
                <ChevronRight aria-hidden />
              </Button>
            </nav>
          </div>
        </>
      )}

      <Dialog
        open={!!elegido}
        onOpenChange={(abierto) => !abierto && setReasignando("")}
      >
        {elegido && (
          <ReasignarProyecto
            proyecto={elegido}
            onListo={(texto) => {
              setReasignando("")
              setAviso(texto)
            }}
          />
        )}
      </Dialog>
    </div>
  )
}
