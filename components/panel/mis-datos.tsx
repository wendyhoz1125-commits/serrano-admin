"use client"

import { useRef, useState } from "react"

import { Campo, Casilla, MensajeError } from "@/components/panel/campo"
import { MiCuentaTabs } from "@/components/panel/mi-cuenta-tabs"
import { PageHead } from "@/components/panel/page-head"
import { Alert } from "@/components/ui/alert"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { leerFoto } from "@/lib/foto"
import { useSesion } from "@/lib/session"
import { partirTelefono, telefonoValido } from "@/lib/telefono"
import {
  guardarUsuario,
  inicialesDe,
  usuarios,
  type Usuario,
} from "@/lib/usuarios"
import { EMAIL, revisarClaveNueva } from "@/lib/validar"

export function MisDatos() {
  const { usuario } = useSesion()
  if (!usuario) return null
  return (
    <>
      <PageHead
        title="Mi cuenta"
        subtitle="Tus datos, tu contraseña y tu entrada de cada día."
      />
      <MiCuentaTabs actual="/mi-cuenta" />
      <div
        key={usuario.id}
        className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]"
      >
        <Datos usuario={usuario} />
        <div className="flex flex-col gap-5">
          <Clave correo={usuario.correo} />
          <Acceso usuario={usuario} />
        </div>
      </div>
    </>
  )
}

/** Lleva a la vista el primer error del formulario. */
function irAlError(formulario: HTMLFormElement | null) {
  requestAnimationFrame(() =>
    formulario
      ?.querySelector<HTMLElement>('[aria-invalid="true"], [role="alert"]')
      ?.scrollIntoView({ block: "center" })
  )
}

const valoresDe = (u: Usuario) => ({
  nombre: u.nombre,
  apellidos: u.apellidos,
  correo: u.correo,
  celular: partirTelefono(u.movil),
  whatsapp: partirTelefono(u.whatsapp ? u.movil : u.numeroWhatsapp),
  avisos: u.avisos,
  foto: u.foto,
})

type Valores = ReturnType<typeof valoresDe>
type Errores = Partial<Record<keyof Valores, string>>

function Datos({ usuario }: { usuario: Usuario }) {
  const [valores, setValores] = useState(() => valoresDe(usuario))
  const [errores, setErrores] = useState<Errores>({})
  const [guardado, setGuardado] = useState(false)
  const archivo = useRef<HTMLInputElement>(null)
  const formulario = useRef<HTMLFormElement>(null)

  function cambiar(cambios: Partial<Valores>) {
    setValores((x) => ({ ...x, ...cambios }))
    setGuardado(false)
  }

  async function elegirFoto(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0]
    e.target.value = ""
    if (!f) return
    const leida = await leerFoto(f)
    if (leida.foto) cambiar({ foto: leida.foto })
    setErrores((x) => ({ ...x, foto: leida.error }))
  }

  function guardar(e: React.FormEvent) {
    e.preventDefault()
    const { celular, whatsapp, avisos } = valores
    const correo = valores.correo.trim().toLowerCase()
    const nombre = valores.nombre.trim()
    const apellidos = valores.apellidos.trim()
    const conWhatsapp = !!whatsapp.numero.trim()

    const nuevos: Errores = {}
    if (!nombre) nuevos.nombre = "Escribe tu nombre."
    if (!apellidos) nuevos.apellidos = "Escribe tus apellidos."
    if (!EMAIL.test(correo)) nuevos.correo = "Escribe un correo válido."
    else if (
      usuarios
        .leer()
        .some((u) => u.id !== usuario.id && u.correo.toLowerCase() === correo)
    )
      nuevos.correo = "Ya hay un usuario con ese correo."
    if (!telefonoValido(celular.codigo, celular.numero))
      nuevos.celular = "Revisa el celular: en Colombia son 10 dígitos."
    if (conWhatsapp && !telefonoValido(whatsapp.codigo, whatsapp.numero))
      nuevos.whatsapp = "Revisa el WhatsApp: en Colombia son 10 dígitos."
    if (avisos.whatsapp && !conWhatsapp)
      nuevos.avisos = "Escribe tu número de WhatsApp o quita ese aviso."
    setErrores(nuevos)
    if (Object.keys(nuevos).length) return irAlError(formulario.current)

    const movil = `${celular.codigo} ${celular.numero.trim()}`
    const otro = conWhatsapp
      ? `${whatsapp.codigo} ${whatsapp.numero.trim()}`
      : ""
    const esElMovil = otro.replace(/\D/g, "") === movil.replace(/\D/g, "")
    const nuevo: Usuario = {
      ...usuario,
      nombre,
      apellidos,
      correo,
      movil,
      whatsapp: esElMovil,
      numeroWhatsapp: otro && !esElMovil ? otro : undefined,
      avisos,
      foto: valores.foto,
    }
    guardarUsuario(nuevo)
    setValores(valoresDe(nuevo))
    setGuardado(true)
  }

  function descartar() {
    setValores(valoresDe(usuario))
    setErrores({})
    setGuardado(false)
  }

  const telefono = (
    id: "celular" | "whatsapp",
    label: string
  ): React.ComponentProps<typeof Campo> => ({
    id,
    label,
    type: "tel",
    autoComplete: "tel-national",
    placeholder: "Ej. 300 555 0100",
    indicativo: valores[id].codigo,
    onIndicativo: (codigo) => cambiar({ [id]: { ...valores[id], codigo } }),
    value: valores[id].numero,
    onChange: (e) =>
      cambiar({ [id]: { ...valores[id], numero: e.target.value } }),
    error: errores[id],
  })

  return (
    <Card className="p-6">
      <form
        ref={formulario}
        noValidate
        onSubmit={guardar}
        className="flex flex-col gap-4"
      >
        <h2 className="text-[22px]">Mis datos</h2>

        <div className="flex items-center gap-4">
          <Avatar className="size-16" aria-hidden>
            {valores.foto && <AvatarImage src={valores.foto} alt="" />}
            <AvatarFallback className="text-[22px] font-semibold text-foreground">
              {inicialesDe(usuario)}
            </AvatarFallback>
          </Avatar>
          <div className="flex flex-col items-start gap-1">
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => archivo.current?.click()}
              >
                Cambiar foto
              </Button>
              {valores.foto && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => cambiar({ foto: undefined })}
                >
                  Quitar foto
                </Button>
              )}
            </div>
            <input
              ref={archivo}
              type="file"
              accept="image/jpeg,image/png"
              hidden
              onChange={elegirFoto}
            />
            <span className="text-sm text-muted-foreground">
              JPG o PNG, hasta 5 MB.
            </span>
            <MensajeError id="foto-error">{errores.foto}</MensajeError>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Campo
            id="nombre"
            label="Nombre"
            autoComplete="given-name"
            value={valores.nombre}
            onChange={(e) => cambiar({ nombre: e.target.value })}
            error={errores.nombre}
          />
          <Campo
            id="apellidos"
            label="Apellidos"
            autoComplete="family-name"
            value={valores.apellidos}
            onChange={(e) => cambiar({ apellidos: e.target.value })}
            error={errores.apellidos}
          />
        </div>
        <Campo
          id="correo"
          label="Correo"
          ayuda="Con este correo inicias sesión."
          type="email"
          autoComplete="email"
          value={valores.correo}
          onChange={(e) => cambiar({ correo: e.target.value })}
          error={errores.correo}
        />
        {/* En una sola columna cuando la tarjeta es angosta. */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
          <Campo {...telefono("celular", "Celular")} />
          <Campo {...telefono("whatsapp", "WhatsApp (opcional)")} />
        </div>

        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 font-semibold">Avisarme por</legend>
          <div className="flex flex-wrap gap-x-6 gap-y-1">
            {(
              [
                ["correo", "Correo electrónico"],
                ["whatsapp", "WhatsApp"],
                ["sms", "Mensaje de texto (SMS)"],
              ] as const
            ).map(([canal, label]) => (
              <Casilla
                key={canal}
                label={label}
                checked={valores.avisos[canal]}
                onChange={(marcado) =>
                  cambiar({
                    avisos: { ...valores.avisos, [canal]: marcado },
                  })
                }
              />
            ))}
          </div>
          <MensajeError id="avisos-error">{errores.avisos}</MensajeError>
        </fieldset>

        {guardado && <Alert variant="success">Guardamos tus cambios.</Alert>}

        <div className="flex flex-wrap justify-end gap-3">
          <Button variant="outline" onClick={descartar}>
            Descartar cambios
          </Button>
          <Button type="submit">Guardar cambios</Button>
        </div>
      </form>
    </Card>
  )
}

const vacia = { actual: "", clave: "", repetida: "" }

/* Demostración: la contraseña no se guarda ni se envía a ningún sitio. */
function Clave({ correo }: { correo: string }) {
  const [valores, setValores] = useState(vacia)
  const [errores, setErrores] = useState<Partial<typeof vacia>>({})
  const [cambiada, setCambiada] = useState(false)
  const formulario = useRef<HTMLFormElement>(null)

  function cambiar(e: React.FormEvent) {
    e.preventDefault()
    const { actual, clave, repetida } = valores
    const nuevos: Partial<typeof vacia> = revisarClaveNueva(clave, repetida)
    /* Como el acceso de prueba: vale cualquiera de 8 caracteres o más. */
    if (!actual) nuevos.actual = "Escribe tu contraseña actual."
    else if (actual.length < 8)
      nuevos.actual = "La contraseña actual no es correcta."
    if (!nuevos.clave && clave === actual)
      nuevos.clave = "Usa una contraseña distinta de la actual."
    setErrores(nuevos)
    setCambiada(false)
    if (Object.keys(nuevos).length) return irAlError(formulario.current)
    setValores(vacia)
    setCambiada(true)
  }

  const campo = (id: keyof typeof vacia) => ({
    id: id === "actual" ? "clave-actual" : id,
    type: "password",
    value: valores[id],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
      setValores((x) => ({ ...x, [id]: e.target.value }))
      setCambiada(false)
    },
    error: errores[id],
  })

  return (
    <Card className="p-6">
      {/* method="post": sin JavaScript la contraseña nunca queda en la dirección. */}
      <form
        ref={formulario}
        method="post"
        noValidate
        onSubmit={cambiar}
        className="flex flex-col gap-4"
      >
        <div>
          <h2 className="text-[22px]">Cambiar contraseña</h2>
          <p className="text-sm text-muted-foreground">
            Te enviamos un correo cuando cambia.
          </p>
        </div>
        {/* Ayuda a los gestores de contraseñas a saber de qué cuenta es. */}
        <input
          type="email"
          autoComplete="username"
          value={correo}
          readOnly
          hidden
        />
        <Campo
          {...campo("actual")}
          label="Contraseña actual"
          autoComplete="current-password"
        />
        <Campo
          {...campo("clave")}
          label="Contraseña nueva"
          ayuda="Mínimo 8 caracteres, con letras y números."
          autoComplete="new-password"
        />
        <Campo
          {...campo("repetida")}
          label="Repite la contraseña nueva"
          autoComplete="new-password"
        />
        {cambiada && (
          <Alert variant="success">
            Cambiaste tu contraseña. (Modo de prueba: no se guarda ni se envía
            el correo.)
          </Alert>
        )}
        <Button type="submit" variant="outline" className="self-start">
          Cambiar contraseña
        </Button>
      </form>
    </Card>
  )
}

function Acceso({ usuario }: { usuario: Usuario }) {
  return (
    <Card className="gap-3 p-6">
      <h2 className="text-[22px]">Mi acceso</h2>
      <dl className="flex flex-col divide-y divide-border">
        {[
          ["Tipo de usuario", usuario.tipos.join(", ")],
          ["Sede", usuario.sede],
          ["Último ingreso", usuario.ultimoIngreso],
        ].map(([dato, valor]) => (
          <div
            key={dato}
            className="flex flex-wrap justify-between gap-x-4 py-3"
          >
            <dt className="text-muted-foreground">{dato}</dt>
            <dd className="ml-auto text-right font-semibold">{valor}</dd>
          </div>
        ))}
      </dl>
      <p className="text-sm text-muted-foreground">
        El tipo de usuario y la sede los cambia quien administra usuarios.
      </p>
    </Card>
  )
}
