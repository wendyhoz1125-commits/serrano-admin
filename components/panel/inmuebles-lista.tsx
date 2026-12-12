"use client"

import {
  ChevronLeft,
  ChevronRight,
  House,
  LayoutGrid,
  Map as MapIcon,
  Plus,
  SearchX,
} from "lucide-react"
import Link from "next/link"
import { useEffect, useState } from "react"

import { EmptyState } from "@/components/panel/empty-state"
import {
  AccionesInmueble,
  type Accion,
} from "@/components/panel/inmueble-acciones"
import { Reasignar } from "@/components/panel/inmueble-dialogos"
import {
  BarraFiltros,
  FiltrosActivos,
  Ordenar,
  SIN_FILTROS,
  type Filtros,
} from "@/components/panel/inmuebles-filtros"
import { InmueblesMapa } from "@/components/panel/inmuebles-mapa"
import { FotoInmueble } from "@/components/panel/foto-inmueble"
import { PageHead } from "@/components/panel/page-head"
import { SinPermiso } from "@/components/panel/sin-permiso"
import { Alert } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Dialog } from "@/components/ui/dialog"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { useAviso } from "@/lib/aviso"
import {
  asesoresDe,
  inmuebles,
  insigniaDisponibilidad,
  insigniaSitio,
  medidas,
  negocioDe,
  permisosInmuebles,
  precioDe,
  TOTAL_PORTALES,
  type Inmueble,
} from "@/lib/inmuebles"
import { useSesion } from "@/lib/session"
import { nombreCompleto, usuarios } from "@/lib/usuarios"
import { cn } from "@/lib/utils"

const ORDENES: Record<string, (a: Inmueble, b: Inmueble) => number> = {
  "Más recientes": (a, b) => b.orden - a.orden,
  "Mayor precio": (a, b) => principal(b) - principal(a),
  "Menor precio": (a, b) => principal(a) - principal(b),
  "Más visitados": (a, b) => b.visitas - a.visitas,
}

const principal = (i: Inmueble) => i.precioVenta ?? i.precioArriendo ?? 0

/* Al volver de una ficha se conserva la vista y lo que se estaba filtrando. */
let recordado = {
  vista: "fichas",
  filtros: SIN_FILTROS,
  orden: "Más recientes",
  pagina: 0,
  sinMapa: false,
}

/** Compara sin tildes, mayúsculas ni espacios. */
const normal = (s: string) =>
  s
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(/\s+/g, "")
    .toLowerCase()

export function InmueblesLista() {
  const { usuario: yo, puede } = useSesion()
  const lista = inmuebles.useValor()
  const equipo = usuarios.useValor()
  const [vista, setVista] = useState(recordado.vista)
  const [f, setF] = useState(recordado.filtros)
  const [orden, setOrden] = useState(recordado.orden)
  const [pagina, setPagina] = useState(recordado.pagina)
  /* En pantallas angostas se ve una cosa a la vez: las fichas o el mapa. */
  const [conMapa, setConMapa] = useState(false)
  /* En pantallas anchas el mapa va al lado y se puede ocultar. */
  const [sinMapa, setSinMapa] = useState(recordado.sinMapa)
  const [aviso, setAviso] = useAviso()
  const [dialogo, setDialogo] = useState<{ tipo: Accion; id: string } | null>(
    null
  )

  useEffect(() => {
    recordado = { vista, filtros: f, orden, pagina, sinMapa }
  }, [vista, f, orden, pagina, sinMapa])

  const permisos = permisosInmuebles(yo, puede)
  if (!permisos.seccion) return <SinPermiso seccion="Inmuebles" />

  const visibles = lista.filter(permisos.ver)
  const nuevo = permisos.crear && (
    <Link href="/inmuebles/nuevo" className={buttonVariants()}>
      <Plus aria-hidden />
      Nuevo inmueble
    </Link>
  )

  if (!visibles.length)
    return (
      <>
        <PageHead
          title="Inmuebles"
          subtitle="El inventario de la inmobiliaria."
        />
        <EmptyState
          icon={House}
          title="Todavía no hay inmuebles"
          actions={
            <>
              <Link
                href="/publicaciones"
                className={buttonVariants({ variant: "outline" })}
              >
                Ver publicaciones
              </Link>
              {nuevo}
            </>
          }
        >
          Crea el primero o pásalo desde una publicación que ya tenga el
          contrato firmado.
        </EmptyState>
      </>
    )

  const nombreDe = (id: string) => {
    const u = equipo.find((x) => x.id === id)
    return u ? nombreCompleto(u) : "Sin asignar"
  }
  /* Quienes pueden asesorar más quienes ya llevan algún inmueble. */
  const asesores = equipo.filter(
    (u) => asesoresDe([u]).length > 0 || visibles.some((i) => i.asesor === u.id)
  )

  const cumple = (i: Inmueble, f: Filtros) => {
    const buscado = normal(f.texto)
    const desde = Number(f.desde)
    const hasta = Number(f.hasta)
    const precios = [
      f.negocio !== "En arriendo" ? i.precioVenta : undefined,
      f.negocio !== "En venta" ? i.precioArriendo : undefined,
    ].filter((p): p is number => p !== undefined)
    return (
      (!buscado ||
        normal(`${i.titulo}|${i.direccion}|${i.id}`).includes(buscado)) &&
      (!f.ciudad || i.ciudad === f.ciudad) &&
      (!f.tipo || i.tipo === f.tipo) &&
      (!f.disponibilidad || i.disponibilidad === f.disponibilidad) &&
      (f.negocio !== "En venta" || i.precioVenta !== undefined) &&
      (f.negocio !== "En arriendo" || i.precioArriendo !== undefined) &&
      (!f.asesor || i.asesor === f.asesor) &&
      ((!desde && !hasta) ||
        precios.some((p) => p >= desde && (!hasta || p <= hasta))) &&
      (!f.alcobas || (i.alcobas ?? 0) >= Number(f.alcobas))
    )
  }
  const filtrados = visibles.filter((i) => cumple(i, f)).sort(ORDENES[orden])
  const opcionesAsesor = asesores.map((u): [string, string] => [
    u.id,
    nombreCompleto(u),
  ])

  /* Sin mapa caben tres columnas; con mapa o en tabla, de a cuatro. */
  const porPagina = vista === "fichas" && sinMapa ? 6 : 4
  const paginas = Math.max(1, Math.ceil(filtrados.length / porPagina))
  const actual = Math.min(pagina, paginas - 1)
  const enPagina = filtrados.slice(actual * porPagina, (actual + 1) * porPagina)
  const disponibles = visibles.filter(
    (i) => i.disponibilidad === "Disponible"
  ).length

  const elegido = lista.find((i) => i.id === dialogo?.id)

  function cerrar(texto: string) {
    setDialogo(null)
    setAviso(texto)
  }

  function aplicar(nuevos: Filtros) {
    setF(nuevos)
    setPagina(0)
  }

  function quitarFiltros() {
    setF(SIN_FILTROS)
    setPagina(0)
  }

  return (
    <div className="flex flex-col gap-6">
      {aviso && <Alert variant="success">{aviso}</Alert>}

      <PageHead
        title="Inmuebles"
        subtitle={`${visibles.length} ${visibles.length === 1 ? "inmueble" : "inmuebles"} · ${disponibles} ${disponibles === 1 ? "disponible" : "disponibles"}`}
        actions={nuevo}
      />

      <div className="flex flex-col gap-3">
        <BarraFiltros
          filtros={f}
          asesores={opcionesAsesor}
          contar={(x) => visibles.filter((i) => cumple(i, x)).length}
          onAplicar={aplicar}
        />
        <FiltrosActivos
          filtros={f}
          asesores={opcionesAsesor}
          onAplicar={aplicar}
        />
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
              {filtrados.length > 0 && (
                <>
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
                        [false, "Ver inmuebles", LayoutGrid],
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
                </>
              )}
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
          title={
            f.texto.trim()
              ? `No encontramos inmuebles con “${f.texto.trim()}”`
              : "No hay inmuebles con esos filtros"
          }
          actions={<Button onClick={quitarFiltros}>Borrar búsqueda</Button>}
        >
          Revisa que esté bien escrito o prueba con el código o la dirección.
          También puedes quitar los filtros.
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
                  {enPagina.map((i) => (
                    <li key={i.id}>
                      <Card className="h-full gap-0 overflow-hidden p-0">
                        <div className="relative">
                          <FotoInmueble
                            foto={i.fotos[0]}
                            className="h-[180px] w-full"
                          />
                          <div className="absolute top-3 left-3 flex gap-2">
                            <Badge
                              variant={insigniaDisponibilidad[i.disponibilidad]}
                            >
                              {i.disponibilidad}
                            </Badge>
                            <Badge variant="secondary">{negocioDe(i)}</Badge>
                          </div>
                        </div>
                        <div className="flex flex-1 flex-col gap-3 p-4">
                          <div className="flex flex-col gap-1">
                            <h2 className="text-[19px]">{i.titulo}</h2>
                            <p className="text-sm text-muted-foreground">
                              {i.id} · {i.ciudad} · Estrato {i.estrato}
                            </p>
                          </div>
                          <p className="font-heading text-[22px] font-semibold">
                            {precioDe(i)}
                          </p>
                          <ul className="flex flex-wrap gap-y-1 text-sm text-muted-foreground">
                            {medidas(i).map((m) => (
                              <li
                                key={m}
                                className="border-l border-border px-3 first:border-0 first:pl-0"
                              >
                                {m}
                              </li>
                            ))}
                          </ul>
                          <div className="mt-auto flex gap-2">
                            <AccionesInmueble
                              inmueble={i}
                              onAccion={(tipo) =>
                                setDialogo({ tipo, id: i.id })
                              }
                            />
                            <Link
                              href={`/inmuebles/ficha?id=${i.id}`}
                              aria-label={`Ver ficha de ${i.titulo}`}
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
                  <Table label="Lista de inmuebles">
                    <TableHeader>
                      <TableRow>
                        <TableHead className="pl-4">Inmueble</TableHead>
                        <TableHead>Negocio</TableHead>
                        <TableHead>Precio</TableHead>
                        <TableHead>Disponibilidad</TableHead>
                        <TableHead>En el sitio</TableHead>
                        <TableHead>Portales</TableHead>
                        <TableHead>Asesor</TableHead>
                        <TableHead className="pr-4">
                          <span className="sr-only">Acciones</span>
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {enPagina.map((i) => (
                        <TableRow key={i.id}>
                          <TableCell className="pl-4">
                            <div className="flex items-center gap-3">
                              <FotoInmueble
                                foto={i.fotos[0]}
                                className="size-11 rounded-lg"
                              />
                              <div className="flex flex-col whitespace-normal">
                                <span className="font-semibold">
                                  {i.titulo}
                                </span>
                                <span className="text-muted-foreground">
                                  {i.id} · {i.ciudad}
                                </span>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>{negocioDe(i)}</TableCell>
                          <TableCell>{precioDe(i)}</TableCell>
                          <TableCell>
                            <Badge
                              variant={insigniaDisponibilidad[i.disponibilidad]}
                            >
                              {i.disponibilidad}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <Badge variant={insigniaSitio[i.sitio]}>
                              {i.sitio}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            {i.portales
                              ? `${i.portales} de ${TOTAL_PORTALES}`
                              : "—"}
                          </TableCell>
                          <TableCell>{nombreDe(i.asesor)}</TableCell>
                          <TableCell className="pr-4 text-right">
                            <AccionesInmueble
                              conFicha
                              inmueble={i}
                              onAccion={(tipo) =>
                                setDialogo({ tipo, id: i.id })
                              }
                            />
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
              <InmueblesMapa
                lista={filtrados}
                className={cn(
                  /* Junto a las fichas; encima de la tabla, que pide todo el ancho. */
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
              {filtrados.length === 1 ? "inmueble" : "inmuebles"}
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
                  variant={n === actual ? "default" : "outline"}
                  size="icon-sm"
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
        open={!!dialogo}
        onOpenChange={(abierto) => !abierto && setDialogo(null)}
      >
        {dialogo?.tipo === "reasignar" && elegido && (
          <Reasignar inmueble={elegido} onListo={cerrar} />
        )}
      </Dialog>
    </div>
  )
}
