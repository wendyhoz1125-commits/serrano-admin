"use client"

import * as React from "react"
import { useEffect, useRef, useState } from "react"
import { ChevronDown } from "lucide-react"

import {
  Select as ShadSelect,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { cn } from "@/lib/utils"

const fieldBase =
  "h-8 w-full rounded-lg border border-input bg-background px-2.5 text-base text-foreground md:text-sm placeholder:text-muted-foreground transition-[color,border-color,box-shadow] duration-150 outline-none hover:border-primary focus:border-ring focus:ring-3 focus:ring-ring/50 disabled:cursor-not-allowed disabled:bg-muted disabled:text-secondary aria-invalid:border-destructive"

/* El de archivo: el Input de shadcn, con su botón a la vista (estilo outline). */
const archivo =
  "h-10 cursor-pointer p-1 text-muted-foreground file:mr-3 file:inline-flex file:h-full file:cursor-pointer file:items-center file:rounded-md file:border file:border-solid file:border-border file:bg-background file:px-3 file:text-sm file:font-semibold file:text-foreground file:shadow-xs hover:file:bg-muted"

function Input({ className, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      data-slot="input"
      className={cn(fieldBase, props.type === "file" && archivo, className)}
      {...props}
    />
  )
}

/** Opciones de un <select>: se leen de los <option> hijos (también dentro de fragmentos o listas). */
function leerOpciones(children: React.ReactNode): { value: string; label: string }[] {
  const out: { value: string; label: string }[] = []
  React.Children.forEach(children, (c) => {
    if (!React.isValidElement(c)) return
    const el = c as React.ReactElement<{ value?: unknown; children?: React.ReactNode }>
    if (el.type === "option") {
      const label = React.Children.toArray(el.props.children).join("")
      out.push({ value: String(el.props.value ?? label), label })
    } else if (el.props.children) {
      out.push(...leerOpciones(el.props.children))
    }
  })
  return out
}

/** Selector con el menú desplegable de shadcn. Se usa igual que un <select> con <option>. */
function Select({
  className,
  children,
  value,
  defaultValue,
  onChange,
  id,
  name,
  disabled,
  required,
  ...props
}: React.ComponentProps<"select">) {
  const items = leerOpciones(children)
  return (
    <ShadSelect
      items={items}
      value={value === undefined ? undefined : String(value)}
      defaultValue={
        defaultValue === undefined ? (value === undefined ? items[0]?.value : undefined) : String(defaultValue)
      }
      onValueChange={(v) =>
        onChange?.({
          target: { value: v, name },
          currentTarget: { value: v, name },
        } as unknown as React.ChangeEvent<HTMLSelectElement>)
      }
      name={name}
      disabled={disabled}
      required={required}
    >
      <SelectTrigger
        id={id}
        data-slot="select"
        aria-invalid={props["aria-invalid"]}
        aria-describedby={props["aria-describedby"]}
        aria-label={props["aria-label"]}
        className={cn("h-8 w-full text-base md:text-sm", className)}
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent alignItemWithTrigger={false}>
        {items.map((o) => (
          <SelectItem key={o.value} value={o.value}>
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </ShadSelect>
  )
}

/** El mismo selector, para elegir varias opciones: la lista sigue abierta al marcar. */
function SelectVarios({
  id,
  valores,
  opciones,
  vacio,
  onChange,
}: {
  id: string
  valores: string[]
  /** [valor, nombre, cuántos hay] */
  opciones: [valor: string, nombre: string, cuantos: number][]
  /** Lo que dice cuando no hay nada elegido. */
  vacio: string
  onChange: (valores: string[]) => void
}) {
  return (
    <ShadSelect multiple value={valores} onValueChange={onChange}>
      <SelectTrigger id={id} data-slot="select" className="h-8 w-full text-base md:text-sm">
        <SelectValue>
          <span className="truncate">
            {opciones
              .filter(([valor]) => valores.includes(valor))
              .map(([, nombre]) => nombre)
              .join(", ") || vacio}
          </span>
        </SelectValue>
      </SelectTrigger>
      <SelectContent alignItemWithTrigger={false}>
        {opciones.map(([valor, nombre, cuantos]) => (
          <SelectItem key={valor} value={valor}>
            {nombre} ({cuantos})
          </SelectItem>
        ))}
      </SelectContent>
    </ShadSelect>
  )
}

const indicativos = [
  ["+57", "Colombia", "co"],
  ["+1", "Estados Unidos y Canadá", "us"],
  ["+34", "España", "es"],
  ["+52", "México", "mx"],
  ["+58", "Venezuela", "ve"],
  ["+593", "Ecuador", "ec"],
  ["+51", "Perú", "pe"],
  ["+507", "Panamá", "pa"],
  ["+56", "Chile", "cl"],
  ["+54", "Argentina", "ar"],
] as const

function Bandera({ iso }: { iso: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`https://flagcdn.com/w40/${iso}.png`}
      alt=""
      width={24}
      height={18}
      className="h-[18px] w-6 shrink-0 rounded-[2px] border border-border object-cover"
    />
  )
}

/** Celular: indicativo del país (bandera + nombre en la lista, solo la bandera al elegir) + número. */
function PhoneInput({
  className,
  codigo: codigoInicial = "+57",
  onCodigoChange,
  ...props
}: React.ComponentProps<"input"> & {
  codigo?: string
  onCodigoChange?: (c: string) => void
}) {
  const [codigo, setCodigo] = useState(codigoInicial)
  const [abierto, setAbierto] = useState(false)
  const caja = useRef<HTMLDivElement>(null)
  const actual = indicativos.find(([c]) => c === codigo) ?? indicativos[0]

  useEffect(() => {
    if (!abierto) return
    const fuera = (e: MouseEvent) => {
      if (!caja.current?.contains(e.target as Node)) setAbierto(false)
    }
    const tecla = (e: KeyboardEvent) => e.key === "Escape" && setAbierto(false)
    document.addEventListener("mousedown", fuera)
    document.addEventListener("keydown", tecla)
    return () => {
      document.removeEventListener("mousedown", fuera)
      document.removeEventListener("keydown", tecla)
    }
  }, [abierto])

  return (
    <div className={cn("flex gap-2", className)}>
      <div ref={caja} className="relative shrink-0">
        {props.name && (
          <input type="hidden" name={`${props.name}-indicativo`} value={codigo} />
        )}
        <button
          type="button"
          aria-label={`Indicativo del país: ${actual[1]} ${actual[0]}`}
          aria-haspopup="listbox"
          aria-expanded={abierto}
          onClick={() => setAbierto((v) => !v)}
          className={cn(fieldBase, "flex w-[108px] cursor-pointer items-center gap-2 px-2.5")}
        >
          <Bandera iso={actual[2]} />
          <span className="text-sm">{actual[0]}</span>
          <ChevronDown aria-hidden className="ml-auto size-4" />
        </button>
        {abierto && (
          <ul
            role="listbox"
            aria-label="Indicativo del país"
            className="absolute top-full left-0 z-50 mt-1 max-h-64 w-64 overflow-auto rounded-lg bg-popover p-1 text-popover-foreground shadow-md ring-1 ring-foreground/10"
          >
            {indicativos.map(([c, pais, iso]) => (
              <li key={c} role="option" aria-selected={c === codigo}>
                <button
                  type="button"
                  onClick={() => {
                    setCodigo(c)
                    onCodigoChange?.(c)
                    setAbierto(false)
                  }}
                  className={cn(
                    "flex w-full cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm hover:bg-accent",
                    c === codigo && "bg-accent"
                  )}
                >
                  <Bandera iso={iso} />
                  <span className="flex-1">{pais}</span>
                  <span className="text-muted-foreground">{c}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      <input
        data-slot="input"
        type="tel"
        autoComplete="tel-national"
        placeholder="300 000 0000"
        className={cn(fieldBase, "min-w-0 flex-1")}
        {...props}
      />
    </div>
  )
}

function Label({ className, ...props }: React.ComponentProps<"label">) {
  return (
    <label
      data-slot="label"
      className={cn("text-sm leading-snug font-medium whitespace-nowrap text-foreground", className)}
      {...props}
    />
  )
}

function Field({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="field"
      className={cn("flex flex-col gap-1", className)}
      {...props}
    />
  )
}

export { Input, PhoneInput, Select, SelectVarios, Label, Field }
