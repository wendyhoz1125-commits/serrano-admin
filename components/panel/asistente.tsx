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
import {
  AvisoErrores,
  ErroresDeCampos,
  useErrorCampo,
  type ErroresCampos,
} from "@/components/panel/errores"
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

export const rejilla = "grid gap-x-4 gap-y-3.5 sm:grid-cols-2 lg:grid-cols-3"

export function Asistente({
  titulo,
  volver,
  pasos,
  paso,
  error,
  errores,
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
  /** Lo que falló al guardar. */
  error: string
  /** Campos por corregir del paso. */
  errores: ErroresCampos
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
    <ErroresDeCampos value={errores}>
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

        <Card className="px-5 py-3">
          <ol aria-label="Pasos" className="flex items-center gap-3">
            {pasos.map((p, k) => {
              const hecho = k < paso
              const actual = k === paso
              return (
                <li
                  key={p}
                  aria-current={actual ? "step" : undefined}
                  className={cn(
                    "flex items-center gap-2 text-sm text-muted-foreground",
                    hecho && "text-success",
                    actual && "font-medium text-foreground",
                    k < pasos.length - 1 &&
                      "flex-1 after:h-px after:min-w-3 after:flex-1 after:bg-border",
                    hecho && "after:bg-success"
                  )}
                >
                  <button
                    type="button"
                    disabled={!editando && k > paso}
                    onClick={() => onPaso(k)}
                    className="flex cursor-pointer items-center gap-2 disabled:cursor-default"
                  >
                    <span
                      className={cn(
                        "flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-medium ring-1 ring-input",
                        hecho && "bg-success text-background ring-success",
                        actual &&
                          "bg-primary text-primary-foreground ring-primary"
                      )}
                    >
                      {hecho ? (
                        <Check
                          aria-hidden
                          className="size-3.5"
                          strokeWidth={2.5}
                        />
                      ) : (
                        k + 1
                      )}
                    </span>
                    <span className={cn(!actual && "max-md:sr-only")}>{p}</span>
                  </button>
                </li>
              )
            })}
          </ol>
        </Card>

        <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_300px]">
          <Card className="min-w-0 gap-5 p-5 sm:p-5">
            {children}

            <AvisoErrores errores={errores} />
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

          <aside className="flex flex-col gap-4 xl:sticky xl:top-20">
            {lateral}
            <Card className="gap-3 p-4">
              <h3 className="text-lg">
                {editando ? "Secciones" : "Lo que llevas"}
              </h3>
              <ul className="flex flex-col">
                {pasos.map((p, k) => (
                  <li
                    key={p}
                    className="flex items-center justify-between gap-3 border-t border-border py-2 first:border-t-0"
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
    </ErroresDeCampos>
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
      className="flex items-start gap-3 rounded-lg border-l-4 border-primary bg-accent px-4 py-3"
    >
      <ShieldCheck aria-hidden className="mt-0.5 size-4 shrink-0" />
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
    <Card className="gap-3 p-4">
      <div className="flex items-center gap-4">
        <FotoInmueble foto={foto} className="size-16 shrink-0 rounded-xl" />
        <div className="min-w-0">
          <h3 className="text-lg">{titulo}</h3>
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
    <section className="flex flex-col gap-4 border-t border-border pt-5 first:border-t-0 first:pt-0">
      <div className="flex flex-col gap-1">
        <h2 className="text-2xl leading-tight">{titulo}</h2>
        {nota && <p className="text-muted-foreground">{nota}</p>}
      </div>
      {children}
    </section>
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
  const error = useErrorCampo(id)
  return (
    <Field {...error.caja}>
      <Label htmlFor={id}>
        <Etiqueta texto={label} />
      </Label>
      <Input
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        {...error.control}
        {...props}
      />
      {ayuda && <span className="text-sm text-muted-foreground">{ayuda}</span>}
      {error.texto}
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
  const error = useErrorCampo(id)
  return (
    <Field {...error.caja}>
      <Label htmlFor={id}>
        <Etiqueta texto={label} />
      </Label>
      <Select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        {...error.control}
      >
        {opciones.map((o) => (
          <option key={o}>{o}</option>
        ))}
      </Select>
      {error.texto}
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
    <div className="flex flex-col gap-1">
      <span className="text-sm leading-snug font-medium">{label}</span>
      <div
        role="radiogroup"
        aria-label={label}
        className="inline-flex min-h-8 max-w-full flex-wrap self-start rounded-lg border border-border bg-background p-0.5"
      >
        {opciones.map((o) => (
          <button
            key={o}
            type="button"
            role="radio"
            aria-checked={value === o}
            onClick={() => onChange(o)}
            className={cn(
              "cursor-pointer rounded-md px-3.5 py-1 text-sm leading-snug font-medium text-muted-foreground hover:bg-accent hover:text-primary",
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

/** Con o sin exclusividad. Se elige al crear y así queda en el contrato. */
export function Exclusividad({
  value,
  onChange,
}: {
  value: "Sí" | "No"
  onChange: (v: "Sí" | "No") => void
}) {
  return (
    <div className="flex flex-col gap-1">
      <Segmentado
        label="Contrato con Serrano"
        value={value === "Sí" ? "Con exclusividad" : "Sin exclusividad"}
        opciones={["Sin exclusividad", "Con exclusividad"]}
        onChange={(v) => onChange(v === "Con exclusividad" ? "Sí" : "No")}
      />
      <span className="text-sm text-muted-foreground">
        {value === "Sí"
          ? "Sale destacado y no se puede vender por fuera."
          : "También se puede vender por otros medios."}{" "}
        La comisión y el plazo son iguales. Queda así en el contrato.
      </span>
    </div>
  )
}

export function Contador({
  id,
  label,
  value,
  onChange,
  min = 0,
  max = 20,
}: {
  /** Solo hace falta si el campo puede tener error. */
  id?: string
  label: string
  value: number
  onChange: (n: number) => void
  min?: number
  max?: number
}) {
  const error = useErrorCampo(id)
  const boton =
    "flex h-full w-9 cursor-pointer items-center justify-center bg-muted hover:bg-accent"
  return (
    <div className="flex flex-col gap-1" {...error.caja}>
      <span className="text-sm leading-snug font-medium">{label}</span>
      <div
        role="group"
        aria-label={label}
        aria-describedby={error.control["aria-describedby"]}
        className={cn(
          "flex h-8 items-center overflow-hidden rounded-lg border border-input bg-background",
          error.texto && "border-destructive"
        )}
      >
        <button
          type="button"
          aria-label={`Menos ${label.toLowerCase()}`}
          onClick={() => onChange(Math.max(min, value - 1))}
          className={boton}
        >
          <Minus aria-hidden className="size-4" />
        </button>
        <b aria-live="polite" className="flex-1 text-center font-medium">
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
      {error.texto}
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
    <fieldset className="flex flex-col">
      <legend className="mb-2 text-sm font-medium">
        <Etiqueta texto={titulo} />
      </legend>
      <div className="grid gap-x-4 gap-y-1 sm:grid-cols-2 lg:grid-cols-3">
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
  const error = useErrorCampo(id)
  return (
    <Field {...error.caja}>
      <Label htmlFor={id}>
        <Etiqueta texto={label} />
      </Label>
      <Textarea
        id={id}
        rows={3}
        {...error.control}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      {ayuda && <span className="text-sm text-muted-foreground">{ayuda}</span>}
      {error.texto}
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
            className="flex flex-wrap items-center gap-4 border-t border-border py-2.5 first:border-t-0"
          >
            <span
              className={cn(
                "flex size-9 shrink-0 items-center justify-center rounded-full bg-accent",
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
        className="flex flex-wrap items-center gap-3 rounded-xl border border-dashed border-input bg-muted/40 px-4 py-3.5"
      >
        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-accent">
          <Upload aria-hidden className="size-4" />
        </span>
        <div className="flex min-w-0 flex-1 basis-56 flex-col">
          <b>Arrastra las fotos aquí</b>
          <span className="text-sm text-muted-foreground">
            JPG o PNG, hasta 10 MB cada una.
          </span>
        </div>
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
    <div className="flex flex-col gap-2.5 rounded-xl border border-border px-4 py-3.5">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-lg font-semibold">{titulo}</h3>
        <button
          type="button"
          onClick={() => onEditar(paso)}
          className="cursor-pointer text-sm font-medium underline underline-offset-4"
        >
          Editar
        </button>
      </div>
      <dl className="grid grid-cols-2 gap-x-5 gap-y-2 text-sm sm:grid-cols-3">
        {datos.map(([k, v]) => (
          <div key={k}>
            <dt className="text-muted-foreground">{k}</dt>
            <dd className="font-medium break-words">{v || "—"}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}
