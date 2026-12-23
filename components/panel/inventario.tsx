"use client"

/* Listado de Usados y de Proyectos, con el mismo orden y las mismas piezas que
   «Buscar inmuebles» del cliente. Cada sección pone sus datos, su tarjeta y su tabla. */
import { LayoutGrid, Map as MapIcon, SearchX } from "lucide-react"
import { useEffect, useState } from "react"

import { EmptyState } from "@/components/panel/empty-state"
import {
  BarraFiltros,
  FiltrosActivos,
  Ordenar,
  SIN_FILTROS,
  type Filtros,
  type OpcionesFiltros,
} from "@/components/panel/inmuebles-filtros"
import { MapaListado, type Marcador } from "@/components/panel/inmuebles-mapa"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

const POR_PAGINA = 6
const RECIENTES = "Más recientes"

type Estado = {
  vista: "fichas" | "tabla"
  filtros: Filtros
  orden: string
  pagina: number
  sinMapa: boolean
}

/* Al volver de una ficha se conserva la vista y lo que se estaba filtrando. */
const recordado: Record<string, Estado> = {}

export type Ordenes<T> = Record<string, (a: T, b: T) => number>

export function Inventario<T extends { id: string }>({
  uno,
  varios,
  lista,
  cumple,
  ordenes,
  opciones,
  marcador,
  tarjeta,
  tabla,
  sinResultados,
}: {
  /** «usado» / «usados». */
  uno: string
  varios: "usados" | "proyectos"
  lista: T[]
  cumple: (x: T, f: Filtros) => boolean
  /** La primera es «Más recientes». */
  ordenes: Ordenes<T>
  opciones: OpcionesFiltros
  marcador: (x: T) => Marcador
  tarjeta: (x: T, seleccionada: boolean) => React.ReactNode
  tabla: (enPagina: T[]) => React.ReactNode
  /** Consejo cuando ningún resultado cumple. */
  sinResultados: string
}) {
  const [e, setE] = useState<Estado>(
    recordado[varios] ?? {
      vista: "fichas",
      filtros: SIN_FILTROS,
      orden: RECIENTES,
      pagina: 0,
      sinMapa: false,
    }
  )
  /* En pantallas angostas se ve una cosa a la vez: las fichas o el mapa. */
  const [conMapa, setConMapa] = useState(false)
  const [elegido, setElegido] = useState("")
  const { vista, filtros, orden, sinMapa } = e

  useEffect(() => {
    recordado[varios] = e
  }, [varios, e])

  /* Todo cambio vuelve a la primera página, salvo el de página. */
  const cambia = (c: Partial<Estado>) => {
    setE((x) => ({ ...x, pagina: 0, ...c }))
    setElegido("")
  }

  const filtrados = lista
    .filter((x) => cumple(x, filtros))
    .sort(ordenes[orden] ?? ordenes[RECIENTES])
  const total = filtrados.length
  const paginas = Math.max(1, Math.ceil(total / POR_PAGINA))
  const actual = Math.min(e.pagina, paginas - 1)
  const enPagina = filtrados.slice(
    actual * POR_PAGINA,
    (actual + 1) * POR_PAGINA
  )
  const marcadores = filtrados.map(marcador)
  const conPunto = (id: string) =>
    marcadores.some((m) => m.id === id && m.punto)
  /* Sin elegir ninguno, el primero de la página que esté en el mapa. */
  const activo = conPunto(elegido)
    ? elegido
    : (enPagina.find((x) => conPunto(x.id))?.id ?? "")

  function elegir(id: string) {
    const n = filtrados.findIndex((x) => x.id === id)
    setE((x) => ({ ...x, pagina: Math.floor(n / POR_PAGINA) }))
    setElegido(id)
    /* La tarjeta puede estar más abajo o en otra página. */
    requestAnimationFrame(() =>
      document
        .getElementById(`tarjeta-${id}`)
        ?.scrollIntoView({ block: "nearest" })
    )
  }

  const texto = filtros.texto.trim()

  return (
    <div className="@container flex flex-col gap-5">
      <div className="relative z-20 flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
          <p role="status" className="text-lg">
            <b>
              {total} {total === 1 ? uno : varios}
            </b>{" "}
            {total === 1 ? "encontrado" : "encontrados"}.
          </p>
          <div className="flex flex-wrap items-center gap-2 @max-[520px]:w-full">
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
                  onClick={() => cambia({ vista: valor })}
                >
                  {nombre}
                </Button>
              ))}
            </div>
            {total > 0 && (
              <Button
                variant="outline"
                size="sm"
                className="hidden @[880px]:inline-flex"
                aria-pressed={!sinMapa}
                onClick={() => cambia({ sinMapa: !sinMapa })}
              >
                <MapIcon aria-hidden />
                {sinMapa ? "Mostrar mapa" : "Ocultar mapa"}
              </Button>
            )}
            <Ordenar
              valor={orden}
              opciones={Object.keys(ordenes)}
              onChange={(o) => cambia({ orden: o })}
            />
          </div>
        </div>

        <BarraFiltros
          filtros={filtros}
          opciones={opciones}
          contar={(f) => lista.filter((x) => cumple(x, f)).length}
          onAplicar={(f) => cambia({ filtros: f })}
        >
          {total > 0 && (
            <div
              role="group"
              aria-label="Cambiar vista"
              className="ml-auto flex gap-2 sm:order-last @[880px]:hidden"
            >
              {(
                [
                  [false, `Ver ${varios}`, LayoutGrid],
                  [true, "Ver mapa", MapIcon],
                ] as const
              ).map(([mapa, nombre, Icono]) => (
                <Button
                  key={nombre}
                  size="icon-lg"
                  variant={conMapa === mapa ? "default" : "outline"}
                  aria-label={nombre}
                  aria-pressed={conMapa === mapa}
                  onClick={() => setConMapa(mapa)}
                >
                  <Icono aria-hidden />
                </Button>
              ))}
            </div>
          )}
        </BarraFiltros>
        <FiltrosActivos
          filtros={filtros}
          opciones={opciones}
          onAplicar={(f) => cambia({ filtros: f })}
        />
      </div>

      {!total ? (
        <EmptyState
          icon={SearchX}
          title={
            texto
              ? `No encontramos ${varios} con “${texto}”`
              : `No hay ${varios} con esos filtros`
          }
          actions={
            <Button onClick={() => cambia({ filtros: SIN_FILTROS })}>
              Borrar búsqueda
            </Button>
          }
        >
          {sinResultados}
        </EmptyState>
      ) : (
        <div
          className={cn(
            "grid grid-cols-1 items-start gap-x-6 gap-y-5",
            vista === "fichas" && !sinMapa && "@[880px]:grid-cols-2"
          )}
        >
          <div
            className={cn(
              "flex min-w-0 flex-col gap-5",
              conMapa && "@max-[880px]:hidden"
            )}
          >
            {vista === "fichas" ? (
              <ul
                className={cn(
                  "grid gap-6 @[620px]:grid-cols-2",
                  sinMapa && "@[880px]:grid-cols-3"
                )}
              >
                {enPagina.map((x) => (
                  <li key={x.id} className="min-w-0">
                    {tarjeta(x, x.id === activo && !sinMapa)}
                  </li>
                ))}
              </ul>
            ) : (
              tabla(enPagina)
            )}
            {paginas > 1 && (
              <nav
                aria-label="Paginación"
                className="flex flex-wrap justify-end gap-3"
              >
                <Button
                  variant="outline"
                  size="sm"
                  disabled={actual === 0}
                  onClick={() => cambia({ pagina: actual - 1 })}
                >
                  ← Anterior
                </Button>
                {Array.from({ length: paginas }, (_, n) => (
                  <Button
                    key={n}
                    variant={n === actual ? "default" : "outline"}
                    size="sm"
                    aria-label={`Página ${n + 1}`}
                    aria-current={n === actual ? "page" : undefined}
                    onClick={() => cambia({ pagina: n })}
                  >
                    {n + 1}
                  </Button>
                ))}
                <Button
                  variant="outline"
                  size="sm"
                  disabled={actual >= paginas - 1}
                  onClick={() => cambia({ pagina: actual + 1 })}
                >
                  Siguiente →
                </Button>
              </nav>
            )}
          </div>
          <MapaListado
            varios={varios}
            lista={marcadores}
            activo={activo}
            onElegir={elegir}
            className={cn(
              /* Junto a las fichas; encima de la tabla, que pide todo el ancho. */
              vista === "fichas"
                ? "@[880px]:sticky @[880px]:top-20 @[880px]:h-[min(calc(100dvh-6.5rem),860px)]"
                : "@[880px]:order-first @[880px]:h-[440px]",
              !conMapa && "@max-[880px]:hidden",
              sinMapa && "@[880px]:hidden"
            )}
          />
        </div>
      )}
    </div>
  )
}
