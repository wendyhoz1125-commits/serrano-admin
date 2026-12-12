"use client"

import { House, LayoutGrid, Map as MapIcon, Plus, SearchX } from "lucide-react"
import Link from "next/link"
import { useEffect, useState } from "react"

import { EmptyState } from "@/components/panel/empty-state"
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
import { Badge } from "@/components/ui/badge"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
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

const POR_PAGINA = 6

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

  const paginas = Math.max(1, Math.ceil(filtrados.length / POR_PAGINA))
  const actual = Math.min(pagina, paginas - 1)
  const enPagina = filtrados.slice(
    actual * POR_PAGINA,
    (actual + 1) * POR_PAGINA
  )
  const disponibles = visibles.filter(
    (i) => i.disponibilidad === "Disponible"
  ).length

  function aplicar(nuevos: Filtros) {
    setF(nuevos)
    setPagina(0)
  }

  function quitarFiltros() {
    setF(SIN_FILTROS)
    setPagina(0)
  }

  return (
    <Tabs
      value={vista}
      onValueChange={(v) => setVista(String(v))}
      className="flex flex-col gap-6"
    >
      <PageHead
        title="Inmuebles"
        subtitle={`${visibles.length} ${visibles.length === 1 ? "inmueble" : "inmuebles"} · ${disponibles} ${disponibles === 1 ? "disponible" : "disponibles"}`}
        actions={
          <>
            <TabsList aria-label="Forma de ver la lista">
              <TabsTrigger value="fichas">Fichas</TabsTrigger>
              <TabsTrigger value="tabla">Tabla</TabsTrigger>
            </TabsList>
            {nuevo}
          </>
        }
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
            <div className="ml-auto flex items-center gap-2">
              {vista === "fichas" && filtrados.length > 0 && (
                <>
                  <Button
                    variant="outline"
                    size="sm"
                    className="hidden @[880px]:inline-flex"
                    aria-pressed={!sinMapa}
                    onClick={() => setSinMapa((v) => !v)}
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
                        [false, "Ver fichas", LayoutGrid],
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
          <TabsContent value="fichas" className="@container">
            <div
              className={cn(
                "grid items-start gap-5",
                !sinMapa && "@[880px]:grid-cols-2"
              )}
            >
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
                        <div className="mt-auto flex gap-2 *:flex-1">
                          {permisos.modificar(i) && (
                            <Link
                              href={`/inmuebles/modificar?id=${i.id}`}
                              aria-label={`Editar ${i.titulo}`}
                              className={buttonVariants({
                                variant: "outline",
                                size: "sm",
                              })}
                            >
                              Editar
                            </Link>
                          )}
                          <Link
                            href={`/inmuebles/ficha?id=${i.id}`}
                            aria-label={`Ver ficha de ${i.titulo}`}
                            className={buttonVariants({ size: "sm" })}
                          >
                            Ver ficha
                          </Link>
                        </div>
                      </div>
                    </Card>
                  </li>
                ))}
              </ul>
              <InmueblesMapa
                lista={filtrados}
                className={cn(
                  "@[880px]:sticky @[880px]:top-6 @[880px]:h-[min(calc(100dvh-3rem),720px)]",
                  !conMapa && "@max-[880px]:hidden",
                  sinMapa && "@[880px]:hidden"
                )}
              />
            </div>
          </TabsContent>
          <TabsContent value="tabla">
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
                          <span className="font-semibold">{i.titulo}</span>
                          <span className="text-muted-foreground">
                            {i.id} · {i.ciudad}
                          </span>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>{negocioDe(i)}</TableCell>
                    <TableCell>{precioDe(i)}</TableCell>
                    <TableCell>
                      <Badge variant={insigniaDisponibilidad[i.disponibilidad]}>
                        {i.disponibilidad}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant={insigniaSitio[i.sitio]}>{i.sitio}</Badge>
                    </TableCell>
                    <TableCell>
                      {i.portales ? `${i.portales} de ${TOTAL_PORTALES}` : "—"}
                    </TableCell>
                    <TableCell>{nombreDe(i.asesor)}</TableCell>
                    <TableCell className="pr-4 text-right">
                      <Link
                        href={`/inmuebles/ficha?id=${i.id}`}
                        aria-label={`Ver ficha de ${i.titulo}`}
                        className={buttonVariants({
                          variant: "outline",
                          size: "sm",
                        })}
                      >
                        Ver
                      </Link>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TabsContent>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <p role="status" className="text-sm text-muted-foreground">
              Mostrando {enPagina.length} de {filtrados.length}{" "}
              {filtrados.length === 1 ? "inmueble" : "inmuebles"}
            </p>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={actual === 0}
                onClick={() => setPagina(actual - 1)}
              >
                Anterior
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={actual >= paginas - 1}
                onClick={() => setPagina(actual + 1)}
              >
                Siguiente
              </Button>
            </div>
          </div>
        </>
      )}
    </Tabs>
  )
}
