"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState } from "react"

import { AuthCard, AuthTitle } from "@/components/panel/auth-shell"
import { Campo, Casilla } from "@/components/panel/campo"
import { Alert } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { useEnNavegador } from "@/lib/almacen"
import { iniciarSesion } from "@/lib/session"
import { usuarios } from "@/lib/usuarios"
import { EMAIL } from "@/lib/validar"

/** Solo rutas internas: nunca se redirige a otro sitio. */
function destino() {
  const volver = new URLSearchParams(window.location.search).get("volver")
  return volver && /^\/(?![/\\])/.test(volver) ? volver : "/"
}

export function AccesoForm() {
  const router = useRouter()
  const listo = useEnNavegador()
  const [correo, setCorreo] = useState("")
  const [clave, setClave] = useState("")
  const [mantener, setMantener] = useState(false)
  const [errores, setErrores] = useState<{ correo?: string; clave?: string }>(
    {}
  )
  const [fallo, setFallo] = useState("")

  function entrar(e: React.FormEvent) {
    e.preventDefault()
    const nuevos = {
      correo: EMAIL.test(correo.trim())
        ? undefined
        : "Escribe un correo válido.",
      clave: clave ? undefined : "Escribe tu contraseña.",
    }
    setErrores(nuevos)
    setFallo("")
    if (nuevos.correo || nuevos.clave) return

    const u = usuarios
      .leer()
      .find((x) => x.correo.toLowerCase() === correo.trim().toLowerCase())
    /* El mismo mensaje para correo o contraseña: no revela quién tiene cuenta. */
    if (!u || u.estado !== "Activo" || clave.length < 8) {
      setFallo("Correo o contraseña incorrectos.")
      return
    }
    iniciarSesion(u.id, mantener)
    router.push(destino())
  }

  return (
    <AuthCard>
      <AuthTitle title="Iniciar sesión">
        Usa el correo con el que te invitó un administrador.
      </AuthTitle>

      {/* method="post": sin JavaScript la contraseña nunca queda en la dirección. */}
      <form
        method="post"
        noValidate
        onSubmit={entrar}
        className="flex flex-col gap-4"
      >
        {fallo && (
          <p
            role="alert"
            className="rounded-lg border border-destructive px-4 py-3 text-sm text-destructive"
          >
            {fallo}
          </p>
        )}
        <Campo
          id="correo"
          label="Correo electrónico"
          type="email"
          autoComplete="username"
          placeholder="Ej. laura.mendez@serrano-inmobiliaria.com"
          value={correo}
          onChange={(e) => setCorreo(e.target.value)}
          error={errores.correo}
        />
        <div className="flex flex-col gap-2">
          <Campo
            id="clave"
            label="Contraseña"
            type="password"
            autoComplete="current-password"
            value={clave}
            onChange={(e) => setClave(e.target.value)}
            error={errores.clave}
          />
          <Link
            href="/recuperar"
            className="w-fit text-sm font-semibold underline underline-offset-4"
          >
            Olvidé mi contraseña
          </Link>
        </div>
        <Casilla
          label="Mantener mi sesión iniciada en este equipo."
          checked={mantener}
          onChange={setMantener}
        />
        <Button type="submit" size="lg" className="w-full" disabled={!listo}>
          Iniciar sesión
        </Button>
      </form>

      <p className="text-sm text-muted-foreground">
        ¿No tienes acceso? Pídele a un administrador que te invite.
      </p>
      <Alert variant="info">
        <b>Modo de prueba:</b> entra con laura.mendez@serrano-inmobiliaria.com y
        cualquier contraseña de 8 caracteres o más. No uses una contraseña real.
      </Alert>
    </AuthCard>
  )
}
