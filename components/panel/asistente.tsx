"use client"

/* Piezas de los formularios por pasos, con la misma forma que en el portal de clientes. */
import {
  Check,
  FileText,
  Minus,
  Plus,
  ShieldCheck,
  Upload,
  X,
} from "lucide-react"
import Link from "next/link"
import { useEffect, useState } from "react"

import { Casilla, Etiqueta, MensajeError } from "@/components/panel/campo"
import { FotoInmueble } from "@/components/panel/foto-inmueble"
import { PageHead } from "@/components/panel/page-head"
import { Volver } from "@/components/panel/volver"
import { Badge } from "@/components/ui/badge"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Field, Input, Label, Select } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { leerFotoInmueble } from "@/lib/foto"
import { MAX_FOTOS, pesos, type Foto } from "@/lib/inmuebles"
import { cn } from "@/lib/utils"

export const TIPOS_DOCUMENTO = [
  "Cédula de ciudadanía",
  "Cédula de extranjería",
  "Pasaporte",
  "NIT",
]

export const rejilla = "grid gap-4 sm:grid-cols-2 lg:grid-cols-3"

export function Asistente({
  titulo,
  volver,
  pasos,
  paso,
  error,
  accion,
  editando,
  onPaso,
  onContinuar,
  lateral,
  children,
}: {
  titulo: string
  volver: string
  pasos: string[]
  paso: number
  error: string
  /** Texto del botón del último paso. */
  accion: string
  /** Al editar se salta a cualquier paso y se guarda desde cualquiera. */
  editando?: (() => void) | false
  onPaso: (n: number) => void
  onContinuar: () => void
  /** Tarjetas de apoyo, antes de «Lo que llevas». */
  lateral?: React.ReactNode
  children: React.ReactNode
}) {
  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [paso])

  const ultimo = paso === pasos.length - 1

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault()
        onContinuar()
      }}
      className="flex flex-col gap-5"
    >
      <Volver href={volver} />
      <PageHead
        title={titulo}
        subtitle={`Paso ${paso + 1} de ${pasos.length}`}
      />

      <Card className="px-7 pt-[22px] pb-[18px]">
        <ol aria-label="Pasos" className="flex">
          {pasos.map((p, k) => {
            const hecho = k < paso
            const actual = k === paso
            return (
              <li
                key={p}
                aria-current={actual ? "step" : undefined}
                className={cn(
                  "relative flex flex-1 flex-col items-center text-center text-muted-foreground",
                  hecho && "text-success",
                  actual && "text-primary",
                  k < pasos.length - 1 &&
                    "after:absolute after:top-[18px] after:right-[calc(-50%+24px)] after:left-[calc(50%+24px)] after:h-[3px] after:rounded-sm after:bg-border",
                  hecho && "after:bg-success"
                )}
              >
                <button
                  type="button"
                  disabled={!editando && k > paso}
                  onClick={() => onPaso(k)}
                  className="flex cursor-pointer flex-col items-center gap-1.5 disabled:cursor-default"
                >
                  <span
                    className={cn(
                      "relative z-10 flex size-[38px] items-center justify-center rounded-full border-[2.5px] border-border bg-background font-bold text-secondary",
                      hecho && "border-success bg-success text-background",
                      actual &&
                        "border-primary bg-primary text-primary-foreground shadow-[0_0_0_6px_rgb(26_28_30/0.12)]"
                    )}
                  >
                    {hecho ? (
                      <Check aria-hidden className="size-4" strokeWidth={3} />
                    ) : (
                      k + 1
                    )}
                  </span>
                  <b
                    className={cn(
                      "text-[14px] font-medium max-md:sr-only",
                      actual && "font-semibold"
                    )}
                  >
                    {p}
                  </b>
                </button>
              </li>
            )
          })}
        </ol>
      </Card>

      <div className="grid items-start gap-7 xl:grid-cols-[minmax(0,1fr)_320px]">
        <Card className="min-w-0 gap-[22px] p-6">
          {children}

          <MensajeError id="paso-error">{error}</MensajeError>

          <div className="flex flex-col-reverse gap-3 border-t border-border pt-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center">
              <Link
                href={volver}
                className={buttonVariants({ variant: "ghost" })}
              >
                Cancelar
              </Link>
              {paso > 0 && (
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => onPaso(paso - 1)}
                >
                  ← Atrás
                </Button>
              )}
            </div>
            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center">
              {editando && !ultimo && (
                <Button type="button" variant="outline" onClick={editando}>
                  Guardar cambios
                </Button>
              )}
              <Button type="submit">{ultimo ? accion : "Continuar"}</Button>
            </div>
          </div>
        </Card>

        <aside className="flex flex-col gap-5 xl:sticky xl:top-20">
          {lateral}
          <Card className="gap-3 p-6">
            <h3 className="text-[19px]">
              {editando ? "Secciones" : "Lo que llevas"}
            </h3>
            <ul className="flex flex-col">
              {pasos.map((p, k) => (
                <li
                  key={p}
                  className="flex items-center justify-between gap-3 border-t border-border py-3 first:border-t-0"
                >
                  {editando ? (
                    <button
                      type="button"
                      onClick={() => onPaso(k)}
                      className="cursor-pointer text-left underline underline-offset-4"
                    >
                      {p}
                    </button>
                  ) : (
                    p
                  )}
                  <span
                    className={cn(
                      "text-sm text-muted-foreground",
                      !editando && k < paso && "text-success"
                    )}
                  >
                    {k === paso
                      ? "En curso"
                      : editando
                        ? ""
                        : k < paso
                          ? "✓ Listo"
                          : "Pendiente"}
                  </span>
                </li>
              ))}
            </ul>
          </Card>
        </aside>
      </div>
    </form>
  )
}

/** Aviso con borde a la izquierda y escudo. */
export function Nota({
  titulo,
  children,
}: {
  titulo: string
  children: React.ReactNode
}) {
  return (
    <div
      role="note"
      className="flex items-start gap-3.5 rounded-xl border-l-[6px] border-primary bg-accent px-[18px] py-4"
    >
      <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
        <ShieldCheck aria-hidden className="size-5" />
      </span>
      <div className="flex flex-col gap-0.5 text-sm">
        <b>{titulo}</b>
        <span>{children}</span>
      </div>
    </div>
  )
}

export function VistaPrevia({
  titulo,
  detalle,
  foto,
  insignia,
}: {
  titulo: string
  detalle: string
  foto?: Foto
  insignia: string
}) {
  return (
    <Card className="gap-3 p-6">
      <div className="flex items-center gap-4">
        <FotoInmueble foto={foto} className="size-[84px] shrink-0 rounded-xl" />
        <div className="min-w-0">
          <h3 className="text-[19px]">{titulo}</h3>
          <span className="text-muted-foreground">{detalle}</span>
        </div>
      </div>
      <div>
        <Badge variant="secondary">{insignia}</Badge>
      </div>
    </Card>
  )
}

/** Título de un paso, o de una parte de él. */
export function Bloque({
  titulo,
  nota,
  children,
}: {
  titulo: string
  nota?: string
  children: React.ReactNode
}) {
  return (
    <section className="flex flex-col gap-[22px] border-t border-border pt-[22px] first:border-t-0 first:pt-0">
      <div className="flex flex-col gap-1">
        <h2 className="text-[26px] leading-tight">{titulo}</h2>
        {nota && <p className="text-muted-foreground">{nota}</p>}
      </div>
      {children}
    </section>
  )
}

/** Valor que se calcula solo. */
export function Calculado({
  label,
  valor,
  ayuda,
}: {
  label: string
  valor: string
  ayuda: string
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-sm font-semibold">{label}</span>
      <output className="flex h-9 items-center rounded-lg border border-border bg-muted px-3 font-semibold">
        {valor}
      </output>
      <span className="text-sm text-muted-foreground">{ayuda}</span>
    </div>
  )
}

export function Texto({
  id,
  label,
  value,
  onChange,
  ayuda,
  ...props
}: {
  id: string
  label: string
  value: string
  onChange: (v: string) => void
  ayuda?: string
} & Omit<React.ComponentProps<"input">, "onChange" | "value">) {
  return (
    <Field>
      <Label htmlFor={id}>
        <Etiqueta texto={label} />
      </Label>
      <Input
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        {...props}
      />
      {ayuda && <span className="text-sm text-muted-foreground">{ayuda}</span>}
    </Field>
  )
}

export function Dinero({
  id,
  label,
  value,
  onChange,
  ayuda,
}: {
  id: string
  label: string
  value: number
  onChange: (v: number) => void
  ayuda?: string
}) {
  return (
    <Texto
      id={id}
      label={label}
      inputMode="numeric"
      value={value ? pesos(value) : ""}
      placeholder="$ 0"
      ayuda={ayuda}
      onChange={(v) => onChange(Number(v.replace(/\D/g, "").slice(0, 12)))}
    />
  )
}

export function Lista({
  id,
  label,
  value,
  opciones,
  onChange,
}: {
  id: string
  label: string
  value: string | number
  opciones: readonly (string | number)[]
  onChange: (v: string) => void
}) {
  return (
    <Field>
      <Label htmlFor={id}>
        <Etiqueta texto={label} />
      </Label>
      <Select id={id} value={value} onChange={(e) => onChange(e.target.value)}>
        {opciones.map((o) => (
          <option key={o}>{o}</option>
        ))}
      </Select>
    </Field>
  )
}

export function Segmentado<T extends string>({
  label,
  value,
  opciones,
  onChange,
}: {
  label: string
  value: T
  opciones: readonly T[]
  onChange: (v: T) => void
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-sm font-semibold">{label}</span>
      <div
        role="radiogroup"
        aria-label={label}
        className="inline-flex max-w-full flex-wrap self-start rounded-[10px] border border-border bg-background p-1"
      >
        {opciones.map((o) => (
          <button
            key={o}
            type="button"
            role="radio"
            aria-checked={value === o}
            onClick={() => onChange(o)}
            className={cn(
              "cursor-pointer rounded-[7px] px-[18px] py-1.5 text-sm font-semibold text-muted-foreground hover:bg-accent hover:text-primary",
              value === o &&
                "bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground"
            )}
          >
            {o}
          </button>
        ))}
      </div>
    </div>
  )
}

export function Contador({
  label,
  value,
  onChange,
  min = 0,
  max = 20,
}: {
  label: string
  value: number
  onChange: (n: number) => void
  min?: number
  max?: number
}) {
  const boton =
    "flex h-full w-10 cursor-pointer items-center justify-center bg-muted hover:bg-accent"
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-sm font-semibold">{label}</span>
      <div
        role="group"
        aria-label={label}
        className="flex h-9 items-center overflow-hidden rounded-lg border border-input bg-background"
      >
        <button
          type="button"
          aria-label={`Menos ${label.toLowerCase()}`}
          onClick={() => onChange(Math.max(min, value - 1))}
          className={boton}
        >
          <Minus aria-hidden className="size-4" />
        </button>
        <b aria-live="polite" className="flex-1 text-center">
          {value}
        </b>
        <button
          type="button"
          aria-label={`Más ${label.toLowerCase()}`}
          onClick={() => onChange(Math.min(max, value + 1))}
          className={boton}
        >
          <Plus aria-hidden className="size-4" />
        </button>
      </div>
    </div>
  )
}

export function Casillas({
  titulo,
  opciones,
  marcadas,
  onChange,
}: {
  titulo: string
  opciones: readonly string[]
  marcadas: string[]
  onChange: (v: string[]) => void
}) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-2 text-sm font-semibold">
        <Etiqueta texto={titulo} />
      </legend>
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {opciones.map((o) => (
          <Casilla
            key={o}
            label={o}
            checked={marcadas.includes(o)}
            onChange={(si) =>
              onChange(si ? [...marcadas, o] : marcadas.filter((x) => x !== o))
            }
          />
        ))}
      </div>
    </fieldset>
  )
}

export function Parrafo({
  id,
  label,
  value,
  onChange,
  ayuda,
}: {
  id: string
  label: string
  value: string
  onChange: (v: string) => void
  ayuda?: string
}) {
  return (
    <Field>
      <Label htmlFor={id}>
        <Etiqueta texto={label} />
      </Label>
      <Textarea
        id={id}
        rows={4}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      {ayuda && <span className="text-sm text-muted-foreground">{ayuda}</span>}
    </Field>
  )
}

/** Sin servidor: de cada documento se guarda solo que llegó. */
export function Documentos({
  lista,
  subidos,
  onSubir,
}: {
  /** [nombre, ayuda] */
  lista: readonly (readonly [string, string])[]
  subidos: string[]
  onSubir: (nombre: string) => void
}) {
  return (
    <ul className="flex flex-col">
      {lista.map(([nombre, ayuda]) => {
        const subido = subidos.includes(nombre)
        return (
          <li
            key={nombre}
            className="flex flex-wrap items-center gap-4 border-t border-border py-4 first:border-t-0"
          >
            <span
              className={cn(
                "flex size-11 shrink-0 items-center justify-center rounded-full bg-accent",
                subido && "bg-success text-background"
              )}
            >
              {subido ? (
                <Check
                  aria-label="Recibido"
                  className="size-5"
                  strokeWidth={3}
                />
              ) : (
                <FileText aria-hidden className="size-5" />
              )}
            </span>
            <span className="flex min-w-0 flex-1 basis-56 flex-col gap-0.5">
              <b>{nombre}</b>
              <span className="text-sm text-muted-foreground">{ayuda}</span>
            </span>
            <label
              className={buttonVariants({
                variant: "outline",
                className: "cursor-pointer",
              })}
            >
              {subido ? "Cambiar" : "Subir"}
              <input
                type="file"
                accept=".pdf,image/jpeg,image/png"
                className="sr-only"
                aria-label={`${subido ? "Cambiar" : "Subir"} ${nombre}`}
                onChange={(e) => e.target.files?.[0] && onSubir(nombre)}
              />
            </label>
          </li>
        )
      })}
    </ul>
  )
}

export function SubirFotos({
  fotos,
  onChange,
  titulo = "Fotografías (opcional)",
  vacio = "Puedes crear sin fotos y subirlas después.",
}: {
  fotos: Foto[]
  onChange: (f: Foto[]) => void
  titulo?: string
  /** Lo que se lee mientras no hay ninguna. */
  vacio?: string
}) {
  const [leyendo, setLeyendo] = useState(false)
  const [fallos, setFallos] = useState("")

  async function subir(archivos: File[]) {
    if (!archivos.length || leyendo) return
    setLeyendo(true)
    const nuevas: Foto[] = []
    let mal = ""
    for (const a of archivos.slice(0, MAX_FOTOS - fotos.length)) {
      const { src, revisar, error } = await leerFotoInmueble(a)
      if (src) nuevas.push({ id: crypto.randomUUID(), src, revisar })
      if (error) mal = error
    }
    onChange([...fotos, ...nuevas])
    setFallos(mal)
    setLeyendo(false)
  }

  return (
    <div className="flex flex-col gap-3">
      <span className="text-sm font-semibold">
        <Etiqueta texto={titulo} />
      </span>
      {fotos.length > 0 && (
        <ul className="flex flex-wrap gap-3">
          {fotos.map((f, n) => (
            <li key={f.id} className="relative">
              <FotoInmueble foto={f} className="h-24 w-32 rounded-lg" />
              {n === 0 && (
                <Badge variant="secondary" className="absolute bottom-1 left-1">
                  Portada
                </Badge>
              )}
              <Button
                type="button"
                variant="outline"
                size="icon-sm"
                className="absolute top-1 right-1"
                aria-label={`Quitar la foto ${n + 1}`}
                onClick={() => onChange(fotos.filter((x) => x.id !== f.id))}
              >
                <X aria-hidden />
              </Button>
            </li>
          ))}
        </ul>
      )}
      <div
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault()
          subir(Array.from(e.dataTransfer.files))
        }}
        className="flex flex-col items-center gap-2 rounded-xl border-2 border-dashed border-input bg-muted/40 px-4 py-8 text-center"
      >
        <span className="flex size-12 items-center justify-center rounded-full bg-accent">
          <Upload aria-hidden />
        </span>
        <b>Arrastra las fotos aquí</b>
        <span className="text-sm text-muted-foreground">
          JPG o PNG, hasta 10 MB cada una.
        </span>
        <label
          className={buttonVariants({
            variant: "outline",
            className: "cursor-pointer",
          })}
        >
          {leyendo ? "Cargando…" : "Elegir fotos"}
          <input
            type="file"
            accept="image/jpeg,image/png"
            multiple
            className="sr-only"
            aria-label="Elegir fotos"
            onChange={(e) => {
              subir(Array.from(e.target.files ?? []))
              e.target.value = ""
            }}
          />
        </label>
      </div>
      <p aria-live="polite" className="text-sm text-muted-foreground">
        {fotos.length ? "La primera es la portada." : vacio}
      </p>
      <MensajeError id="fotos-error">{fallos}</MensajeError>
    </div>
  )
}

export function Resumen({
  titulo,
  paso,
  onEditar,
  datos,
}: {
  titulo: string
  paso: number
  onEditar: (n: number) => void
  datos: [string, string][]
}) {
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-border px-5 py-[18px]">
      <div className="flex items-center justify-between gap-3">
        <b className="text-lg">{titulo}</b>
        <button
          type="button"
          onClick={() => onEditar(paso)}
          className="cursor-pointer font-semibold underline underline-offset-4"
        >
          Editar
        </button>
      </div>
      <dl className="grid gap-x-5 gap-y-3 text-sm sm:grid-cols-3">
        {datos.map(([k, v]) => (
          <div key={k}>
            <dt className="text-muted-foreground">{k}</dt>
            <dd className="font-semibold">{v || "—"}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}
