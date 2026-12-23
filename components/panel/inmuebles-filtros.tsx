"use client"

/* Barra de filtros de Usados y de Proyectos, la misma del sitio web y de la plataforma del cliente:
   botones con menú y contador, «Ver N» para aplicar y etiquetas de los filtros activos. */
import { Check, ChevronDown, Search, SlidersHorizontal, X } from "lucide-react"
import Link from "next/link"
import { useState } from "react"

import { Button, buttonVariants } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Slider } from "@/components/ui/slider"
import { ciudadesActivas, configuracion } from "@/lib/configuracion"
import {
  CARACTERISTICAS,
  DISPONIBILIDADES,
  pesos,
  TIPOS_INMUEBLE,
} from "@/lib/inmuebles"
import { AMENIDADES, ETAPAS_PROYECTO } from "@/lib/proyectos"
import { cn } from "@/lib/utils"

/** Lo que comparten Usados y Proyectos; cada sección usa los suyos. */
export type Filtros = {
  texto: string
  ciudad: string
  tipo: string
  etapa: string
  disponibilidad: string
  asesor: string
  constructora: string
  /** Año de entrega. */
  entrega: string
  /** Precio en pesos. */
  desde: number
  hasta: number
  hab: string
  banos: string
  /** Área en m². */
  areaDesde: number
  areaHasta: number
  car: string[]
}

export const PRECIO = { min: 0, max: 2_000_000_000, step: 10_000_000 }
export const AREA = { min: 20, max: 500, step: 5 }

export const SIN_FILTROS: Filtros = {
  texto: "",
  ciudad: "",
  tipo: "",
  etapa: "",
  disponibilidad: "",
  asesor: "",
  constructora: "",
  entrega: "",
  desde: PRECIO.min,
  hasta: PRECIO.max,
  hab: "",
  banos: "",
  areaDesde: AREA.min,
  areaHasta: AREA.max,
  car: [],
}

export type OpcionesFiltros =
  | {
      proyectos?: false
      /** [id, nombre] */
      asesores: [string, string][]
    }
  | { proyectos: true; constructoras: string[]; entregas: string[] }

/** Compara sin tildes, mayúsculas ni espacios. */
export const normal = (s: string) =>
  s
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(/\s+/g, "")
    .toLowerCase()

/** «3» es exactamente tres; «4+» es cuatro o más. */
export const cuenta = (valor: number, filtro: string) =>
  !filtro ||
  (filtro.endsWith("+") ? valor >= parseInt(filtro) : valor === Number(filtro))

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
  activos = 0,
  boton: estilo = boton,
  ancho = "w-72",
  children,
}: {
  label: string
  /** Cuántas opciones hay puestas. */
  activos?: number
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
        {activos > 0 && (
          <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-xs leading-none font-semibold text-primary-foreground">
            {activos}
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

function Rango({
  nombre,
  limites,
  valor,
  formato,
  onChange,
}: {
  nombre: string
  limites: { min: number; max: number; step: number }
  valor: [number, number]
  formato: (n: number) => string
  onChange: (v: [number, number]) => void
}) {
  return (
    <>
      <p className="flex flex-col text-sm font-semibold">
        <span>Mínimo: {formato(valor[0])}</span>
        <span>Máximo: {formato(valor[1])}</span>
      </p>
      <Slider
        {...limites}
        value={valor}
        aria-label={nombre}
        onValueChange={(v) => onChange(v as [number, number])}
      />
    </>
  )
}

const conPrecio = (f: Filtros) => f.desde > PRECIO.min || f.hasta < PRECIO.max
const conArea = (f: Filtros) => f.areaDesde > AREA.min || f.areaHasta < AREA.max

export function BarraFiltros({
  filtros,
  opciones,
  contar,
  onAplicar,
  children,
}: {
  filtros: Filtros
  opciones: OpcionesFiltros
  contar: (f: Filtros) => number
  onAplicar: (f: Filtros) => void
  /** Los botones de fichas o mapa, en pantallas angostas. */
  children?: React.ReactNode
}) {
  const ciudades = ciudadesActivas(configuracion.useValor())
  /* Lo elegido en los menús no se aplica hasta pulsar «Ver N». */
  const [borrador, setBorrador] = useState(filtros)
  const [antes, setAntes] = useState(filtros)
  /* En el celular los filtros van guardados tras un botón para no ocupar la pantalla. */
  const [abierto, setAbierto] = useState(false)
  if (antes !== filtros) {
    setAntes(filtros)
    setBorrador((b) =>
      antes.texto !== filtros.texto ? { ...b, texto: filtros.texto } : filtros
    )
  }
  const { proyectos } = opciones
  const puestos =
    [
      filtros.ciudad,
      filtros.tipo,
      filtros.etapa,
      filtros.disponibilidad,
      filtros.asesor,
      filtros.constructora,
      filtros.entrega,
      filtros.hab,
      filtros.banos,
      conPrecio(filtros),
      conArea(filtros),
    ].filter(Boolean).length + filtros.car.length
  const cambia = (c: Partial<Filtros>) => setBorrador((b) => ({ ...b, ...c }))

  /** Menú de una sola elección. */
  const menu = (
    campo:
      | "ciudad"
      | "tipo"
      | "etapa"
      | "disponibilidad"
      | "asesor"
      | "constructora"
      | "entrega"
      | "hab"
      | "banos",
    nombre: string,
    lista: [string, string][],
    enColumna = true
  ) => (
    <Desplegable label={nombre} activos={borrador[campo] ? 1 : 0}>
      <Opciones
        name={campo}
        enColumna={enColumna}
        valor={borrador[campo]}
        onChange={(v) => cambia({ [campo]: v })}
        opciones={lista}
      />
    </Desplegable>
  )
  const buscar = proyectos
    ? "Nombre, constructora o dirección"
    : "Título, dirección o código"

  return (
    <form
      role="search"
      aria-label={proyectos ? "Filtrar proyectos" : "Filtrar usados"}
      onSubmit={(e) => {
        e.preventDefault()
        e.currentTarget
          .querySelectorAll("details[open]")
          .forEach((d) => d.removeAttribute("open"))
        setAbierto(false)
        onAplicar(borrador)
      }}
      data-recorrido="filtros"
      className="relative flex flex-wrap items-center gap-2"
    >
      <div
        role="group"
        aria-label="Tipo de inventario"
        className="flex h-9 gap-0.5 rounded-lg border border-border p-0.5"
      >
        {(
          [
            ["Nuevos", "/proyectos", !!proyectos],
            ["Usados", "/inmuebles", !proyectos],
          ] as const
        ).map(([nombre, href, actual]) => (
          <Link
            key={nombre}
            href={href}
            aria-current={actual ? "true" : undefined}
            className="flex items-center rounded-md px-3 text-sm font-semibold hover:bg-accent aria-[current]:bg-primary aria-[current]:text-primary-foreground"
          >
            {nombre}
          </Link>
        ))}
      </div>

      {children}

      <div className="relative w-full sm:w-64">
        <Search
          aria-hidden
          className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
        />
        <Input
          type="search"
          aria-label={`Buscar por ${buscar.toLowerCase()}`}
          placeholder={proyectos ? "Nombre o constructora" : buscar}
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
        {menu("ciudad", "Ubicación", cualquiera("Cualquiera", ciudades))}
        {proyectos
          ? menu("etapa", "Etapa", cualquiera("Cualquiera", ETAPAS_PROYECTO))
          : menu("tipo", "Tipo", cualquiera("Cualquiera", TIPOS_INMUEBLE))}

        <Desplegable label="Precio" activos={conPrecio(borrador) ? 1 : 0}>
          <Rango
            nombre="Precio"
            limites={PRECIO}
            valor={[borrador.desde, borrador.hasta]}
            formato={pesos}
            onChange={([desde, hasta]) => cambia({ desde, hasta })}
          />
        </Desplegable>

        {menu(
          "hab",
          "Habitaciones",
          cualquiera(
            "Todas",
            proyectos ? ["1", "2", "3+"] : ["1", "2", "3", "4+"]
          ),
          false
        )}
        {!proyectos &&
          menu("banos", "Baños", cualquiera("Todos", ["1", "2", "3+"]), false)}

        <Desplegable label="Área" activos={conArea(borrador) ? 1 : 0}>
          <Rango
            nombre="Área"
            limites={AREA}
            valor={[borrador.areaDesde, borrador.areaHasta]}
            formato={(n) => `${n} m²`}
            onChange={([areaDesde, areaHasta]) =>
              cambia({ areaDesde, areaHasta })
            }
          />
        </Desplegable>

        {opciones.proyectos ? (
          <>
            {menu(
              "constructora",
              "Constructora",
              cualquiera("Todas", opciones.constructoras)
            )}
            {menu(
              "entrega",
              "Entrega",
              cualquiera("Cualquiera", opciones.entregas),
              false
            )}
          </>
        ) : (
          <>
            {menu(
              "disponibilidad",
              "Disponibilidad",
              cualquiera("Cualquiera", DISPONIBILIDADES)
            )}
            {menu("asesor", "Asesor", [["", "Todos"], ...opciones.asesores])}
          </>
        )}

        <Desplegable
          label={proyectos ? "Zonas comunes" : "Características"}
          activos={borrador.car.length}
          ancho="w-[440px]"
        >
          <div className="grid grid-cols-2 gap-x-3 gap-y-2">
            {(proyectos ? AMENIDADES : CARACTERISTICAS).map((c) => (
              <label
                key={c}
                className="flex cursor-pointer items-center gap-2 text-sm"
              >
                <Checkbox
                  checked={borrador.car.includes(c)}
                  onCheckedChange={(si) =>
                    cambia({
                      car: si
                        ? [...borrador.car, c]
                        : borrador.car.filter((x) => x !== c),
                    })
                  }
                />
                {c}
              </label>
            ))}
          </div>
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
  opciones,
  onAplicar,
}: {
  filtros: Filtros
  opciones: OpcionesFiltros
  onAplicar: (f: Filtros) => void
}) {
  const chips: [string, Partial<Filtros>][] = []
  if (f.ciudad) chips.push([f.ciudad, { ciudad: "" }])
  if (f.tipo) chips.push([f.tipo, { tipo: "" }])
  if (f.etapa) chips.push([f.etapa, { etapa: "" }])
  if (f.desde > PRECIO.min)
    chips.push([`Desde ${pesos(f.desde)}`, { desde: PRECIO.min }])
  if (f.hasta < PRECIO.max)
    chips.push([`Hasta ${pesos(f.hasta)}`, { hasta: PRECIO.max }])
  if (f.hab) chips.push([`${f.hab} hab.`, { hab: "" }])
  if (f.banos) chips.push([`${f.banos} baños`, { banos: "" }])
  if (f.areaDesde > AREA.min)
    chips.push([`Desde ${f.areaDesde} m²`, { areaDesde: AREA.min }])
  if (f.areaHasta < AREA.max)
    chips.push([`Hasta ${f.areaHasta} m²`, { areaHasta: AREA.max }])
  if (f.constructora) chips.push([f.constructora, { constructora: "" }])
  if (f.entrega) chips.push([`Entrega ${f.entrega}`, { entrega: "" }])
  if (f.disponibilidad) chips.push([f.disponibilidad, { disponibilidad: "" }])
  if (f.asesor && !opciones.proyectos)
    chips.push([
      opciones.asesores.find(([id]) => id === f.asesor)?.[1] ?? "Asesor",
      { asesor: "" },
    ])
  f.car.forEach((c) => chips.push([c, { car: f.car.filter((x) => x !== c) }]))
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
