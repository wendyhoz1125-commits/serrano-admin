"use client"

import Link from "next/link"
import { useEffect, useState } from "react"

import {
  AuthCard,
  AuthShell,
  AuthTitle,
  StatusIcon,
  type AuthCopy,
} from "@/components/panel/auth-shell"
import { Campo } from "@/components/panel/campo"
import { Alert } from "@/components/ui/alert"
import { Button, buttonVariants } from "@/components/ui/button"
import { useEnNavegador } from "@/lib/almacen"
import { EMAIL } from "@/lib/validar"
import { cn } from "@/lib/utils"

const copyPedir: AuthCopy = {
  eyebrow: "¿Olvidaste tu contraseña?",
  title: "No te preocupes, te ayudamos a recuperarla",
  text: "Lo haces tú desde tu correo de trabajo, sin pedirle ayuda a nadie.",
  items: [
    "Te enviamos un enlace a tu correo",
    "Creas una contraseña nueva en un minuto",
    "Tu acceso y tus permisos siguen igual",
  ],
}
const copyEnviado: AuthCopy = {
  eyebrow: "Revisa tu correo",
  title: "Te enviamos el enlace para crear tu contraseña nueva",
  text: "Ábrelo desde el mismo equipo y sigue los pasos. Solo toma un minuto.",
  items: [
    "El enlace funciona durante 1 hora",
    "Solo se puede usar una vez",
    "Si no lo ves, revisa la carpeta de spam",
  ],
}

/** Pide el enlace y, al enviarlo, muestra «Revisa tu correo». */
export function RecuperarForm() {
  const listo = useEnNavegador()
  const [correo, setCorreo] = useState("")
  const [error, setError] = useState("")
  const [enviado, setEnviado] = useState(false)
  const [espera, setEspera] = useState(0)

  useEffect(() => {
    if (espera <= 0) return
    const t = setTimeout(() => setEspera((n) => n - 1), 1000)
    return () => clearTimeout(t)
  }, [espera])

  function enviar(e?: React.FormEvent) {
    e?.preventDefault()
    if (!EMAIL.test(correo.trim())) {
      setError("Escribe un correo válido.")
      return
    }
    setError("")
    setEnviado(true)
    setEspera(60)
  }

  if (enviado)
    return (
      <AuthShell key="enviado" copy={copyEnviado} volver>
        <AuthCard>
          <StatusIcon kind="ok" />
          <AuthTitle title="Revisa tu correo" />
          <p>
            Si <b className="break-all">{correo.trim()}</b> tiene acceso al
            panel, te enviamos un enlace para crear una contraseña nueva. Puede
            tardar unos minutos.
          </p>
          <Alert variant="success">
            <b>Enlace enviado</b>
            <br />
            El enlace vence en 1 hora.
          </Alert>
          <Button
            variant="outline"
            size="lg"
            className="w-full"
            disabled={espera > 0}
            onClick={() => enviar()}
          >
            Reenviar enlace
          </Button>
          <p
            className="-mt-2 text-center text-sm text-muted-foreground"
            aria-live="polite"
          >
            {espera > 0
              ? `Podrás reenviarlo en ${espera} segundos.`
              : "Ya puedes reenviarlo."}
          </p>
          <Link
            href="/acceso"
            className={cn(buttonVariants({ size: "lg" }), "w-full")}
          >
            Volver a iniciar sesión
          </Link>
          <p className="text-sm text-muted-foreground">
            ¿Te equivocaste de correo?{" "}
            <button
              type="button"
              onClick={() => setEnviado(false)}
              className="cursor-pointer font-semibold text-foreground underline underline-offset-4"
            >
              Escribirlo otra vez
            </button>
          </p>
          <Alert variant="info">
            <b>Modo de prueba:</b> no se envían correos.{" "}
            <Link href="/recuperar/nueva" className="font-semibold underline">
              Abrir el enlace de ejemplo
            </Link>
          </Alert>
        </AuthCard>
      </AuthShell>
    )

  return (
    <AuthShell key="pedir" copy={copyPedir} volver>
      <AuthCard>
        <AuthTitle title="Recupera tu contraseña">
          Escribe el correo con el que ingresas al panel y te enviaremos un
          enlace para crear una nueva.
        </AuthTitle>
        <form
          method="post"
          noValidate
          onSubmit={enviar}
          className="flex flex-col gap-4"
        >
          <Campo
            id="correo"
            label="Correo electrónico"
            type="email"
            autoComplete="email"
            placeholder="Ej. laura.mendez@serrano-inmobiliaria.com"
            value={correo}
            onChange={(e) => setCorreo(e.target.value)}
            error={error}
          />
          <Button type="submit" size="lg" className="w-full" disabled={!listo}>
            Enviar enlace
          </Button>
        </form>
        <p className="text-sm text-muted-foreground">
          ¿La recordaste?{" "}
          <Link
            href="/acceso"
            className="font-semibold text-foreground underline underline-offset-4"
          >
            Iniciar sesión
          </Link>
        </p>
      </AuthCard>
    </AuthShell>
  )
}
