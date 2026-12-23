"use client"

import Image from "next/image"
import { useState } from "react"

import { Campo, MensajeError } from "@/components/panel/campo"
import {
  FormularioConfig,
  Nota,
  useGuardarConfig,
  type Cambio,
  type Pestana,
} from "@/components/panel/configuracion-partes"
import { g3, Seccion } from "@/components/panel/formulario"
import { Card } from "@/components/ui/card"
import { Field, Input, Label } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import type { Empresa as Datos } from "@/lib/configuracion"
import { partirTelefono, telefonoValido } from "@/lib/telefono"
import { EMAIL } from "@/lib/validar"

const NOMBRES: [keyof Datos, string][] = [
  ["nombre", "Nombre comercial"],
  ["direccion", "Dirección"],
  ["ciudad", "Ciudad"],
  ["departamento", "Departamento"],
  ["correo", "Correo"],
  ["telefono", "Teléfono"],
  ["horario", "Horario de atención"],
  ["whatsapp", "WhatsApp"],
  ["instagram", "Instagram"],
  ["facebook", "Facebook"],
]
const OBLIGATORIOS = ["nombre", "direccion", "ciudad", "departamento"] as const
const MAX_LOGO = 300 * 1024

export function Empresa(p: Pestana) {
  return <Formulario key={JSON.stringify(p.config.empresa)} {...p} />
}

function Formulario({ config, edita, onListo }: Pestana) {
  const antes = config.empresa
  const guardarConfig = useGuardarConfig()
  const [d, setD] = useState(antes)
  const [errorLogo, setErrorLogo] = useState<string>()
  const [errores, setErrores] = useState<Partial<Record<keyof Datos, string>>>(
    {}
  )
  const poner = (campo: keyof Datos, valor: string) => {
    setD((x) => ({ ...x, [campo]: valor }))
    setErrores((x) => ({ ...x, [campo]: undefined }))
    onListo("")
  }
  const campo = (id: keyof Datos, label: string, placeholder?: string) => (
    <Campo
      id={id}
      label={label}
      placeholder={placeholder}
      value={d[id] ?? ""}
      error={errores[id]}
      onChange={(e) => poner(id, e.target.value)}
    />
  )
  const telefono = (id: "telefono" | "whatsapp", label: string) => {
    const { codigo, numero } = partirTelefono(d[id])
    return (
      <Campo
        id={id}
        label={label}
        type="tel"
        placeholder="300 555 0100"
        indicativo={codigo}
        onIndicativo={(c) => poner(id, `${c} ${numero}`)}
        value={numero}
        error={errores[id]}
        onChange={(e) =>
          poner(id, e.target.value ? `${codigo} ${e.target.value}` : "")
        }
      />
    )
  }

  function cambiarLogo(archivo?: File) {
    if (!archivo) return
    if (
      !["image/png", "image/svg+xml"].includes(archivo.type) ||
      archivo.size > MAX_LOGO
    )
      return setErrorLogo("Elige un PNG o SVG de hasta 300 KB.")
    setErrorLogo(undefined)
    const lector = new FileReader()
    lector.onload = () => poner("logo", String(lector.result))
    lector.readAsDataURL(archivo)
  }

  function guardar(motivo: string) {
    const nuevos: typeof errores = {}
    for (const c of OBLIGATORIOS)
      if (!d[c].trim()) nuevos[c] = "Escribe este dato."
    if (!EMAIL.test(d.correo.trim()))
      nuevos.correo = "Revisa el correo: le falta algo."
    for (const c of ["telefono", "whatsapp"] as const) {
      const { codigo, numero } = partirTelefono(d[c])
      if ((c === "telefono" || numero) && !telefonoValido(codigo, numero))
        nuevos[c] = "Revisa el teléfono: en Colombia son 10 dígitos."
    }
    if (!d.horario.trim()) nuevos.horario = "Escribe este dato."
    setErrores(nuevos)
    if (Object.keys(nuevos).length) return "Revisa los campos marcados."
    const cambios: Cambio[] = NOMBRES.map(([c, nombre]) => [
      nombre,
      d[c] || "Sin dato",
      antes[c] || "Sin dato",
    ])
    if (d.logo !== antes.logo)
      cambios.push(["Logo", "Imagen nueva", "Imagen anterior"])
    const error = guardarConfig(
      { empresa: d },
      "Cambió los datos de la empresa",
      cambios,
      motivo
    )
    if (!error) onListo("Guardamos los datos de la empresa.")
    return error
  }

  return (
    <FormularioConfig
      edita={edita}
      cambiado={JSON.stringify(d) !== JSON.stringify(antes)}
      onGuardar={guardar}
      onDescartar={() => {
        setD(antes)
        setErrores({})
        setErrorLogo(undefined)
      }}
    >
      <Nota>
        Estos datos se muestran en el pie del sitio, en el centro de ayuda y al
        final de los correos que envía la plataforma.
      </Nota>
      <Card className="gap-5 p-5">
        <Seccion titulo="Datos de la empresa">
          <Field>
            <Label htmlFor="logo">Logo</Label>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <div className="flex w-fit rounded-lg border border-border bg-white px-3 py-2">
                <Image
                  src={d.logo ?? "/brand/logo-serrano-inmobiliaria.png"}
                  alt="Logo actual"
                  width={157}
                  height={60}
                  unoptimized
                  className="h-9 w-auto"
                />
              </div>
              {edita && (
                <Input
                  id="logo"
                  type="file"
                  accept="image/png,image/svg+xml"
                  aria-describedby="logo-ayuda"
                  className="w-full max-w-xs"
                  onChange={(e) => cambiarLogo(e.target.files?.[0])}
                />
              )}
              <span id="logo-ayuda" className="text-sm text-muted-foreground">
                PNG o SVG con fondo transparente.
              </span>
            </div>
            <MensajeError id="logo-error">{errorLogo}</MensajeError>
          </Field>
          <div className={g3}>
            {campo("nombre", "Nombre comercial")}
            {campo("direccion", "Dirección")}
            {campo("ciudad", "Ciudad")}
            {campo("departamento", "Departamento")}
            {campo("correo", "Correo")}
            {telefono("telefono", "Teléfono")}
          </div>
        </Seccion>
        <Seccion titulo="Atención y redes">
          <div className={g3}>
            {telefono("whatsapp", "WhatsApp (opcional)")}
            {campo("instagram", "Instagram (opcional)", "Usuario o enlace")}
            {campo("facebook", "Facebook (opcional)", "Usuario o enlace")}
          </div>
          <Field>
            <Label htmlFor="horario">Horario de atención</Label>
            <Textarea
              id="horario"
              rows={2}
              value={d.horario}
              aria-invalid={!!errores.horario}
              onChange={(e) => poner("horario", e.target.value)}
            />
            <MensajeError id="horario-error">{errores.horario}</MensajeError>
          </Field>
        </Seccion>
      </Card>
    </FormularioConfig>
  )
}
