"use client"

/* La minuta de la que salen los contratos de las publicaciones. */
import { History } from "lucide-react"
import Link from "next/link"
import { useState } from "react"

import { CampoMotivo } from "@/components/panel/campo-motivo"
import { MensajeError } from "@/components/panel/campo"
import {
  EditorContrato,
  HojaContrato,
  limpiar,
} from "@/components/panel/editor-contrato"
import { PageHead } from "@/components/panel/page-head"
import { SinPermiso } from "@/components/panel/sin-permiso"
import { Volver } from "@/components/panel/volver"
import { Alert } from "@/components/ui/alert"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Tip } from "@/components/ui/tooltip"
import type { Publicacion } from "@/lib/casos"
import {
  VARIABLES,
  comoHtml,
  contratoGeneral,
  datosContrato,
  llenarContrato,
} from "@/lib/contrato"
import { anotarAjuste } from "@/lib/historial-ajustes"
import { useResumen } from "@/lib/inicio"
import { useSesion } from "@/lib/session"
import { sinEtiquetas } from "@/lib/trazabilidad"
import { nombreCompleto } from "@/lib/usuarios"

/** `dentro`: como pestaña de Configuración, sin su propio título. */
export function ContratoGeneral({ dentro }: { dentro?: boolean }) {
  const { publicaciones } = useResumen()
  const { puede } = useSesion()
  /* Fuera del formulario, que se vuelve a montar al guardar. */
  const [aviso, setAviso] = useState("")
  const texto = contratoGeneral.useValor()
  if (!publicaciones) return <SinPermiso seccion="Publicaciones y ofertas" />
  return (
    <Editor
      dentro={dentro}
      aviso={aviso}
      setAviso={setAviso}
      key={texto}
      texto={texto}
      muestra={
        publicaciones.find((p) => p.tipo === "Apartamento") ?? publicaciones[0]
      }
      edita={puede("modificar-cualquier-publicacion")}
    />
  )
}

function Editor({
  dentro,
  aviso,
  setAviso,
  texto,
  edita,
  muestra,
}: {
  dentro?: boolean
  aviso: string
  setAviso: (aviso: string) => void
  texto: string
  edita: boolean
  /** Publicación con la que se muestran los ejemplos. */
  muestra?: Publicacion
}) {
  const [previa, setPrevia] = useState(false)
  const [borrador, setBorrador] = useState(texto)
  /* Cambiarla vuelve a cargar el editor. */
  const [version, setVersion] = useState(0)
  const [error, setError] = useState("")
  const [motivo, setMotivo] = useState("")
  const { usuario } = useSesion()

  function guardar() {
    if (borrador.replace(/<[^>]*>/g, "").trim().length < 50)
      return setError("El contrato está vacío o incompleto.")
    if (!motivo.trim()) return setError("Escribe por qué haces el cambio.")
    const nuevo = limpiar(borrador)
    if (
      !anotarAjuste(
        "contrato",
        usuario ? nombreCompleto(usuario) : "Equipo Serrano",
        "Modificó el contrato general",
        [
          [
            "Texto del contrato",
            sinEtiquetas(nuevo),
            sinEtiquetas(comoHtml(texto)),
          ],
        ],
        motivo
      ) ||
      !contratoGeneral.guardar(nuevo)
    )
      return setError("No pudimos guardar: el navegador no tiene espacio.")
    setError("")
    setAviso("Guardamos el contrato general.")
  }

  return (
    <>
      {!dentro && <Volver href="/publicaciones" />}
      {!dentro && (
        <PageHead
          title="Contrato general"
          subtitle="Es la base de cada contrato nuevo. Los que ya se enviaron no cambian."
          actions={
            <Tip label="Trazabilidad">
              <Link
                href="/publicaciones/trazabilidad?de=contrato"
                aria-label="Trazabilidad"
                className={buttonVariants({
                  variant: "outline",
                  size: "icon",
                  className: "max-sm:ml-auto",
                })}
              >
                <History aria-hidden />
              </Link>
            </Tip>
          }
        />
      )}
      {aviso && <Alert variant="success">{aviso}</Alert>}
      <Card className="gap-3 p-5">
        {edita && muestra && (
          <div className="flex flex-wrap items-center gap-3">
            <div
              role="group"
              aria-label="Modo"
              className="flex rounded-lg border border-border bg-card p-0.5 max-sm:w-full"
            >
              {[
                ["Editar", false],
                ["Vista previa", true],
              ].map(([nombre, valor]) => (
                <Button
                  key={String(nombre)}
                  size="xs"
                  className="max-sm:flex-1"
                  variant={previa === valor ? "default" : "ghost"}
                  aria-pressed={previa === valor}
                  onClick={() => setPrevia(!!valor)}
                >
                  {nombre}
                </Button>
              ))}
            </div>
            {previa && (
              <span className="text-sm text-muted-foreground">
                Ejemplo con los datos de {muestra.titulo}.
              </span>
            )}
          </div>
        )}
        {edita && previa && muestra ? (
          <HojaContrato html={llenarContrato(borrador, muestra)} />
        ) : edita ? (
          <EditorContrato
            ejemplos={muestra && datosContrato(muestra)}
            key={version}
            inicial={comoHtml(borrador)}
            variables={VARIABLES}
            onChange={(html) => {
              setBorrador(html)
              setAviso("")
              setError("")
            }}
          />
        ) : (
          <HojaContrato html={comoHtml(texto)} />
        )}
        <p className="text-sm text-muted-foreground">
          Los datos resaltados se cambian solos por los de cada publicación. Si
          uno escrito a mano no se resalta, el nombre está mal.
        </p>
        {edita && borrador !== texto && (
          <CampoMotivo
            id="motivo-general"
            value={motivo}
            onChange={(v) => {
              setMotivo(v)
              setError("")
            }}
          />
        )}
        <MensajeError id="contrato-error">{error}</MensajeError>
        {edita ? (
          <div className="flex flex-wrap gap-2.5">
            <Button onClick={guardar} disabled={borrador === texto}>
              Guardar cambios
            </Button>
            <Button
              variant="outline"
              disabled={borrador === texto}
              onClick={() => {
                setBorrador(texto)
                setError("")
                setVersion(version + 1)
              }}
            >
              Descartar cambios
            </Button>
          </div>
        ) : (
          <p className="text-muted-foreground">
            Tu tipo de usuario puede ver el contrato, pero no modificarlo.
          </p>
        )}
      </Card>
    </>
  )
}
