"use client"

/* Barra de filtros de Inmuebles, con el mismo estilo que la de ventas del sitio web:
   botones con menú y contador, «Ver N» para aplicar y etiquetas de los filtros activos. */
import { Check, ChevronDown, Search, SlidersHorizontal, X } from "lucide-react"
import { useState } from "react"

import { Button, buttonVariants } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Slider } from "@/components/ui/slider"
import { DISPONIBILIDADES, pesos, TIPOS_INMUEBLE } from "@/lib/inmuebles"
import { CIUDADES } from "@/lib/sedes"
import { cn } from "@/lib/utils"

export const SIN_FILTROS = {
  texto: "",
  ciudad: "",
  tipo: "",
  disponibilidad: "",
  negocio: "",
  asesor: "",
  desde: "",
  hasta: "",
  alcobas: "",
}
export type Filtros = typeof SIN_FILTROS

/* La escala del precio cambia si se mira solo arriendo (canon mensual). */
const escala = (negocio: string) =>
  negocio === "En arriendo"
    ? { min: 0, max: 10_000_000, step: 100_000 }
    : { min: 0, max: 2_000_000_000, step: 10_000_000 }

export const boton = buttonVariants({ variant: "outline", size: "lg" })

/** Corre el menú hacia la izquierda si se sale de la pantalla. */
function dentroDeLaPantalla(menu: HTMLDetailsElement) {
  const panel = menu.lastElementChild as HTMLElement
  panel.style.translate = ""
  const sobra =
    panel.getBoundingClientRect().right -
    (document.documentElement.clientWidth - 12)
  if (sobra > 0) panel.style.translate = `${-sobra}px 0`
}

export function Desplegable({
  label,
  activos,
  boton: estilo = boton,
  ancho = "w-72",
  children,
}: {
  label: string
  activos?: boolean
  boton?: string
  ancho?: string
  children: React.ReactNode
}) {
  return (
    <details
      name="filtro"
      data-autoclose
      onToggle={(e) => dentroDeLaPantalla(e.currentTarget)}
      className="group/f max-sm:flex-1 min-[1101px]:relative"
    >
      <summary
        className={cn(
          estilo,
          "cursor-pointer list-none gap-1.5 group-open/f:border-primary marker:hidden [&::-webkit-details-marker]:hidden"
        )}
      >
        {label}
        {activos && (
          <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-xs leading-none font-semibold text-primary-foreground">
            1
          </span>
        )}
        <ChevronDown aria-hidden className="size-4 group-open/f:rotate-180" />
      </summary>
      <div
        role="group"
        aria-label={label}
        className={cn(
          "absolute left-0 z-40 mt-2 flex max-h-[320px] max-w-full flex-col gap-3 overflow-y-auto rounded-lg bg-popover p-3 text-popover-foreground shadow-md ring-1 ring-foreground/10 min-[1101px]:top-full min-[1101px]:max-w-none",
          ancho
        )}
      >
        {children}
      </div>
    </details>
  )
}

/** Una sola elección en forma de botones. */
export function Opciones({
  name,
  valor,
  opciones,
  onChange,
  enColumna,
}: {
  name: string
  valor: string
  opciones: [string, string][]
  onChange: (v: string) => void
  enColumna?: boolean
}) {
  return (
    <div className={cn("flex gap-1.5", enColumna ? "flex-col" : "flex-wrap")}>
      {opciones.map(([v, l]) => (
        <label
          key={v}
          className="flex min-h-8 min-w-10 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-border px-3 text-sm font-semibold hover:border-input has-checked:border-primary has-checked:bg-primary has-checked:text-primary-foreground has-focus-visible:outline-3 has-focus-visible:outline-ring"
        >
          <input
            type="radio"
            name={name}
            checked={valor === v}
            onChange={() => onChange(v)}
            className="sr-only"
          />
          {l}
        </label>
      ))}
    </div>
  )
}

export const cualquiera = (
  texto: string,
  lista: readonly string[]
): [string, string][] => [
  ["", texto],
  ...lista.map((x): [string, string] => [x, x]),
]

export function BarraFiltros({
  filtros,
  asesores,
  contar,
  onAplicar,
}: {
  filtros: Filtros
  /** [id, nombre] */
  asesores: [string, string][]
  contar: (f: Filtros) => number
  onAplicar: (f: Filtros) => void
}) {
  /* Lo elegido en los menús no se aplica hasta pulsar «Ver N». */
  const [borrador, setBorrador] = useState(filtros)
  const [antes, setAntes] = useState(filtros)
  /* En el celular los filtros van guardados tras un botón para no ocupar la pantalla. */
  const [abierto, setAbierto] = useState(false)
  const puestos = [
    filtros.negocio,
    filtros.ciudad,
    filtros.tipo,
    filtros.disponibilidad,
    filtros.desde || filtros.hasta,
    filtros.alcobas,
    filtros.asesor,
  ].filter(Boolean).length
  if (antes !== filtros) {
    setAntes(filtros)
    setBorrador((b) =>
      antes.texto !== filtros.texto ? { ...b, texto: filtros.texto } : filtros
    )
  }
  const cambia = (c: Partial<Filtros>) => setBorrador((b) => ({ ...b, ...c }))
  const limites = escala(borrador.negocio)
  const rango = [
    Number(borrador.desde) || limites.min,
    Number(borrador.hasta) || limites.max,
  ]

  return (
    <form
      role="search"
      aria-label="Filtrar inmuebles"
      onSubmit={(e) => {
        e.preventDefault()
        e.currentTarget
          .querySelectorAll("details[open]")
          .forEach((d) => d.removeAttribute("open"))
        setAbierto(false)
        onAplicar(borrador)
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
          aria-label="Buscar por título, dirección o código"
          placeholder="Título, dirección o código"
          className="h-9 pl-9"
          value={filtros.texto}
          onChange={(e) => onAplicar({ ...filtros, texto: e.target.value })}
        />
      </div>

      <Button
        type="button"
        variant="outline"
        size="lg"
        className="sm:hidden"
        aria-expanded={abierto}
        aria-controls="mas-filtros"
        onClick={() => setAbierto((v) => !v)}
      >
        <SlidersHorizontal aria-hidden />
        Filtros{puestos > 0 && ` (${puestos})`}
      </Button>

      <div
        id="mas-filtros"
        className={cn(
          "flex w-full flex-wrap items-center gap-2 sm:contents",
          !abierto && "max-sm:hidden"
        )}
      >
        <div
          role="group"
          aria-label="Negocio"
          className="flex h-9 gap-0.5 rounded-lg border border-border p-0.5 max-sm:w-full"
        >
          {(
            [
              ["", "Todos"],
              ["En venta", "Venta"],
              ["En arriendo", "Arriendo"],
            ] as const
          ).map(([valor, nombre]) => (
            <button
              key={nombre}
              type="button"
              aria-pressed={filtros.negocio === valor}
              /* El rango de precio de un negocio no sirve para el otro. */
              onClick={() =>
                onAplicar({ ...filtros, negocio: valor, desde: "", hasta: "" })
              }
              className="flex-1 cursor-pointer rounded-md px-3 text-sm font-semibold hover:bg-accent aria-pressed:bg-primary aria-pressed:text-primary-foreground"
            >
              {nombre}
            </button>
          ))}
        </div>

        <Desplegable label="Ciudad" activos={!!borrador.ciudad}>
          <Opciones
            name="ciudad"
            enColumna
            valor={borrador.ciudad}
            onChange={(ciudad) => cambia({ ciudad })}
            opciones={cualquiera("Cualquiera", CIUDADES)}
          />
        </Desplegable>

        <Desplegable label="Tipo" activos={!!borrador.tipo}>
          <Opciones
            name="tipo"
            enColumna
            valor={borrador.tipo}
            onChange={(tipo) => cambia({ tipo })}
            opciones={cualquiera("Cualquiera", TIPOS_INMUEBLE)}
          />
        </Desplegable>

        <Desplegable label="Disponibilidad" activos={!!borrador.disponibilidad}>
          <Opciones
            name="disponibilidad"
            enColumna
            valor={borrador.disponibilidad}
            onChange={(disponibilidad) => cambia({ disponibilidad })}
            opciones={cualquiera("Cualquiera", DISPONIBILIDADES)}
          />
        </Desplegable>

        <Desplegable
          label="Precio"
          activos={!!(borrador.desde || borrador.hasta)}
        >
          <p className="flex flex-col text-sm font-semibold">
            <span>Mínimo: {pesos(rango[0])}</span>
            <span>Máximo: {pesos(rango[1])}</span>
          </p>
          <Slider
            {...limites}
            value={rango}
            aria-label="Precio"
            onValueChange={(v) => {
              const [a, b] = v as number[]
              cambia({
                desde: a > limites.min ? String(a) : "",
                hasta: b < limites.max ? String(b) : "",
              })
            }}
          />
        </Desplegable>

        <Desplegable label="Alcobas" activos={!!borrador.alcobas}>
          <Opciones
            name="alcobas"
            valor={borrador.alcobas}
            onChange={(alcobas) => cambia({ alcobas })}
            opciones={[
              ["", "Todas"],
              ["1", "1+"],
              ["2", "2+"],
              ["3", "3+"],
              ["4", "4+"],
            ]}
          />
        </Desplegable>

        <Desplegable label="Asesor" activos={!!borrador.asesor}>
          <Opciones
            name="asesor"
            enColumna
            valor={borrador.asesor}
            onChange={(asesor) => cambia({ asesor })}
            opciones={[["", "Todos"], ...asesores]}
          />
        </Desplegable>

        <Button type="submit" size="lg">
          Ver {contar(borrador)}
        </Button>
      </div>
    </form>
  )
}

/** Filtros aplicados, cada uno con su botón para quitarlo. */
export function FiltrosActivos({
  filtros: f,
  asesores,
  onAplicar,
}: {
  filtros: Filtros
  asesores: [string, string][]
  onAplicar: (f: Filtros) => void
}) {
  const chips: [string, Partial<Filtros>][] = []
  if (f.ciudad) chips.push([f.ciudad, { ciudad: "" }])
  if (f.tipo) chips.push([f.tipo, { tipo: "" }])
  if (f.disponibilidad) chips.push([f.disponibilidad, { disponibilidad: "" }])
  if (f.desde) chips.push([`Desde ${pesos(Number(f.desde))}`, { desde: "" }])
  if (f.hasta) chips.push([`Hasta ${pesos(Number(f.hasta))}`, { hasta: "" }])
  if (f.alcobas) chips.push([`${f.alcobas}+ alcobas`, { alcobas: "" }])
  if (f.asesor)
    chips.push([
      asesores.find(([id]) => id === f.asesor)?.[1] ?? "Asesor",
      { asesor: "" },
    ])
  if (!chips.length) return null

  return (
    <div
      aria-label="Filtros activos"
      className="flex flex-wrap items-center gap-2"
    >
      {chips.map(([texto, cambio]) => (
        <button
          key={texto}
          type="button"
          aria-label={`Quitar filtro ${texto}`}
          onClick={() => onAplicar({ ...f, ...cambio })}
          className="inline-flex min-h-7 cursor-pointer items-center gap-1.5 rounded-4xl bg-accent px-3 text-xs font-semibold text-foreground hover:bg-muted"
        >
          {texto}
          <X aria-hidden className="size-3.5" />
        </button>
      ))}
      <button
        type="button"
        onClick={() => onAplicar(SIN_FILTROS)}
        className="cursor-pointer text-sm font-semibold underline underline-offset-4"
      >
        Limpiar filtros
      </button>
    </div>
  )
}

export function Ordenar({
  valor,
  opciones,
  onChange,
}: {
  valor: string
  opciones: string[]
  onChange: (v: string) => void
}) {
  return (
    <details data-autoclose className="group/o relative @max-[520px]:w-full">
      <summary
        className={cn(
          buttonVariants({ variant: "outline", size: "sm" }),
          "cursor-pointer list-none gap-1.5 group-open/o:border-primary marker:hidden @max-[520px]:w-full @max-[520px]:justify-between [&::-webkit-details-marker]:hidden"
        )}
      >
        Ordenar: {valor}
        <ChevronDown aria-hidden className="size-4" />
      </summary>
      <div
        role="group"
        aria-label="Ordenar por"
        className="absolute top-full right-0 z-40 mt-2 flex min-w-56 flex-col gap-0.5 rounded-lg bg-popover p-1 text-popover-foreground shadow-md ring-1 ring-foreground/10 @max-[520px]:left-0"
      >
        {opciones.map((o) => (
          <button
            key={o}
            type="button"
            aria-current={o === valor ? "true" : undefined}
            onClick={(e) => {
              e.currentTarget.closest("details")?.removeAttribute("open")
              onChange(o)
            }}
            className={cn(
              "flex min-h-8 cursor-pointer items-center justify-between gap-3 rounded-md px-2 text-left text-sm hover:bg-accent",
              o === valor && "bg-accent font-bold"
            )}
          >
            {o}
            {o === valor && (
              <Check aria-hidden className="size-4" strokeWidth={3} />
            )}
          </button>
        ))}
      </div>
    </details>
  )
}
