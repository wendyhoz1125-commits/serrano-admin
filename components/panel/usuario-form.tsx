"use client"

import { Plus, UserX } from "lucide-react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { useRef, useState } from "react"

import { Campo, Casilla, MensajeError } from "@/components/panel/campo"
import { EmptyState } from "@/components/panel/empty-state"
import { g3, Seccion } from "@/components/panel/formulario"
import { PageHead } from "@/components/panel/page-head"
import { SinPermiso } from "@/components/panel/sin-permiso"
import { Alert } from "@/components/ui/alert"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Field, Label, Select } from "@/components/ui/input"
import { dejarAviso } from "@/lib/aviso"
import { leerFoto } from "@/lib/foto"
import { ADMINISTRADOR, tipos } from "@/lib/permisos"
import { sedeConCiudad, sedes } from "@/lib/sedes"
import { Volver } from "@/components/panel/volver"
import { useSesion } from "@/lib/session"
import { partirTelefono, telefonoValido } from "@/lib/telefono"
import {
  guardarUsuario,
  nombreCompleto,
  usuarios,
  type Usuario,
} from "@/lib/usuarios"
import { EMAIL } from "@/lib/validar"

const NUNCA = "Aún no ha entrado"

export function NuevoUsuario() {
  const { puede } = useSesion()
  if (!puede("crear-y-modificar-usuarios"))
    return <SinPermiso seccion="Usuarios y permisos" />
  return <Formulario />
}

export function ModificarUsuario() {
  const { usuario: yo, puede } = useSesion()
  const id = useSearchParams().get("id")
  const existente = usuarios.useValor().find((u) => u.id === id)
  if (
    !puede("crear-y-modificar-usuarios") ||
    (existente?.tipos.includes(ADMINISTRADOR) &&
      !yo?.tipos.includes(ADMINISTRADOR))
  )
    return <SinPermiso seccion="Usuarios y permisos" />
  if (!existente)
    return (
      <EmptyState
        icon={UserX}
        titleAs="h1"
        title="Ese usuario ya no existe"
        actions={
          <Link href="/usuarios" className={buttonVariants()}>
            Volver a usuarios
          </Link>
        }
      >
        Puede que lo hayan borrado o que el enlace esté incompleto.
      </EmptyState>
    )
  return <Formulario key={existente.id} existente={existente} />
}

type Errores = Partial<
  Record<
    "tipos" | "correo" | "nombre" | "apellidos" | "fijo" | "movil" | "foto",
    string
  >
>

function Formulario({ existente }: { existente?: Usuario }) {
  const router = useRouter()
  const { usuario: yo, puede } = useSesion()
  const lista = usuarios.useValor()
  const listaTipos = tipos.useValor()
  const soyAdmin = !!yo?.tipos.includes(ADMINISTRADOR)
  const soyYo = !!existente && existente.id === yo?.id

  const [elegidos, setElegidos] = useState(existente?.tipos ?? ["Asesor"])
  const [activo, setActivo] = useState(
    existente?.estado === "Inactivo" ? "Inactivo" : "Activo"
  )
  const [correo, setCorreo] = useState(existente?.correo ?? "")
  const [nombre, setNombre] = useState(existente?.nombre ?? "")
  const [apellidos, setApellidos] = useState(existente?.apellidos ?? "")
  const listaSedes = sedes.useValor()
  /* Solo sedes activas, más la que ya tenga la persona. */
  const disponibles = listaSedes.filter(
    (s) => s.activa || s.nombre === existente?.sede
  )
  const [sede, setSede] = useState(
    existente?.sede ?? disponibles[0]?.nombre ?? ""
  )
  const [direccion, setDireccion] = useState(existente?.direccion ?? "")
  const [foto, setFoto] = useState(existente?.foto)
  const [fijo, setFijo] = useState(partirTelefono(existente?.fijo))
  const [movil, setMovil] = useState(partirTelefono(existente?.movil))
  const [whatsapp, setWhatsapp] = useState(existente?.whatsapp ?? true)
  const [avisos, setAvisos] = useState(
    existente?.avisos ?? { correo: true, whatsapp: false, sms: false }
  )
  const [errores, setErrores] = useState<Errores>({})
  const archivo = useRef<HTMLInputElement>(null)
  const formulario = useRef<HTMLFormElement>(null)

  const invita = !existente && activo === "Activo"

  async function elegirFoto(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0]
    e.target.value = ""
    if (!f) return
    const leida = await leerFoto(f)
    if (leida.foto) setFoto(leida.foto)
    setErrores((x) => ({ ...x, foto: leida.error }))
  }

  function guardar(e: React.FormEvent) {
    e.preventDefault()
    const email = correo.trim().toLowerCase()
    const nuevos: Errores = {}
    if (!elegidos.length) nuevos.tipos = "Elige al menos un tipo de usuario."
    if (!EMAIL.test(email)) nuevos.correo = "Escribe un correo válido."
    else if (
      lista.some(
        (u) => u.id !== existente?.id && u.correo.toLowerCase() === email
      )
    )
      nuevos.correo = "Ya hay un usuario con ese correo."
    if (!nombre.trim()) nuevos.nombre = "Escribe el nombre."
    if (!apellidos.trim()) nuevos.apellidos = "Escribe los apellidos."
    if (fijo.numero.trim() && !telefonoValido(fijo.codigo, fijo.numero))
      nuevos.fijo = "Revisa el teléfono fijo: en Colombia son 10 dígitos."
    if (!telefonoValido(movil.codigo, movil.numero))
      nuevos.movil = "Revisa el teléfono móvil: en Colombia son 10 dígitos."
    setErrores(nuevos)
    if (Object.keys(nuevos).length) {
      requestAnimationFrame(() =>
        formulario.current
          ?.querySelector<HTMLElement>('[aria-invalid="true"], [role="alert"]')
          ?.scrollIntoView({ block: "center" })
      )
      return
    }

    const nunca = !existente || existente.ultimoIngreso === NUNCA
    const guardado: Usuario = {
      id: existente?.id ?? crypto.randomUUID(),
      nombre: nombre.trim(),
      apellidos: apellidos.trim(),
      correo: email,
      movil: `${movil.codigo} ${movil.numero.trim()}`,
      fijo: fijo.numero.trim()
        ? `${fijo.codigo} ${fijo.numero.trim()}`
        : undefined,
      direccion: direccion.trim() || undefined,
      foto,
      tipos: elegidos,
      sede,
      estado:
        activo === "Inactivo" ? "Inactivo" : nunca ? "Invitado" : "Activo",
      ultimoIngreso: existente?.ultimoIngreso ?? NUNCA,
      whatsapp,
      /* Otro número de WhatsApp lo pone la persona en Mi cuenta. */
      numeroWhatsapp: whatsapp ? undefined : existente?.numeroWhatsapp,
      avisos,
    }
    guardarUsuario(guardado)
    dejarAviso(
      invita
        ? `Invitamos a ${nombreCompleto(guardado)}. (Modo de prueba: no se envían correos; su enlace de ejemplo es /acceso/crear-clave?correo=${guardado.correo})`
        : `Guardamos los cambios de ${nombreCompleto(guardado)}.`
    )
    router.push("/usuarios")
  }

  return (
    <>
      <Volver href="/usuarios" />
      <PageHead
        title={existente ? "Modificar usuario" : "Nuevo usuario"}
        subtitle={
          existente
            ? "Cambia los datos o el tipo de usuario."
            : "Completa los datos y elige qué tipo de usuario será. Para modificar uno existente se usa esta misma pantalla."
        }
      />
      <form
        ref={formulario}
        noValidate
        onSubmit={guardar}
        className="flex flex-col gap-5"
      >
        <Card className="gap-5 p-5">
          <Seccion titulo="Perfil del usuario">
            <fieldset
              className="flex flex-col gap-2"
              aria-describedby="tipos-ayuda"
            >
              <legend className="mb-1 text-sm font-medium">
                Tipo de usuario
              </legend>
              <div className="grid grid-cols-2 gap-x-4 sm:grid-cols-3 lg:grid-cols-6">
                {listaTipos.map((t) => (
                  <Casilla
                    key={t.nombre}
                    label={t.nombre}
                    checked={elegidos.includes(t.nombre)}
                    disabled={
                      t.nombre === ADMINISTRADOR && (!soyAdmin || soyYo)
                    }
                    onChange={(marcado) =>
                      setElegidos((x) =>
                        marcado
                          ? [...x, t.nombre]
                          : x.filter((n) => n !== t.nombre)
                      )
                    }
                  />
                ))}
              </div>
              <span id="tipos-ayuda" className="text-muted-foreground">
                Puede tener más de un tipo. Sus permisos se suman.
              </span>
              <MensajeError id="tipos-error">{errores.tipos}</MensajeError>
            </fieldset>
            <div className={g3}>
              <Campo
                id="nombre"
                label="Nombre"
                autoComplete="off"
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                error={errores.nombre}
              />
              <Campo
                id="apellidos"
                label="Apellidos"
                autoComplete="off"
                value={apellidos}
                onChange={(e) => setApellidos(e.target.value)}
                error={errores.apellidos}
              />
              <Campo
                id="correo"
                label="Correo del usuario"
                type="email"
                autoComplete="off"
                placeholder="Ej. nombre.apellido@serrano-inmobiliaria.com"
                value={correo}
                onChange={(e) => setCorreo(e.target.value)}
                error={errores.correo}
              />
              <Field>
                <Label htmlFor="sede">Sede</Label>
                <Select
                  id="sede"
                  value={sede}
                  onChange={(e) => setSede(e.target.value)}
                >
                  {disponibles.map((s) => (
                    <option key={s.id} value={s.nombre}>
                      {sedeConCiudad(s)}
                    </option>
                  ))}
                </Select>
              </Field>
              <Campo
                id="direccion"
                label="Dirección (opcional)"
                autoComplete="off"
                value={direccion}
                onChange={(e) => setDireccion(e.target.value)}
              />
              <Field>
                <Label htmlFor="estado">Estado</Label>
                <Select
                  id="estado"
                  value={activo}
                  disabled={
                    soyYo ||
                    (!!existente && !puede("desactivar-o-borrar-usuarios"))
                  }
                  onChange={(e) => setActivo(e.target.value)}
                >
                  <option value="Activo">Activo</option>
                  <option value="Inactivo">Inactivo</option>
                </Select>
                <span className="text-sm text-muted-foreground">
                  {soyYo
                    ? "No puedes desactivar tu propia cuenta."
                    : !existente || existente.ultimoIngreso === NUNCA
                      ? "Al guardar queda como Invitado hasta que cree su contraseña."
                      : "Un usuario Inactivo no puede entrar al panel."}
                </span>
              </Field>
            </div>
          </Seccion>
          <Seccion titulo="Información personal">
            <div className="grid items-center gap-x-6 gap-y-3.5 lg:grid-cols-[auto_minmax(0,1fr)]">
              <div className="flex items-center gap-4">
                <span
                  className="flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-full bg-muted"
                  aria-hidden
                >
                  {foto ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={foto} alt="" className="size-full object-cover" />
                  ) : (
                    <Plus className="size-[22px]" />
                  )}
                </span>
                <div className="flex flex-col items-start gap-1">
                  <div className="flex flex-wrap gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => archivo.current?.click()}
                    >
                      {foto ? (
                        "Cambiar foto"
                      ) : (
                        <>
                          Subir foto{" "}
                          <span className="font-normal text-muted-foreground">
                            (opcional)
                          </span>
                        </>
                      )}
                    </Button>
                    {foto && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setFoto(undefined)}
                      >
                        Quitar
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
              <div className={g3}>
                <Campo
                  id="movil"
                  label="Teléfono móvil"
                  type="tel"
                  placeholder="Ej. 300 555 0100"
                  indicativo={movil.codigo}
                  onIndicativo={(codigo) => setMovil((x) => ({ ...x, codigo }))}
                  value={movil.numero}
                  onChange={(e) =>
                    setMovil((x) => ({ ...x, numero: e.target.value }))
                  }
                  error={errores.movil}
                />
                <div className="flex items-end sm:pt-6">
                  <Casilla
                    label="Este número tiene WhatsApp"
                    checked={whatsapp}
                    onChange={setWhatsapp}
                  />
                </div>
                <Campo
                  id="fijo"
                  label="Teléfono fijo (opcional)"
                  type="tel"
                  placeholder="Ej. 607 555 0100"
                  indicativo={fijo.codigo}
                  onIndicativo={(codigo) => setFijo((x) => ({ ...x, codigo }))}
                  value={fijo.numero}
                  onChange={(e) =>
                    setFijo((x) => ({ ...x, numero: e.target.value }))
                  }
                  error={errores.fijo}
                />
              </div>
            </div>
            <fieldset className="flex flex-col gap-1">
              <legend className="mb-1 text-sm font-medium">Avisarle por</legend>
              <div className="flex flex-wrap items-start gap-x-6 gap-y-1">
                <Casilla
                  label="Correo electrónico"
                  ayuda="Nuevas publicaciones, ofertas y solicitudes asignadas."
                  checked={avisos.correo}
                  onChange={(correo) => setAvisos((x) => ({ ...x, correo }))}
                />
                <Casilla
                  label="WhatsApp"
                  checked={avisos.whatsapp}
                  onChange={(v) => setAvisos((x) => ({ ...x, whatsapp: v }))}
                />
                <Casilla
                  label="Mensaje de texto (SMS)"
                  checked={avisos.sms}
                  onChange={(sms) => setAvisos((x) => ({ ...x, sms }))}
                />
              </div>
            </fieldset>
            {invita && (
              <Alert variant="info">
                <b>Invitación por correo.</b> Al guardar enviamos un correo de
                bienvenida con un enlace para crear su contraseña. El enlace
                vence en 48 horas.
              </Alert>
            )}
          </Seccion>
        </Card>
        <div className="flex flex-wrap justify-end gap-3 border-t border-border pt-5">
          <Link
            href="/usuarios"
            className={buttonVariants({ variant: "outline" })}
          >
            Cancelar
          </Link>
          <Button type="submit">
            {existente
              ? "Guardar cambios"
              : invita
                ? "Guardar y enviar invitación"
                : "Guardar usuario"}
          </Button>
        </div>
      </form>
    </>
  )
}
