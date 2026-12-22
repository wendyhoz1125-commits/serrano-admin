"use client"

/* Informes: cómo va el trabajo comercial y el inventario. */
import { ChartColumn, Warehouse } from "lucide-react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { useState } from "react"

import { MensajeError } from "@/components/panel/campo"
import { EmptyState } from "@/components/panel/empty-state"
import { FotoInmueble } from "@/components/panel/foto-inmueble"
import { PageHead } from "@/components/panel/page-head"
import { PersonaAvatar } from "@/components/panel/persona-avatar"
import { SinPermiso } from "@/components/panel/sin-permiso"
import { Badge } from "@/components/ui/badge"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Input, Label, Select } from "@/components/ui/input"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { NavTabs } from "@/components/ui/tabs"
import { fechaDe } from "@/lib/asistencia"
import { ofertas, publicaciones, visitas } from "@/lib/casos"
import { clientes } from "@/lib/clientes"
import { configuracion } from "@/lib/configuracion"
import { conversaciones } from "@/lib/conversaciones"
import { aCsv, descargarCsv } from "@/lib/csv"
import { historialFichas } from "@/lib/historial-fichas"
import {
  diasDe,
  enMillones,
  enPeriodo,
  errorDeFechas,
  informeComercial,
  informeInventario,
  PERIODOS,
  rangoDe,
  type ClavePeriodo,
  type Datos,
  type Rango,
} from "@/lib/informes"
import {
  asesoresDe,
  inmuebles,
  permisosInmuebles,
  pesos,
  precioDe,
  TOTAL_PORTALES,
} from "@/lib/inmuebles"
import {
  desdePrecio,
  insigniaEtapa,
  permisosProyectos,
  proyectos,
} from "@/lib/proyectos"
import { useSesion } from "@/lib/session"
import { nombreCompleto, usuarios } from "@/lib/usuarios"

const TITULO = "Informes"

/** Todo lo que cuentan los informes. */
function useDatos(): Datos {
  /* Los plazos deciden qué conversaciones siguen abiertas. */
  configuracion.useValor()
  return {
    clientes: clientes.useValor(),
    inmuebles: inmuebles.useValor(),
    proyectos: proyectos.useValor(),
    ofertas: ofertas.useValor(),
    visitas: visitas.useValor(),
    publicaciones: publicaciones.useValor(),
    conversaciones: conversaciones.useValor(),
    fichas: historialFichas.useValor(),
    equipo: asesoresDe(usuarios.useValor()),
  }
}

/** El periodo va en la dirección: se conserva al cambiar de pestaña. */
function useInforme(ruta: string) {
  const router = useRouter()
  const parametros = useSearchParams()
  const { usuario, puede } = useSesion()
  const pedido = parametros.get("periodo") ?? "30"
  const clave = (pedido in PERIODOS ? pedido : "30") as ClavePeriodo
  const fechas = {
    desde: parametros.get("desde") ?? "",
    hasta: parametros.get("hasta") ?? "",
  }
  const rango = rangoDe(clave, fechas)
  const deTodos = puede("ver-los-informes-de-todo-el-equipo")
  const direccion = (a: string, c: ClavePeriodo, r: Rango) =>
    c === "30"
      ? a
      : `${a}?${new URLSearchParams({ periodo: c, ...(c === "fechas" ? r : {}) })}`
  return {
    clave,
    rango,
    error: errorDeFechas(rango),
    permiso: deTodos || puede("ver-solo-sus-informes"),
    /** Sin permiso para ver al equipo, solo lo propio. */
    solo: deTodos ? undefined : (usuario ?? undefined),
    enlace: (a: string) => direccion(a, clave, rango),
    elegir: (c: ClavePeriodo, r: Rango = rango) =>
      router.replace(direccion(ruta, c, r), { scroll: false }),
  }
}
type Informe = ReturnType<typeof useInforme>

function Cabecera({
  informe,
  actual,
  onDescargar,
}: {
  informe: Informe
  actual: string
  /** Falta si no hay nada que descargar. */
  onDescargar?: () => void
}) {
  const { clave, rango, error, solo, enlace, elegir } = informe
  const hoy = fechaDe(new Date())
  return (
    <>
      <PageHead
        title={TITULO}
        subtitle={
          solo
            ? "Cómo van tus clientes y tus inmuebles."
            : "Cómo va el trabajo comercial y el inventario."
        }
        actions={
          <>
            <div className="w-full sm:w-48">
              <Select
                aria-label="Periodo"
                value={clave}
                onChange={(e) => elegir(e.target.value as ClavePeriodo)}
              >
                {Object.entries(PERIODOS).map(([id, texto]) => (
                  <option key={id} value={id}>
                    {texto}
                  </option>
                ))}
              </Select>
            </div>
            <Button
              variant="outline"
              disabled={!onDescargar}
              onClick={onDescargar}
            >
              Descargar
            </Button>
          </>
        }
      />
      <NavTabs
        label={TITULO}
        actual={enlace(actual)}
        items={[
          { label: "Comercial", href: enlace("/informes") },
          { label: "Inventario", href: enlace("/informes/inventario") },
        ]}
      />
      {clave === "fechas" && (
        <div className="flex flex-col gap-1.5">
          <div className="flex flex-wrap items-center gap-2.5">
            {(["desde", "hasta"] as const).map((id) => (
              <div
                key={id}
                className="flex w-full items-center gap-2 sm:w-auto"
              >
                <Label htmlFor={id} className="w-12 sm:w-auto">
                  {id === "desde" ? "Desde" : "Hasta"}
                </Label>
                <Input
                  id={id}
                  type="date"
                  max={hoy}
                  value={rango[id]}
                  aria-invalid={!!error}
                  aria-describedby="fechas-error"
                  onChange={(e) =>
                    elegir(clave, { ...rango, [id]: e.target.value })
                  }
                  className="flex-1 sm:w-40 sm:flex-none"
                />
              </div>
            ))}
          </div>
          <MensajeError id="fechas-error">{error}</MensajeError>
        </div>
      )}
    </>
  )
}

/* ---------- Piezas ---------- */

function Cifras({
  datos,
}: {
  datos: [titulo: string, valor: number | string, nota: string][]
}) {
  return (
    <section
      aria-label="Resumen"
      className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
    >
      {datos.map(([titulo, valor, nota]) => (
        <Card key={titulo} className="gap-1 p-5">
          <span className="text-base text-muted-foreground">{titulo}</span>
          <b className="font-heading text-4xl leading-tight">{valor}</b>
          <span className="text-muted-foreground">{nota}</span>
        </Card>
      ))}
    </section>
  )
}

function Bloque({
  titulo,
  texto,
  children,
}: {
  titulo: string
  texto?: string
  children: React.ReactNode
}) {
  return (
    <Card className="min-w-0 gap-4 p-6">
      <div className="flex flex-col gap-1">
        <h2 className="text-[22px]">{titulo}</h2>
        {texto && <p className="text-muted-foreground">{texto}</p>}
      </div>
      {children}
    </Card>
  )
}

/** Acompaña a la cifra; el número siempre va escrito al lado. */
function Barra({ valor, mayor }: { valor: number; mayor: number }) {
  return (
    <span
      aria-hidden
      className="block h-2.5 min-w-16 flex-1 overflow-hidden rounded-full bg-border"
    >
      <span
        className="fill-in block h-full rounded-full bg-primary"
        style={{ width: `${mayor ? (valor / mayor) * 100 : 0}%` }}
      />
    </span>
  )
}

/** Tabla de cifras. La columna `barra` lleva además su barra. */
function Cuadro({
  label,
  columnas,
  filas,
  barra,
}: {
  label: string
  columnas: string[]
  filas: (string | number)[][]
  barra?: number
}) {
  const mayor =
    barra === undefined ? 0 : Math.max(...filas.map((f) => Number(f[barra])))
  return (
    <Table label={label}>
      <TableHeader>
        <TableRow>
          {columnas.map((c) => (
            <TableHead key={c}>{c}</TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {filas.map((fila) => (
          <TableRow key={fila[0]}>
            {fila.map((celda, n) => (
              <TableCell key={n} className={n ? undefined : "font-semibold"}>
                {n === barra ? (
                  <span className="flex items-center gap-3">
                    <b className="w-6 text-right tabular-nums">{celda}</b>
                    <Barra valor={Number(celda)} mayor={mayor} />
                  </span>
                ) : (
                  celda
                )}
              </TableCell>
            ))}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}

const nombreArchivo = (tipo: string, r: Rango) =>
  `informe-${tipo}-${r.desde}-a-${r.hasta}`

/* ---------- Comercial ---------- */

const COLUMNAS_ORIGEN = [
  "Canal",
  "Clientes",
  "Convertidos",
  "Perdidos",
  "Conversión",
]

export function InformeComercial() {
  const informe = useInforme("/informes")
  const { clave, rango, error, permiso, solo, elegir } = informe
  const datos = useDatos()
  if (!permiso) return <SinPermiso seccion="Informes" />

  const ruta = "/informes"
  if (error) return <Cabecera informe={informe} actual={ruta} />

  const i = informeComercial(datos, rango, solo)
  if (i.vacio)
    return (
      <>
        <Cabecera informe={informe} actual={ruta} />
        <EmptyState
          icon={ChartColumn}
          title="No hay datos en este periodo"
          actions={
            (diasDe(rango) < 90 || clave === "fechas") && (
              <Button onClick={() => elegir("90")}>Ver últimos 90 días</Button>
            )
          }
        >
          No llegaron clientes ni se registraron gestiones entre las fechas
          elegidas. Prueba con un periodo más largo.
        </EmptyState>
      </>
    )

  const cifras: [string, number, string][] = [
    ["Clientes nuevos", i.nuevos.total, i.nuevos.nota],
    ["Clientes abiertos", i.abiertos, "Nuevo, En proceso y Recuperado"],
    ["Convertidos", i.convertidos.total, i.convertidos.nota],
    [
      "Sin contacto en 30 días",
      i.sinContacto,
      `${i.sinContactoDe} de los abiertos`,
    ],
  ]
  const origenes = i.origenes.map((o) => [
    o.origen,
    o.total,
    o.convertidos,
    o.perdidos,
    o.conversion,
  ])
  const mayor = Math.max(...i.etapas.map((e) => e.total))

  const descargar = () =>
    descargarCsv(
      nombreArchivo("comercial", rango),
      aCsv([
        ["Informe comercial", `${rango.desde} a ${rango.hasta}`],
        [],
        ["Resumen", "Total", "Detalle"],
        ...cifras,
        [],
        ["Etapa", "Clientes"],
        ...i.etapas.map((e) => [e.etapa, e.total]),
        [],
        COLUMNAS_ORIGEN,
        ...origenes,
        [],
        [
          "Asesor",
          "Sede",
          "Inmuebles",
          "Clientes abiertos",
          "Citas próximos 7 días",
          "Gestiones del periodo",
        ],
        ...i.asesores.map((a) => [
          nombreCompleto(a.usuario),
          a.usuario.sede,
          a.inmuebles,
          a.clientes,
          a.citas,
          a.gestiones,
        ]),
        ...(i.sinAsesor
          ? [
              [
                "Sin asesor activo",
                "",
                i.sinAsesor.inmuebles,
                i.sinAsesor.clientes,
                i.sinAsesor.citas,
                "",
              ],
            ]
          : []),
      ])
    )

  return (
    <>
      <Cabecera informe={informe} actual={ruta} onDescargar={descargar} />
      <Cifras datos={cifras} />
      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)]">
        <Bloque
          titulo="Clientes por etapa"
          texto={solo ? "Todos tus clientes, hoy." : "Todos los clientes, hoy."}
        >
          <ul className="flex flex-col gap-3.5">
            {i.etapas.map((e) => (
              <li key={e.etapa} className="flex items-center gap-3">
                <span className="w-24 shrink-0">{e.etapa}</span>
                <Barra valor={e.total} mayor={mayor} />
                <b className="w-8 text-right tabular-nums">{e.total}</b>
              </li>
            ))}
          </ul>
        </Bloque>
        <Bloque
          titulo="Origen de los clientes"
          texto={`Clientes que llegaron ${enPeriodo(clave, rango)}.`}
        >
          {origenes.length ? (
            <Cuadro
              label="Origen de los clientes"
              columnas={COLUMNAS_ORIGEN}
              filas={origenes}
              barra={1}
            />
          ) : (
            <p className="text-muted-foreground">
              No llegaron clientes nuevos en este periodo.
            </p>
          )}
        </Bloque>
      </div>
      <Bloque titulo={solo ? "Tu carga" : "Carga por asesor"}>
        <Table label={solo ? "Tu carga" : "Carga por asesor"}>
          <TableHeader>
            <TableRow>
              <TableHead>Asesor</TableHead>
              <TableHead>Tipo de usuario</TableHead>
              <TableHead>Inmuebles</TableHead>
              <TableHead>Clientes abiertos</TableHead>
              <TableHead>Citas próximos 7 días</TableHead>
              <TableHead>Gestiones del periodo</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {i.asesores.map((a) => (
              <TableRow key={a.usuario.id}>
                <TableCell>
                  <span className="flex items-center gap-3">
                    <PersonaAvatar usuario={a.usuario} />
                    <span className="flex flex-col">
                      <b>{nombreCompleto(a.usuario)}</b>
                      <span className="text-muted-foreground">
                        {a.usuario.sede}
                      </span>
                    </span>
                  </span>
                </TableCell>
                <TableCell>{a.usuario.tipos.join(", ")}</TableCell>
                <TableCell>{a.inmuebles}</TableCell>
                <TableCell>{a.clientes}</TableCell>
                <TableCell>{a.citas}</TableCell>
                <TableCell>{a.gestiones}</TableCell>
              </TableRow>
            ))}
            {i.sinAsesor && (
              <TableRow>
                <TableCell className="font-semibold">
                  Sin asesor activo
                </TableCell>
                <TableCell>—</TableCell>
                <TableCell>{i.sinAsesor.inmuebles}</TableCell>
                <TableCell>{i.sinAsesor.clientes}</TableCell>
                <TableCell>{i.sinAsesor.citas}</TableCell>
                <TableCell>—</TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </Bloque>
    </>
  )
}

/* ---------- Inventario ---------- */

const VISIBLES = 3

export function InformeInventario() {
  const ruta = "/informes/inventario"
  const informe = useInforme(ruta)
  const { clave, rango, error, permiso, solo } = informe
  const { usuario, puede } = useSesion()
  const { ver } = permisosInmuebles(usuario, puede)
  const verProyecto = permisosProyectos(usuario, puede).seccion
  const datos = useDatos()
  const [todos, setTodos] = useState(false)
  if (!permiso) return <SinPermiso seccion="Informes" />
  if (error) return <Cabecera informe={informe} actual={ruta} />

  const i = informeInventario(datos, rango, solo)
  if (!i.total && !i.proyectos.length)
    return (
      <>
        <Cabecera informe={informe} actual={ruta} />
        <EmptyState icon={Warehouse} title="Todavía no hay inventario">
          {solo
            ? "Cuando tengas inmuebles o proyectos a cargo, aquí verás cómo van."
            : "Cuando haya inmuebles o proyectos a la venta, aquí verás cómo van."}
        </EmptyState>
      </>
    )

  const cifras: [string, number | string, string][] = [
    [
      "Inmuebles",
      i.total,
      `${i.publicados} ${i.publicados === 1 ? "publicado" : "publicados"}`,
    ],
    [
      "Valor publicado",
      enMillones(i.valor),
      `Precio medio ${enMillones(i.precio)}`,
    ],
    [`Publicados ${enPeriodo(clave, rango)}`, i.nuevos.total, i.nuevos.nota],
    [
      "Publicados sin interesados",
      i.sinInteres.length,
      "Sin ofertas, visitas ni mensajes",
    ],
  ]
  const ciudades = i.ciudades.map((c) => [
    c.nombre,
    c.total,
    c.publicados,
    enMillones(c.precio),
  ])
  const tipos = i.tipos.map((t) => [
    t.nombre,
    t.total,
    t.publicados,
    `${t.area.toLocaleString("es-CO")} m²`,
  ])
  const COLUMNAS_CIUDAD = ["Ciudad", "Total", "Publicados", "Precio medio"]
  const COLUMNAS_TIPO = ["Tipo", "Total", "Publicados", "Área media"]
  const lista = todos ? i.sinInteres : i.sinInteres.slice(0, VISIBLES)

  const total = i.proyectos.reduce((n, p) => n + p.total, 0)
  const libres = i.proyectos.reduce((n, p) => n + p.libres, 0)

  const descargar = () =>
    descargarCsv(
      nombreArchivo("inventario", rango),
      aCsv([
        ["Informe de inventario", `${rango.desde} a ${rango.hasta}`],
        [],
        ["Resumen", "Total", "Detalle"],
        ...cifras,
        [],
        COLUMNAS_CIUDAD,
        ...ciudades,
        [],
        COLUMNAS_TIPO,
        ...tipos,
        [],
        [
          "Publicados sin interesados",
          "Código",
          "Precio",
          "Días publicado",
          "Visitas en la web",
          "Portales",
        ],
        ...i.sinInteres.map(({ inmueble: x, dias }) => [
          x.titulo,
          x.id,
          x.precioVenta ?? 0,
          dias,
          x.visitas,
          `${x.portales} de ${TOTAL_PORTALES}`,
        ]),
        [],
        [
          "Proyecto",
          "Constructora",
          "Etapa",
          "Unidades",
          "Disponibles",
          "Precio desde",
        ],
        ...i.proyectos.map(({ proyecto: p, total, libres }) => [
          p.nombre,
          p.constructora,
          p.etapa,
          total,
          libres,
          desdePrecio(p),
        ]),
      ])
    )

  return (
    <>
      <Cabecera informe={informe} actual={ruta} onDescargar={descargar} />
      {i.total > 0 && (
        <>
          <Cifras datos={cifras} />
          <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-2">
            <Bloque
              titulo="Inventario por ciudad"
              texto="Hoy, sin contar vendidos ni retirados."
            >
              <Cuadro
                label="Inventario por ciudad"
                columnas={COLUMNAS_CIUDAD}
                filas={ciudades}
                barra={1}
              />
            </Bloque>
            <Bloque
              titulo="Inventario por tipo"
              texto="Hoy, sin contar vendidos ni retirados."
            >
              <Cuadro
                label="Inventario por tipo"
                columnas={COLUMNAS_TIPO}
                filas={tipos}
                barra={1}
              />
            </Bloque>
          </div>
          <Bloque titulo="Publicados sin ningún interesado">
            {lista.length ? (
              <>
                <Table label="Publicados sin ningún interesado">
                  <TableHeader>
                    <TableRow>
                      <TableHead>Inmueble</TableHead>
                      <TableHead>Precio</TableHead>
                      <TableHead>Días publicado</TableHead>
                      <TableHead>Visitas en la web</TableHead>
                      <TableHead>Portales</TableHead>
                      <TableHead>
                        <span className="sr-only">Acciones</span>
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {lista.map(({ inmueble: x, dias }) => (
                      <TableRow key={x.id}>
                        <TableCell>
                          <span className="flex items-center gap-3">
                            <FotoInmueble
                              foto={x.fotos[0]}
                              className="size-11 rounded-lg"
                            />
                            <span className="flex flex-col">
                              <b>{x.titulo}</b>
                              <span className="text-muted-foreground">
                                {x.id}
                              </span>
                            </span>
                          </span>
                        </TableCell>
                        <TableCell>{precioDe(x)}</TableCell>
                        <TableCell>{dias}</TableCell>
                        <TableCell>{x.visitas}</TableCell>
                        <TableCell>
                          {x.portales} de {TOTAL_PORTALES}
                        </TableCell>
                        <TableCell className="text-right">
                          {ver(x) && (
                            <Link
                              href={`/inmuebles/ficha?id=${x.id}`}
                              aria-label={`Ver ficha de ${x.titulo}`}
                              className={buttonVariants({
                                variant: "outline",
                                size: "sm",
                              })}
                            >
                              Ver ficha
                            </Link>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
                {i.sinInteres.length > VISIBLES && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="self-start"
                    onClick={() => setTodos(!todos)}
                  >
                    {todos ? "Ver menos" : `Ver los ${i.sinInteres.length}`}
                  </Button>
                )}
              </>
            ) : (
              <p className="text-muted-foreground">
                Todos los inmuebles publicados tienen al menos una oferta,
                visita o mensaje.
              </p>
            )}
          </Bloque>
        </>
      )}
      {i.proyectos.length > 0 && (
        <Bloque
          titulo="Proyectos"
          texto={`${libres.toLocaleString("es-CO")} de ${total.toLocaleString("es-CO")} unidades disponibles. No se suman al inventario de inmuebles.`}
        >
          <Table label="Proyectos">
            <TableHeader>
              <TableRow>
                <TableHead>Proyecto</TableHead>
                <TableHead>Etapa</TableHead>
                <TableHead>Unidades</TableHead>
                <TableHead>Disponibles</TableHead>
                <TableHead>Precio desde</TableHead>
                <TableHead>
                  <span className="sr-only">Acciones</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {i.proyectos.map(({ proyecto: p, ...u }) => (
                <TableRow key={p.id}>
                  <TableCell>
                    <span className="flex items-center gap-3">
                      <FotoInmueble
                        foto={p.fotos?.[0] ?? p.foto}
                        className="size-11 rounded-lg"
                      />
                      <span className="flex flex-col">
                        <b>{p.nombre}</b>
                        <span className="text-muted-foreground">
                          {p.constructora}
                        </span>
                      </span>
                    </span>
                  </TableCell>
                  <TableCell>
                    <Badge variant={insigniaEtapa[p.etapa]}>{p.etapa}</Badge>
                  </TableCell>
                  <TableCell>{u.total}</TableCell>
                  <TableCell>
                    <span className="flex items-center gap-3">
                      <b className="w-8 text-right tabular-nums">{u.libres}</b>
                      <Barra valor={u.libres} mayor={u.total} />
                    </span>
                  </TableCell>
                  <TableCell>{pesos(desdePrecio(p))}</TableCell>
                  <TableCell className="text-right">
                    {verProyecto && (
                      <Link
                        href={`/proyectos/ficha?id=${p.id}`}
                        aria-label={`Ver ficha de ${p.nombre}`}
                        className={buttonVariants({
                          variant: "outline",
                          size: "sm",
                        })}
                      >
                        Ver ficha
                      </Link>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Bloque>
      )}
    </>
  )
}
