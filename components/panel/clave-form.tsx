"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState } from "react"

import { AuthCard, AuthTitle } from "@/components/panel/auth-shell"
import { Campo, Casilla } from "@/components/panel/campo"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { useEnNavegador } from "@/lib/almacen"
import { iniciarSesion } from "@/lib/session"
import { guardarUsuario, usuarios } from "@/lib/usuarios"
import { revisarClaveNueva } from "@/lib/validar"

/* Cuenta de ejemplo del enlace. Con servidor, saldrá del enlace del correo.
   La contraseña no se guarda en ningún sitio. */
const CUENTA_EJEMPLO = "laura.mendez@serrano-inmobiliaria.com"

/** Correo de la invitación: `?correo=` si es de alguien del equipo. */
function cuentaDelEnlace() {
  const pedido = new URLSearchParams(window.location.search).get("correo")
  const existe = usuarios.leer().some((u) => u.correo === pedido)
  return existe && pedido ? pedido : CUENTA_EJEMPLO
}

export function ClaveForm({ modo }: { modo: "invitacion" | "nueva" }) {
  const router = useRouter()
  const listo = useEnNavegador()
  const lista = usuarios.useValor()
  const [clave, setClave] = useState("")
  const [repetida, setRepetida] = useState("")
  const [ver, setVer] = useState(false)
  const [errores, setErrores] = useState<{ clave?: string; repetida?: string }>(
    {}
  )
  const invitacion = modo === "invitacion"
  const correo = listo ? cuentaDelEnlace() : CUENTA_EJEMPLO
  const usuario = lista.find((u) => u.correo === correo)

  function guardar(e: React.FormEvent) {
    e.preventDefault()
    const nuevos = revisarClaveNueva(clave, repetida)
    setErrores(nuevos)
    if (nuevos.clave || nuevos.repetida) return
    if (!invitacion) {
      router.push("/recuperar/listo")
      return
    }
    if (!usuario || usuario.estado === "Inactivo") {
      router.push("/recuperar/vencido")
      return
    }
    guardarUsuario({ ...usuario, estado: "Activo", ultimoIngreso: "Hoy" })
    iniciarSesion(usuario.id, false)
    router.push("/")
  }

  return (
    <AuthCard>
      <div className="flex flex-col items-start gap-2">
        {invitacion && (
          <Badge className="uppercase">Invitación al equipo</Badge>
        )}
        <AuthTitle
          title={invitacion ? "Crea tu contraseña" : "Crea tu contraseña nueva"}
        />
        <p className="text-muted-foreground">
          Cuenta: <b className="break-all text-foreground">{correo}</b>
          {invitacion && usuario && (
            <>
              <br />
              Rol: <b className="text-foreground">{usuario.tipos.join(", ")}</b>
            </>
          )}
        </p>
      </div>

      <form
        method="post"
        noValidate
        onSubmit={guardar}
        className="flex flex-col gap-4"
      >
        <Campo
          id="clave"
          label={invitacion ? "Contraseña" : "Contraseña nueva"}
          ayuda="Mínimo 8 caracteres."
          type={ver ? "text" : "password"}
          autoComplete="new-password"
          value={clave}
          onChange={(e) => setClave(e.target.value)}
          error={errores.clave}
        />
        <Campo
          id="repetida"
          label="Repite la contraseña"
          type={ver ? "text" : "password"}
          autoComplete="new-password"
          value={repetida}
          onChange={(e) => setRepetida(e.target.value)}
          error={errores.repetida}
        />
        <Casilla
          label="Mostrar las contraseñas mientras escribo."
          checked={ver}
          onChange={setVer}
        />
        <Button type="submit" size="lg" className="w-full" disabled={!listo}>
          {invitacion ? "Crear contraseña y entrar" : "Guardar contraseña"}
        </Button>
      </form>

      {invitacion && (
        <p className="text-sm text-muted-foreground">
          ¿El enlace no funciona?{" "}
          <Link
            href="/recuperar/vencido"
            className="font-semibold text-foreground underline underline-offset-4"
          >
            Ver qué hacer
          </Link>
        </p>
      )}
    </AuthCard>
  )
}
